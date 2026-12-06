import type { MusicTrack } from '../types.ts';
import { CLOUDINARY_MUSIC_TAGS, type CloudinaryMusicTagSource } from '../data/musicTags.ts';
import { GREETING_AUDIOS } from '../greetings.ts';

interface CloudinaryVideoListResponse {
  resources?: Array<{
    public_id: string;
    version?: number;
    format?: string;
    context?: {
      custom?: {
        caption?: string;
        title?: string;
        alt?: string;
      };
    };
  }>;
}

/**
 * Normaliza el nombre base de una pista a partir de su URL de Cloudinary
 * (ignorando versión v..., sufijos aleatorios de 5-7 caracteres, prefijos de descarga y tildes)
 * para evitar que una misma canción re-subida suene con doble peso en la rotación aleatoria.
 */
export const normalizeTrackKey = (urlOrTitle: string): string => {
  const rawLastSegment = urlOrTitle.split('/').pop() || urlOrTitle;
  let decoded = rawLastSegment;
  try {
    decoded = decodeURIComponent(rawLastSegment);
  } catch {
    decoded = rawLastSegment;
  }

  return decoded
    .replace(/\.(mp3|wav|ogg|m4a|aac|mp4)$/i, '')
    .replace(/_[a-z0-9]{5,7}$/i, '')
    .replace(/^(utomp3\.com|snapsave\.io|y2mate\.com)[_-]+/i, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
};

/**
 * Deduplica una lista de pistas manteniendo orden de aparición y descartando
 * tanto URLs idénticas como re-subidas de exactamente la misma canción.
 */
export const deduplicateTracks = (
  tracks: MusicTrack[],
  blockedKeys?: Set<string>
): MusicTrack[] => {
  const seenUrls = new Set<string>();
  const seenKeys = new Set<string>(blockedKeys || []);
  const result: MusicTrack[] = [];

  for (const track of tracks) {
    if (!track.url || seenUrls.has(track.url)) continue;
    const key = normalizeTrackKey(track.url);
    if (key && seenKeys.has(key)) continue;

    seenUrls.add(track.url);
    if (key) seenKeys.add(key);
    result.push(track);
  }

  return result;
};

/**
 * Limpia el public_id de Cloudinary (ej: "carpeta/Mi_Cancion_x7k2p9" -> "Mi Cancion")
 * o usa el título personalizado si se cargó en los metadatos de Cloudinary.
 */
const formatTrackTitle = (
  resource: NonNullable<CloudinaryVideoListResponse['resources']>[number],
  labelPrefix?: string
): string => {
  const customTitle =
    resource.context?.custom?.title ||
    resource.context?.custom?.caption ||
    resource.context?.custom?.alt;

  let baseName = customTitle?.trim();
  if (!baseName) {
    const lastSegment = resource.public_id.split('/').pop() || resource.public_id;
    const withoutRandomSuffix = lastSegment.replace(/_[a-z0-9]{5,7}$/i, '');
    baseName = (withoutRandomSuffix || lastSegment)
      .replace(/^(utomp3\.com|snapsave\.io|y2mate\.com)[_-]+/i, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  return labelPrefix ? `${labelPrefix}: ${baseName}` : baseName;
};

const resolveListUrl = (source: CloudinaryMusicTagSource): { url: string; cloudName: string } | null => {
  if (source.listUrl && source.listUrl.trim().length > 0) {
    const cleanUrl = source.listUrl.trim();
    const match = cleanUrl.match(/res\.cloudinary\.com\/([^/]+)\//i);
    return {
      url: cleanUrl,
      cloudName: source.cloudName || match?.[1] || '',
    };
  }
  if (source.cloudName && source.tag) {
    const cloud = source.cloudName.trim();
    const tag = encodeURIComponent(source.tag.trim());
    return {
      url: `https://res.cloudinary.com/${cloud}/video/list/${tag}.json`,
      cloudName: cloud,
    };
  }
  return null;
};

export interface LoadedMusicTagsResult {
  general: MusicTrack[];
  leo: MusicTrack[];
}

let cachedResult: LoadedMusicTagsResult | null = null;

/**
 * Descarga todas las listas por tag configuradas en CLOUDINARY_MUSIC_TAGS
 * (soporta múltiples cuentas/usuarios en simultáneo) y las separa por pool.
 */
export const loadMusicTracksFromTags = async (): Promise<LoadedMusicTagsResult> => {
  if (cachedResult) return cachedResult;
  if (CLOUDINARY_MUSIC_TAGS.length === 0) {
    return { general: [], leo: [] };
  }

  const general: MusicTrack[] = [];
  const leo: MusicTrack[] = [];
  const seenUrls = new Set<string>();
  const seenKeys = new Set<string>();

  await Promise.all(
    CLOUDINARY_MUSIC_TAGS.map(async (source) => {
      const resolved = resolveListUrl(source);
      if (!resolved || !resolved.cloudName) return;

      try {
        const res = await fetch(resolved.url);
        if (!res.ok) return;
        const data = (await res.json()) as CloudinaryVideoListResponse;
        if (!data.resources || data.resources.length === 0) return;

        data.resources.forEach((item, idx) => {
          const versionSegment = item.version ? `v${item.version}/` : '';
          const encodedId = item.public_id
            .split('/')
            .map((seg) => encodeURIComponent(seg))
            .join('/');
          const ext = item.format ? `.${item.format}` : '.mp3';
          const trackUrl = `https://res.cloudinary.com/${resolved.cloudName}/video/upload/${versionSegment}${encodedId}${ext}`;

          if (seenUrls.has(trackUrl)) return;
          const key = normalizeTrackKey(trackUrl);
          if (key && seenKeys.has(key)) return;

          seenUrls.add(trackUrl);
          if (key) seenKeys.add(key);

          const track: MusicTrack = {
            id: `tag_${source.id}_${idx + 1}`,
            url: trackUrl,
            description: formatTrackTitle(item, source.labelPrefix),
          };

          if (source.pool === 'leo') {
            leo.push(track);
          } else {
            general.push(track);
          }
        });
      } catch {
        // Silencioso: si una cuenta o tag falla, no interrumpe la radio ni las demás listas
      }
    })
  );

  cachedResult = { general, leo };
  return cachedResult;
};

export interface GreetingTagPools {
  morning: string[];
  afternoon: string[];
  night: string[];
  anytime: string[];
}

let cachedGreetingsResult: GreetingTagPools | null = null;

/**
 * Carga saludos horarios desde el tag `saludosdeldía` en dgvkbrgre
 * y clasifica automáticamente nuevos audios por palabras clave o prefijo horario.
 */
export const loadGreetingsFromTag = async (): Promise<GreetingTagPools> => {
  if (cachedGreetingsResult) return cachedGreetingsResult;

  const result: GreetingTagPools = { morning: [], afternoon: [], night: [], anytime: [] };
  const url = 'https://res.cloudinary.com/dgvkbrgre/video/list/saludosdeld%C3%ADa.json';

  try {
    const res = await fetch(url);
    if (!res.ok) return result;
    const data = (await res.json()) as CloudinaryVideoListResponse;
    if (!data.resources || data.resources.length === 0) return result;

    const knownUrls = new Set([
      ...(GREETING_AUDIOS.morning || []),
      ...(GREETING_AUDIOS.afternoon || []),
      ...(GREETING_AUDIOS.night || []),
    ]);

    for (const item of data.resources) {
      const versionSegment = item.version ? `v${item.version}/` : '';
      const encodedId = item.public_id
        .split('/')
        .map((seg) => encodeURIComponent(seg))
        .join('/');
      const ext = item.format ? `.${item.format}` : '.mp3';
      const trackUrl = `https://res.cloudinary.com/dgvkbrgre/video/upload/${versionSegment}${encodedId}${ext}`;

      // Si ya está clasificado exactamente en GREETING_AUDIOS, no lo volvemos a clasificar ni lo mandamos a anytime
      if (knownUrls.has(trackUrl)) continue;

      const hint = [
        item.public_id,
        item.context?.custom?.title,
        item.context?.custom?.caption,
        item.context?.custom?.alt,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      if (/(manana|mañana|morning|^(1[0-9])_)/.test(hint)) {
        result.morning.push(trackUrl);
      } else if (/(tarde|afternoon|^(2[0-9])_)/.test(hint)) {
        result.afternoon.push(trackUrl);
      } else if (/(noche|night|madrugada|^(3[0-9])_)/.test(hint)) {
        result.night.push(trackUrl);
      } else {
        result.anytime.push(trackUrl);
      }
    }
  } catch {
    // Silencioso: si falla la red, siguen funcionando los 61 saludos estáticos de greetings.ts
  }

  cachedGreetingsResult = result;
  return result;
};


