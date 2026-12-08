import type { EventAlbum } from '../types.ts';

/**
 * ============================================================================
 * CONFIGURACIÓN DE ÁLBUMES — "FOTOS DE EVENTOS" (EL NEXO DIGITAL)
 * ============================================================================
 *
 * CÓMO AGREGAR UN EVENTO NUEVO EN 1 MINUTO (MODO HÍBRIDO):
 *
 * 1) Copiá el bloque del evento y pegalo al inicio del array `EVENT_ALBUMS`.
 * 2) Elegí un `id` único y un `slug` corto sin espacios (sirve para el enlace
 *    directo de WhatsApp, ej: elnexodigital.com/?evento=torneo-sub15-fecha4).
 * 3) Completá `title`, `category` ('Deportes' | 'Comunidad' | 'Cultura' | 'Institucional'),
 *    `date`, `year`, `sortDate` ('YYYY-MM-DD' para ordenar del más nuevo al más viejo),
 *    `location`, `coverUrl`, `photographer` y `description`.
 * 4) Para cargar las fotos tenés DOS opciones (podés usar cualquiera o combinarlas):
 *    - MODO A (URLs o publicIds en `photos`):
 *      Pegá los links directos de Cloudinary (o de colaboradores en otras cuentas)
 *      en `photos: [{ id: 'f1', url: 'https://res.cloudinary.com/...' }, ...]`.
 *      La app optimiza automáticamente las miniaturas (`f_auto,q_auto,w_800`) y
 *      habilita descarga directa en alta calidad (`fl_attachment`).
 *    - MODO B (Automático por Tag de Cloudinary):
 *      Agregá `cloudName: 'tu_cloud'` y `cloudinaryTag: 'nombre_del_tag'`.
 *      (Requiere destildar "Resource list" en Cloudinary > Settings > Security).
 * 5) `sponsor` es opcional: si un comercio local auspicia la cobertura, completá
 *    `name`, `tagline`, `logoUrl` (logo cuadrado o rectangular) y/o `bannerUrl`
 *    (banner horizontal publicitario, ideal ~1032x338 o proporción 3:1),
 *    `linkUrl` (WhatsApp `https://wa.me/598...` o web) y `linkLabel`.
 * ============================================================================
 */

export const EVENT_ALBUMS: EventAlbum[] = [
  {
    id: 'evt_procesion_virgen_maria_jl_2026',
    slug: 'procesion-virgen-maria-juan-lacaze-2026',
    title: 'Procesión a la Virgen María en Juan Lacaze',
    category: 'Comunidad',
    date: '8 de Diciembre, 2026',
    year: '2026',
    sortDate: '2026-12-08',
    location: 'Juan Lacaze • Colonia',
    coverUrl: 'https://res.cloudinary.com/dsammmekc/image/upload/v1796759223/DSCN8341_zjut6c.jpg',
    description:
      'Cobertura fotográfica completa de la tradicional procesión en honor a la Virgen María por las calles de Juan Lacaze en el Día de la Inmaculada Concepción. Todas las postales disponibles para ver y descargar en alta calidad.',
    photographer: 'Cobertura Leo Castrillo para elnexodigital.com',
    isFeatured: true,
    cloudName: 'dsammmekc',
    cloudinaryTag: 'prosecionamaria',
    photos: [],
  },
  {
    id: 'evt_premios_liga_infantil_jl_2026',
    slug: 'entrega-premios-liga-infantil-juan-lacaze-2026',
    title: 'Entrega de premios Liga infantil de fútbol Juan Lacaze',
    category: 'Deportes',
    date: '2 de Diciembre, 2026',
    year: '2026',
    sortDate: '2026-12-02',
    location: 'Complejo deportivo "La Granja" • Juan Lacaze',
    coverUrl: 'https://res.cloudinary.com/dsammmekc/image/upload/v1796343024/DSCN8079_wyojpc.jpg',
    description:
      'Cobertura fotográfica completa de la entrega de premios de la Liga Infantil de Fútbol de Juan Lacaze en el Complejo Deportivo "La Granja". Todas las postales disponibles para ver y descargar en alta calidad.',
    photographer: 'Cobertura Leo Castrillo para elnexodigital.com',
    isFeatured: false,
    cloudName: 'dsammmekc',
    cloudinaryTag: 'premios_liga_infantil_jl_2026',
    sponsor: {
      name: 'Agro Sur Agropecuaria',
      tagline: 'Desde siempre junto a vos',
      bannerUrl: 'https://res.cloudinary.com/ddmj6zevz/image/upload/v1759056663/fija_para_gr%C3%A1fica_eisp2b.png',
      linkUrl: 'https://wa.me/59893524470',
      linkLabel: 'WhatsApp 093 524 470',
    },
    photos: [],
  },
];

/** Devuelve los álbumes ordenados siempre del más reciente al más antiguo */
export const getSortedEventAlbums = (): EventAlbum[] => {
  return [...EVENT_ALBUMS].sort((a, b) => b.sortDate.localeCompare(a.sortDate));
};
