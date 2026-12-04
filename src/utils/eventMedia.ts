import type { EventAlbum, EventPhotoItem } from '../types.ts';

/**
 * Helpers exclusivos para la galería "Fotos de Eventos".
 * Están separados de cleanMediaUrl() (usado por radio/podcasts) para aplicar
 * optimización progresiva de Cloudinary (f_auto, q_auto, w_800) y descarga
 * directa de alta calidad (fl_attachment) sin afectar audios ni videos existentes.
 */

const DEFAULT_EVENTS_CLOUD = 'ddmj6zevz';

/**
 * Resuelve la URL base sin transformaciones forzadas de una foto de evento.
 * Soporta tanto URL completa de cualquier cuenta Cloudinary/externa como publicId.
 */
export const resolveEventPhotoBaseUrl = (
  photo: EventPhotoItem,
  albumCloudName: string = DEFAULT_EVENTS_CLOUD
): string => {
  if (photo.url && photo.url.trim().length > 0) {
    return photo.url.trim();
  }
  if (photo.publicId && photo.publicId.trim().length > 0) {
    const cloud = photo.cloudName || albumCloudName || DEFAULT_EVENTS_CLOUD;
    const cleanId = photo.publicId.replace(/^\/+/, '');
    return `https://res.cloudinary.com/${cloud}/image/upload/${cleanId}`;
  }
  return '';
};

/**
 * Inyecta transformaciones de Cloudinary inmediatamente después de `/image/upload/`
 * respetando intacto el cloudName, la versión (v...) y el publicId original.
 */
const injectCloudinaryTransform = (rawUrl: string, transform: string): string => {
  if (!rawUrl || !rawUrl.includes('res.cloudinary.com') || !rawUrl.includes('/image/upload/')) {
    return rawUrl;
  }
  const [prefix, rest] = rawUrl.split('/image/upload/');
  if (!rest) return rawUrl;

  // Evitar duplicar transformaciones si ya están presentes
  const firstSegment = rest.split('/')[0] || '';
  if (firstSegment.includes(transform)) {
    return rawUrl;
  }

  return `${prefix}/image/upload/${transform}/${rest}`;
};

/**
 * Genera miniatura rápida para grilla móvil/escritorio (`f_auto,q_auto,w_800`).
 */
export const getEventThumbUrl = (rawUrl: string, width: number = 800): string => {
  if (!rawUrl) return '';
  if (rawUrl.includes('res.cloudinary.com')) {
    return injectCloudinaryTransform(rawUrl, `f_auto,q_auto,w_${width},c_limit`);
  }
  return rawUrl;
};

/**
 * Genera vista nítida de alta resolución para el visor Lightbox (`f_auto,q_auto:best,w_1600`).
 */
export const getEventLightboxUrl = (rawUrl: string): string => {
  if (!rawUrl) return '';
  if (rawUrl.includes('res.cloudinary.com')) {
    return injectCloudinaryTransform(rawUrl, 'f_auto,q_auto:best,w_1600,c_limit');
  }
  return rawUrl;
};

/**
 * Genera enlace de descarga directa del archivo original en máxima calidad (`fl_attachment`).
 */
export const getEventDownloadUrl = (rawUrl: string, customFilename?: string): string => {
  if (!rawUrl) return '';
  if (rawUrl.includes('res.cloudinary.com')) {
    const safeName = customFilename
      ? customFilename
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9-_]+/g, '-')
          .replace(/^-+|-+$/g, '')
      : '';
    const flag = safeName ? `fl_attachment:${safeName}` : 'fl_attachment';
    return injectCloudinaryTransform(rawUrl, flag);
  }
  return rawUrl;
};

/**
 * Dispara la descarga directa en alta calidad.
 * En Cloudinary usa `fl_attachment` para que el navegador guarde el original sin abrir otra pestaña.
 * Para URLs externas no-Cloudinary intenta descarga vía Blob como respaldo.
 */
export const triggerEventPhotoDownload = async (
  rawUrl: string,
  filenameSlug: string
): Promise<void> => {
  if (!rawUrl) return;

  if (rawUrl.includes('res.cloudinary.com')) {
    const downloadUrl = getEventDownloadUrl(rawUrl, filenameSlug);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.setAttribute('download', `${filenameSlug}.jpg`);
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return;
  }

  try {
    const response = await fetch(rawUrl, { mode: 'cors' });
    if (!response.ok) throw new Error('Fetch failed');
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = `${filenameSlug}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  } catch {
    const link = document.createElement('a');
    link.href = rawUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.download = `${filenameSlug}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
};

interface CloudinaryResourceListResponse {
  resources?: Array<{
    public_id: string;
    version?: number;
    format?: string;
    created_at?: string;
  }>;
}

const tagPhotosCache = new Map<string, EventPhotoItem[]>();

/**
 * Modo Híbrido: si el álbum define `cloudinaryTag`, consulta el Resource List público
 * de Cloudinary (`.../image/list/<tag>.json`). Requiere tener desmarcado "Resource list"
 * en Cloudinary > Settings > Security > Restricted media types.
 * Si falla o no hay tag, devuelve las fotos cargadas manualmente en el álbum.
 */
export const loadPhotosForAlbum = async (album: EventAlbum): Promise<EventPhotoItem[]> => {
  const manualPhotos = album.photos || [];

  if (!album.cloudinaryTag) {
    return manualPhotos;
  }

  const cloudName = album.cloudName || DEFAULT_EVENTS_CLOUD;
  const cacheKey = `${cloudName}::${album.cloudinaryTag}`;
  const cached = tagPhotosCache.get(cacheKey);
  if (cached) {
    return manualPhotos.length === 0 ? cached : [...manualPhotos, ...cached];
  }

  const listUrl = `https://res.cloudinary.com/${cloudName}/image/list/${encodeURIComponent(album.cloudinaryTag)}.json`;

  try {
    const res = await fetch(listUrl);
    if (!res.ok) {
      return manualPhotos;
    }
    const data = (await res.json()) as CloudinaryResourceListResponse;
    if (!data.resources || data.resources.length === 0) {
      return manualPhotos;
    }

    // Orden natural ascendente por public_id para mantener secuencia cronológica de cámara
    const sortedResources = [...data.resources].sort((a, b) =>
      a.public_id.localeCompare(b.public_id, undefined, { numeric: true })
    );

    const fetchedPhotos: EventPhotoItem[] = sortedResources.map((item, idx) => {
      const versionSegment = item.version ? `v${item.version}/` : '';
      const extSegment = item.format ? `.${item.format}` : '';
      return {
        id: `${album.id}_tag_${idx + 1}`,
        url: `https://res.cloudinary.com/${cloudName}/image/upload/${versionSegment}${item.public_id}${extSegment}`,
        publicId: item.public_id,
        cloudName,
      };
    });

    tagPhotosCache.set(cacheKey, fetchedPhotos);

    // Combinar evitando duplicados si también se agregaron fotos manuales
    if (manualPhotos.length === 0) {
      return fetchedPhotos;
    }

    const existingUrls = new Set(manualPhotos.map((p) => resolveEventPhotoBaseUrl(p, cloudName)));
    const uniqueFetched = fetchedPhotos.filter(
      (p) => !existingUrls.has(resolveEventPhotoBaseUrl(p, cloudName))
    );
    return [...manualPhotos, ...uniqueFetched];
  } catch {
    return manualPhotos;
  }
};
