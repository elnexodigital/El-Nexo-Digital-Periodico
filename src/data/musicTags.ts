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
];
