export interface CloudinaryMusicTagSource {
  id: string;
  /** Cloud name de la cuenta Cloudinary (lo que sigue a res.cloudinary.com/) */
  cloudName?: string;
  /** Nombre del tag asignado a los audios MP3 en Cloudinary */
  tag?: string;
  /** Opcional: URL .json completa si te la pasa otro usuario/colaborador */
  listUrl?: string;
  /** 'general' (rotación musical variada) o 'leo' (bloque Música de Leo Castrillo) */
  pool: 'general' | 'leo';
  /** Etiqueta opcional para mostrar en la marquesina (ej: "Estreno") */
  labelPrefix?: string;
}

/**
 * ============================================================================
 * LISTAS DE MÚSICA POR TAG DE CLOUDINARY (MODO HÍBRIDO MULTI-CUENTA)
 * ============================================================================
 *
 * Podés combinar tus listas escritas en `musicList1..6.ts` / `leoCastrillo.ts`
 * con tags automáticos de TU cuenta o de CUALQUIER otro colaborador.
 *
 * Recordá: en Cloudinary los MP3 usan `/video/list/<tag>.json` y cada cuenta
 * debe tener destildado "Resource list" en Settings > Security > Restricted media types.
 *
 * EJEMPLO 1 (Con cloudName + tag):
 *   {
 *     id: 'tag_novedades_2026',
 *     cloudName: 'dgvkbrgre',
 *     tag: 'musica_nexo_2026',
 *     pool: 'general',
 *     labelPrefix: 'Música Nueva'
 *   },
 *
 * EJEMPLO 2 (Pegando el link directo que te pasa otro usuario):
 *   {
 *     id: 'tag_colaborador_1',
 *     listUrl: 'https://res.cloudinary.com/OTRO_CLOUD/video/list/su_tag.json',
 *     pool: 'general',
 *   },
 * ============================================================================
 */
export const CLOUDINARY_MUSIC_TAGS: CloudinaryMusicTagSource[] = [
  {
    id: 'dgvkbrgre_musicaderadio',
    cloudName: 'dgvkbrgre',
    tag: 'músicaderadio',
    pool: 'general',
  },
  {
    id: 'dgvkbrgre_musicamia',
    cloudName: 'dgvkbrgre',
    tag: 'músicamía',
    pool: 'leo',
    labelPrefix: 'Leo Castrillo',
  },
];

export interface CloudinaryPodcastTagSource {
  id: string;
  /** Cloud name de la cuenta Cloudinary (lo que sigue a res.cloudinary.com/) */
  cloudName?: string;
  /** Nombre del tag asignado a los podcasts MP3 en Cloudinary */
  tag?: string;
  /** Opcional: URL .json completa si te la pasa otro usuario/colaborador */
  listUrl?: string;
  /** Etiqueta opcional para mostrar delante del título */
  labelPrefix?: string;
}

/**
 * ============================================================================
 * LISTAS DE PODCASTS MP3 POR TAG DE CLOUDINARY (MODO HÍBRIDO MULTI-CUENTA)
 * ============================================================================
 * Todos los MP3 etiquetados aquí se suman automáticamente a la sección
 * "Podcast MP3" y a la rotación de la radio, sin duplicar episodios ya
 * presentes en `podcastsMP3.ts` o `microPrograms.ts`.
 * ============================================================================
 */
export const CLOUDINARY_PODCAST_TAGS: CloudinaryPodcastTagSource[] = [
  {
    id: 'dgvkbrgre_podcastmp3',
    cloudName: 'dgvkbrgre',
    tag: 'podcastmp3',
  },
];

export interface CloudinaryFillerTagSource {
  id: string;
  cloudName?: string;
  tag?: string;
  listUrl?: string;
  labelPrefix?: string;
}

/**
 * ============================================================================
 * VOCES DE RELLENO Y SEPARADORES ALEATORIOS (CUALQUIER DÍA Y HORARIO)
 * ============================================================================
 */
export const CLOUDINARY_FILLER_TAGS: CloudinaryFillerTagSource[] = [
  {
    id: 'dgvkbrgre_vocesderelleno',
    cloudName: 'dgvkbrgre',
    tag: 'vocesderelleno',
    labelPrefix: 'Sintonía El Nexo',
  },
];

/** Audio exclusivo para emitir únicamente los días lunes (getDay() === 1) */
export const MONDAY_ONLY_AUDIO_URL =
  'https://res.cloudinary.com/dgvkbrgre/video/upload/v1756197286/tranquilo_lunes_bu1n0t.mp3';


