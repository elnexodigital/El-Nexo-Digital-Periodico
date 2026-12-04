
export interface MusicTrack {
  id: string;
  url: string;
  description: string;
}

export interface VideoPodcast {
  id: string;
  title: string;
  videoUrl: string;
  transcript: string;
  imageUrl?: string;
}

export type AppView = 
  | 'hub' 
  | 'revistas' 
  | 'podcasts-mp4' 
  | 'podcasts-mp3' 
  | 'eventos'
  | 'libros' 
  | 'biografias' 
  | 'reportajes' 
  | 'musica' 
  | 'peliculas'
  | 'documentos';

export interface HeaderControls {
  playRadio: () => void;
  pauseRadio: () => void;
  getIsPlayingState: () => boolean;
}

export interface NewsBroadcast {
  id: string;
  url: string;
  description: string;
}

export interface PodcastMP3 {
  id:string;
  title: string;
  artist: string;
  audioUrl: string; 
  coverUrl: string;
  description: string;
}

export interface ExtraLink {
  label: string;
  url: string;
  type?: string;
}

export interface LibraryItem {
  id: string;
  category: 'Libros' | 'Discos' | 'Películas' | 'Revistas' | 'Podcasts' | 'Postales' | 'Ediciones';
  title: string;
  author: string;
  imageUrl: string;
  review: string;
  audioUrl?: string;
  videoUrl?: string;
  pdfUrl?: string;
  externalUrl?: string;
  extraLinks?: ExtraLink[];
  publicationDate: string;
  sources?: string;
}

// Interfaces para la edición semanal
export interface OddPage {
  type: 'odd';
  id: string;
  headline: string;
  subtitle: string;
  category: string;
  backgroundUrl: string;
  layout: string;
  content: string;
  sources: string[];
  bannerUrl: string;
}

export interface EvenPage {
  type: 'even';
  imageUrl: string;
  bannerUrl: string;
  headline: string;
  objectPosition: string;
}

export type Page = OddPage | EvenPage;

export interface WeeklyContent {
  cover: {
    headline: string;
    subtitle: string;
    imageUrl: string;
  };
  pages: Page[];
}

export type EventCategory = 'Deportes' | 'Comunidad' | 'Cultura' | 'Institucional';

export interface EventSponsor {
  name: string;
  tagline?: string;
  logoUrl?: string;
  /** Banner horizontal opcional del auspiciante (ideal 1200x260 o similar) */
  bannerUrl?: string;
  linkUrl?: string;
  linkLabel?: string;
}

export interface EventPhotoItem {
  id: string;
  /** URL completa (cualquier cuenta Cloudinary o externa) */
  url?: string;
  /** Opcional: solo el public_id si usas `cloudName` */
  publicId?: string;
  /** Opcional: override de cuenta Cloudinary para colaboradores */
  cloudName?: string;
  caption?: string;
}

export interface EventAlbum {
  id: string;
  /** Identificador amigable para compartir enlace directo (?evento=slug) */
  slug: string;
  title: string;
  category: EventCategory;
  /** Texto legible para mostrar en tarjetas (ej: "18 de Octubre, 2026") */
  date: string;
  /** Año para filtro rápido (ej: "2026") */
  year: string;
  /** Fecha ISO para ordenar automáticamente del más reciente al más antiguo */
  sortDate: string;
  location: string;
  coverUrl: string;
  description: string;
  photographer?: string;
  isFeatured?: boolean;
  /** Cuenta Cloudinary por defecto para publicId o cloudinaryTag */
  cloudName?: string;
  /** Opcional (Modo Híbrido): Tag público de Cloudinary para cargar fotos automáticamente */
  cloudinaryTag?: string;
  /** Lista explícita de fotos (URLs completas o publicIds) */
  photos: EventPhotoItem[];
  /** Auspiciante local opcional para este evento */
  sponsor?: EventSponsor;
}

