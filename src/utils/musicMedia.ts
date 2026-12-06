import type { MusicTrack, PodcastMP3 } from '../types.ts';
import {
  CLOUDINARY_MUSIC_TAGS,
  CLOUDINARY_PODCAST_TAGS,
  CLOUDINARY_FILLER_TAGS,
  type CloudinaryMusicTagSource,
  type CloudinaryPodcastTagSource,
  type CloudinaryFillerTagSource,
} from '../data/musicTags.ts';
import { PODCASTS_MP3 } from '../data/podcastsMP3.ts';
import { MICRO_PROGRAMS } from '../data/microPrograms.ts';
import { SEPARATOR_AUDIOS } from '../data/separators.ts';
import { GREETING_AUDIOS } from '../greetings.ts';

const DEFAULT_PODCAST_COVER = 'https://res.cloudinary.com/ddmj6zevz/image/upload/v1777939872/Copilot_20260504_211025_nw8vlh.png';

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
    const cleaned = (withoutRandomSuffix || lastSegment)
      .replace(/^(utomp3\.com|snapsave\.io|y2mate\.com)[_-]+/i, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    baseName = cleaned ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1) : cleaned;
  }

  return labelPrefix ? `${labelPrefix}: ${baseName}` : baseName;
};

const resolveListUrl = (
  source: Pick<CloudinaryMusicTagSource | CloudinaryPodcastTagSource | CloudinaryFillerTagSource, 'listUrl' | 'cloudName' | 'tag'>
): { url: string; cloudName: string } | null => {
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

const SPANISH_LOWER_WORDS = new Set([
  'a', 'al', 'con', 'de', 'del', 'e', 'el', 'en', 'la', 'las', 'los', 'o', 'para', 'por', 'sin', 'su', 'tu', 'un', 'una', 'vs', 'y'
]);

const formatPodcastTitle = (
  resource: NonNullable<CloudinaryVideoListResponse['resources']>[number],
  labelPrefix?: string
): string => {
  const customTitle =
    resource.context?.custom?.title ||
    resource.context?.custom?.caption ||
    resource.context?.custom?.alt;

  let baseName = customTitle?.trim();
  if (!baseName) {
    const rawTitle = formatTrackTitle(resource);
    baseName = rawTitle
      .split(' ')
      .filter(Boolean)
      .map((word, idx) => {
        // Preservar siglas como BPS, BTC, IA, MP3
        if (word.length >= 2 && word.length <= 5 && word === word.toUpperCase() && /[A-ZÁÉÍÓÚÑ]/.test(word)) {
          return word;
        }
        const lower = word.toLowerCase();
        if (idx > 0 && SPANISH_LOWER_WORDS.has(lower)) {
          return lower;
        }
        return lower.charAt(0).toUpperCase() + lower.slice(1);
      })
      .join(' ');
  }

  return labelPrefix ? `${labelPrefix}: ${baseName}` : baseName;
};

export interface LoadedPodcastTagsResult {
  podcasts: PodcastMP3[];
  radioTracks: MusicTrack[];
}

let cachedPodcastsPromise: Promise<LoadedPodcastTagsResult> | null = null;

/**
 * Carga episodios de podcast MP3 desde los tags configurados en CLOUDINARY_PODCAST_TAGS
 * (ej: `podcastmp3` en `dgvkbrgre`), evitando duplicados frente a `PODCASTS_MP3` y `MICRO_PROGRAMS`.
 */
export const loadPodcastsFromTags = async (): Promise<LoadedPodcastTagsResult> => {
  if (cachedPodcastsPromise) return cachedPodcastsPromise;

  cachedPodcastsPromise = (async () => {
    if (CLOUDINARY_PODCAST_TAGS.length === 0) {
      return { podcasts: [], radioTracks: [] };
    }

    const podcasts: PodcastMP3[] = [];
    const radioTracks: MusicTrack[] = [];

    const seenUrls = new Set<string>([
      ...PODCASTS_MP3.map((p) => p.audioUrl),
      ...MICRO_PROGRAMS.map((m) => m.audioUrl),
    ]);

    const seenKeys = new Set<string>();
    for (const url of seenUrls) {
      const k = normalizeTrackKey(url);
      if (k) seenKeys.add(k);
    }

    await Promise.all(
      CLOUDINARY_PODCAST_TAGS.map(async (source) => {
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
            const audioUrl = `https://res.cloudinary.com/${resolved.cloudName}/video/upload/${versionSegment}${encodedId}${ext}`;

            if (seenUrls.has(audioUrl)) return;
            const key = normalizeTrackKey(audioUrl);
            if (key && seenKeys.has(key)) return;

            seenUrls.add(audioUrl);
            if (key) seenKeys.add(key);

            const title = formatPodcastTitle(item, source.labelPrefix);
            const podId = `tag_${source.id}_${idx + 1}`;
            const artist = 'Podcast MP3 • El Nexo Digital';

            podcasts.push({
              id: podId,
              title,
              artist,
              description: `Episodio de El Nexo Digital: ${title}.`,
              audioUrl,
              coverUrl: DEFAULT_PODCAST_COVER,
            });

            radioTracks.push({
              id: `podcast_mp3_${podId}`,
              url: audioUrl,
              description: `PODCAST: ${title} (${artist})`,
            });
          });
        } catch {
          // Silencioso: si falla una cuenta o tag, no interrumpe la radio ni los podcasts estáticos
        }
      })
    );

    return { podcasts, radioTracks };
  })();

  return cachedPodcastsPromise;
};

let cachedFillersPromise: Promise<MusicTrack[]> | null = null;

/**
 * Carga voces de relleno / separadores aleatorios desde CLOUDINARY_FILLER_TAGS
 * (ej: `vocesderelleno` en `dgvkbrgre`), deduplicando frente a `SEPARATOR_AUDIOS`.
 */
export const loadFillerVoicesFromTags = async (): Promise<MusicTrack[]> => {
  if (cachedFillersPromise) return cachedFillersPromise;

  cachedFillersPromise = (async () => {
    if (CLOUDINARY_FILLER_TAGS.length === 0) return [];

    const fillers: MusicTrack[] = [];
    const seenUrls = new Set<string>(SEPARATOR_AUDIOS);
    const seenKeys = new Set<string>();
    for (const url of SEPARATOR_AUDIOS) {
      const k = normalizeTrackKey(url);
      if (k) seenKeys.add(k);
    }

    await Promise.all(
      CLOUDINARY_FILLER_TAGS.map(async (source) => {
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
            const url = `https://res.cloudinary.com/${resolved.cloudName}/video/upload/${versionSegment}${encodedId}${ext}`;

            if (seenUrls.has(url)) return;
            const key = normalizeTrackKey(url);
            if (key && seenKeys.has(key)) return;

            seenUrls.add(url);
            if (key) seenKeys.add(key);

            fillers.push({
              id: `filler_${source.id}_${idx + 1}`,
              url,
              description: formatTrackTitle(item, source.labelPrefix || 'Sintonía El Nexo'),
            });
          });
        } catch {
          // Silencioso: si falla la red, continúan los separadores estáticos
        }
      })
    );

    return fillers;
  })();

  return cachedFillersPromise;
};




