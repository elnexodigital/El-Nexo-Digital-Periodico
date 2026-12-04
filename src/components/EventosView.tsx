import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Calendar,
  MapPin,
  Download,
  Share2,
  Check,
  Heart,
  Search,
  Sparkles,
  ExternalLink,
  Radio,
  Headphones,
  BookOpen,
  Images,
  MessageCircle,
  Loader2,
} from 'lucide-react';
import type { AppView, EventAlbum, EventPhotoItem } from '../types.ts';
import { getSortedEventAlbums } from '../data/eventAlbums.ts';
import { MAGAZINE_EDITIONS } from './ContentHub.tsx';
import { PODCASTS_MP3 } from '../data/podcastsMP3.ts';
import {
  resolveEventPhotoBaseUrl,
  getEventThumbUrl,
  triggerEventPhotoDownload,
  loadPhotosForAlbum,
} from '../utils/eventMedia.ts';
import EventLightboxModal from './EventLightboxModal.tsx';

interface EventosViewProps {
  onBack: () => void;
  onNavigate: (view: AppView) => void;
  initialAlbumSlug?: string | null;
  initialPhotoIndex?: number | null;
  onAlbumUrlSync?: (slug: string | null) => void;
  onPlayRadio?: () => void;
  onPauseRadio?: () => void;
  isRadioPlaying?: boolean;
}

const FAVORITES_STORAGE_KEY = 'elnexo_event_favorites_v1';

const loadSavedFavorites = (): Record<string, boolean> => {
  try {
    const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, boolean>;
  } catch {
    return {};
  }
};

const EventosView: React.FC<EventosViewProps> = ({
  onBack,
  onNavigate,
  initialAlbumSlug,
  initialPhotoIndex,
  onAlbumUrlSync,
  onPlayRadio,
  onPauseRadio,
  isRadioPlaying = false,
}) => {
  const allAlbums = useMemo(() => getSortedEventAlbums(), []);

  const [selectedAlbumSlug, setSelectedAlbumSlug] = useState<string | null>(
    initialAlbumSlug || null
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [selectedYear, setSelectedYear] = useState<string>('Todos');

  // Fotos resueltas (soporta modo híbrido: lista manual + Cloudinary tag)
  const [albumPhotos, setAlbumPhotos] = useState<EventPhotoItem[]>([]);
  const [isLoadingPhotos, setIsLoadingPhotos] = useState(false);

  // Filtro "Mis fotos elegidas" persistido en localStorage
  const [favoritesMap, setFavoritesMap] = useState<Record<string, boolean>>(loadSavedFavorites);
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  // Estado de visor Lightbox y feedbacks de copiado/descarga
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [copiedAlbumLink, setCopiedAlbumLink] = useState(false);
  const [downloadingPhotoId, setDownloadingPhotoId] = useState<string | null>(null);
  const [albumCounts, setAlbumCounts] = useState<Record<string, number>>({});

  // Precargar cantidad real de fotos para álbumes conectados por tag de Cloudinary
  useEffect(() => {
    let cancelled = false;
    allAlbums.forEach((album) => {
      if (album.cloudinaryTag && album.photos.length === 0) {
        loadPhotosForAlbum(album).then((loaded) => {
          if (!cancelled && loaded.length > 0) {
            setAlbumCounts((prev) => ({ ...prev, [album.id]: loaded.length }));
          }
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [allAlbums]);

  // Sincronizar si llega un deep link externo desde Home o URL
  useEffect(() => {
    if (initialAlbumSlug !== undefined) {
      setSelectedAlbumSlug(initialAlbumSlug);
      setOnlyFavorites(false);
    }
  }, [initialAlbumSlug]);

  const activeAlbum: EventAlbum | null = useMemo(() => {
    if (!selectedAlbumSlug) return null;
    return allAlbums.find((a) => a.slug === selectedAlbumSlug || a.id === selectedAlbumSlug) || null;
  }, [allAlbums, selectedAlbumSlug]);

  // Cargar fotos del álbum activo (manuales o vía tag Cloudinary)
  useEffect(() => {
    let cancelled = false;
    if (!activeAlbum) {
      setAlbumPhotos([]);
      return;
    }

    setIsLoadingPhotos(true);
    loadPhotosForAlbum(activeAlbum)
      .then((loaded) => {
        if (!cancelled) {
          setAlbumPhotos(loaded);
          if (
            typeof initialPhotoIndex === 'number' &&
            initialPhotoIndex >= 0 &&
            initialPhotoIndex < loaded.length
          ) {
            setLightboxIndex(initialPhotoIndex);
          }
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingPhotos(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeAlbum, initialPhotoIndex]);

  const openAlbum = (album: EventAlbum) => {
    setSelectedAlbumSlug(album.slug);
    setOnlyFavorites(false);
    setLightboxIndex(null);
    onAlbumUrlSync?.(album.slug);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeAlbum = () => {
    setSelectedAlbumSlug(null);
    setOnlyFavorites(false);
    setLightboxIndex(null);
    onAlbumUrlSync?.(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Favoritos locales por álbum + foto
  const getFavKey = (albumId: string, photoId: string) => `${albumId}::${photoId}`;

  const isPhotoFavorite = (photoId: string): boolean => {
    if (!activeAlbum) return false;
    return Boolean(favoritesMap[getFavKey(activeAlbum.id, photoId)]);
  };

  const toggleFavorite = (photoId: string) => {
    if (!activeAlbum) return;
    const key = getFavKey(activeAlbum.id, photoId);
    setFavoritesMap((prev) => {
      const next = { ...prev };
      if (next[key]) {
        delete next[key];
      } else {
        next[key] = true;
      }
      try {
        localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignorar si storage está lleno
      }
      return next;
    });
  };

  const favoriteCountInActiveAlbum = useMemo(() => {
    if (!activeAlbum) return 0;
    return albumPhotos.filter((p) => favoritesMap[getFavKey(activeAlbum.id, p.id)]).length;
  }, [activeAlbum, albumPhotos, favoritesMap]);

  const visiblePhotos = useMemo(() => {
    if (!activeAlbum) return [];
    if (!onlyFavorites) return albumPhotos;
    return albumPhotos.filter((p) => favoritesMap[getFavKey(activeAlbum.id, p.id)]);
  }, [activeAlbum, albumPhotos, favoritesMap, onlyFavorites]);

  // Filtros de la vista índice
  const availableCategories = useMemo(() => {
    const cats = Array.from(new Set(allAlbums.map((a) => a.category)));
    return ['Todas', ...cats];
  }, [allAlbums]);

  const availableYears = useMemo(() => {
    const years = Array.from(new Set(allAlbums.map((a) => a.year))).sort((a, b) =>
      b.localeCompare(a)
    );
    return ['Todos', ...years];
  }, [allAlbums]);

  const filteredAlbums = useMemo(() => {
    return allAlbums.filter((album) => {
      const matchesCat = selectedCategory === 'Todas' || album.category === selectedCategory;
      const matchesYear = selectedYear === 'Todos' || album.year === selectedYear;
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        album.title.toLowerCase().includes(q) ||
        album.location.toLowerCase().includes(q) ||
        album.description.toLowerCase().includes(q) ||
        album.category.toLowerCase().includes(q);
      return matchesCat && matchesYear && matchesSearch;
    });
  }, [allAlbums, selectedCategory, selectedYear, searchTerm]);

  const getAlbumShareUrl = (album: EventAlbum) => {
    return `${window.location.origin}${window.location.pathname}?evento=${encodeURIComponent(album.slug)}`;
  };

  const handleCopyAlbumLink = async (album: EventAlbum) => {
    const url = getAlbumShareUrl(album);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedAlbumLink(true);
      setTimeout(() => setCopiedAlbumLink(false), 2200);
    } catch {
      // Fallback silencioso
    }
  };

  const handleWhatsAppShare = (album: EventAlbum) => {
    const url = getAlbumShareUrl(album);
    const text = encodeURIComponent(
      `📸 Mirá las fotos de "${album.title}" (${album.date}) en El Nexo Digital y descargalas en alta calidad:\n${url}`
    );
    window.location.href = `https://wa.me/?text=${text}`;
  };

  const handleCardDownload = async (
    e: React.MouseEvent,
    photo: EventPhotoItem,
    indexInAlbum: number
  ) => {
    e.stopPropagation();
    if (!activeAlbum) return;
    setDownloadingPhotoId(photo.id);
    try {
      const baseUrl = resolveEventPhotoBaseUrl(photo, activeAlbum.cloudName);
      await triggerEventPhotoDownload(
        baseUrl,
        `el-nexo-${activeAlbum.slug}-foto-${indexInAlbum + 1}`
      );
    } finally {
      setTimeout(() => setDownloadingPhotoId(null), 500);
    }
  };

  // Último podcast y última revista para el Puente Editorial
  const latestMagazine = MAGAZINE_EDITIONS[0];
  const latestPodcast = PODCASTS_MP3[0];

  // ============================================================================
  // VISTA B: ÁLBUM INTERNO (GALERÍA + AUSPICIANTE + CRUCE + FAVORITOS)
  // ============================================================================
  if (activeAlbum) {
    const renderPhotoCard = (photo: EventPhotoItem) => {
      const realIndex = albumPhotos.findIndex((p) => p.id === photo.id);
      const baseUrl = resolveEventPhotoBaseUrl(photo, activeAlbum.cloudName);
      const thumbUrl = getEventThumbUrl(baseUrl, 800);
      const fav = isPhotoFavorite(photo.id);
      const isDownloadingThis = downloadingPhotoId === photo.id;

      return (
        <div
          key={photo.id}
          onClick={() => setLightboxIndex(realIndex >= 0 ? realIndex : 0)}
          className="break-inside-avoid mb-3 sm:mb-4 group relative rounded-2xl overflow-hidden bg-stone-950 border border-white/10 hover:border-amber-400/50 transition-all cursor-pointer shadow-lg"
        >
          <img
            src={thumbUrl}
            alt={photo.caption || `${activeAlbum.title} - Foto ${realIndex + 1}`}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="w-full h-auto block object-cover group-hover:scale-[1.02] transition-transform duration-500"
          />

          {/* Overlay superior discreto con botón de Elegida */}
          <div className="absolute top-2 right-2 flex items-center gap-1.5 z-10">
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleFavorite(photo.id);
              }}
              className={`p-2 rounded-full backdrop-blur-md border transition-all shadow-md ${
                fav
                  ? 'bg-rose-600/90 text-white border-rose-400 scale-105'
                  : 'bg-black/60 text-stone-200 border-white/15 hover:bg-black/80 hover:text-rose-300'
              }`}
              title={fav ? 'Quitar de mis elegidas' : 'Guardar en mis fotos elegidas'}
              aria-label={fav ? 'Quitar de mis elegidas' : 'Guardar en mis fotos elegidas'}
            >
              <Heart size={14} className={fav ? 'fill-white' : ''} />
            </button>
          </div>

          {/* Barra inferior táctil siempre accesible en móvil con descarga directa */}
          <div className="p-2 sm:p-2.5 bg-stone-950/95 border-t border-white/5 flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono text-stone-400 truncate">
              {photo.caption ? photo.caption : `Foto #${realIndex + 1}`}
            </span>

            <button
              onClick={(e) => handleCardDownload(e, photo, realIndex >= 0 ? realIndex : 0)}
              className="px-2.5 py-1.5 rounded-lg bg-stone-800 hover:bg-amber-400 text-amber-300 hover:text-stone-950 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 transition-colors shrink-0 border border-amber-500/25"
              title="Descargar foto en alta calidad"
            >
              {isDownloadingThis ? (
                <Loader2 size={12} className="animate-spin" />
              ) : (
                <Download size={12} />
              )}
              <span className="hidden xs:inline sm:inline">Alta calidad</span>
            </button>
          </div>
        </div>
      );
    };

    return (
      <div className="w-full max-w-5xl mx-auto space-y-6 pb-24 text-stone-100">
        {/* Cabecera del Álbum */}
        <div className="flex flex-col gap-4 border-b border-white/10 pb-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              onClick={closeAlbum}
              className="px-3 py-2 rounded-xl bg-stone-900 border border-white/10 text-stone-300 hover:text-white hover:bg-stone-800 transition-all flex items-center gap-2 text-xs font-mono uppercase tracking-wider"
            >
              <ArrowLeft size={16} />
              <span>Todos los eventos</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleCopyAlbumLink(activeAlbum)}
                className="px-3 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 border border-white/10 text-stone-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                {copiedAlbumLink ? (
                  <>
                    <Check size={14} className="text-emerald-400" />
                    <span className="text-emerald-300">Enlace copiado</span>
                  </>
                ) : (
                  <>
                    <Share2 size={14} />
                    <span>Copiar enlace</span>
                  </>
                )}
              </button>

              <button
                onClick={() => handleWhatsAppShare(activeAlbum)}
                className="px-3 py-2 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 text-stone-950 font-bold text-xs flex items-center gap-1.5 shadow transition-colors"
                title="Compartir álbum en grupos de WhatsApp"
              >
                <MessageCircle size={14} />
                <span>WhatsApp</span>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono uppercase font-bold tracking-wider">
                {activeAlbum.category}
              </span>
              <span className="px-2.5 py-0.5 rounded bg-stone-900 text-stone-300 border border-white/10 text-[10px] font-mono flex items-center gap-1">
                <Images size={11} className="text-amber-400" />
                {albumPhotos.length} fotos en alta calidad
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-serif font-bold text-stone-100 leading-tight">
              {activeAlbum.title}
            </h1>

            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed max-w-3xl">
              {activeAlbum.description}
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-stone-400 pt-1">
              <span className="flex items-center gap-1.5">
                <Calendar size={13} className="text-amber-400" />
                {activeAlbum.date}
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin size={13} className="text-amber-400" />
                {activeAlbum.location}
              </span>
              {activeAlbum.photographer && (
                <span className="flex items-center gap-1.5">
                  <Camera size={13} className="text-emerald-400" />
                  {activeAlbum.photographer}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* ESPACIO DE AUSPICIO LOCAL (LOGO O BANNER PUBLICITARIO) */}
        {activeAlbum.sponsor && (
          <div className="rounded-2xl bg-gradient-to-r from-stone-900/95 via-[#22262b] to-stone-900/95 border border-amber-500/35 p-4 sm:p-5 shadow-xl space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                {activeAlbum.sponsor.logoUrl ? (
                  <div className="h-12 sm:h-14 max-w-[140px] px-2 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0 overflow-hidden">
                    <img
                      src={activeAlbum.sponsor.logoUrl}
                      alt={activeAlbum.sponsor.name}
                      className="max-h-10 sm:max-h-12 w-auto object-contain"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                ) : (
                  <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 flex items-center justify-center shrink-0">
                    <Sparkles size={20} />
                  </div>
                )}
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-amber-400 font-bold block">
                    Cobertura auspiciada por
                  </span>
                  <h3 className="font-serif text-base sm:text-lg font-bold text-stone-100">
                    {activeAlbum.sponsor.name}
                  </h3>
                  {activeAlbum.sponsor.tagline && (
                    <p className="text-xs text-stone-400 mt-0.5">
                      {activeAlbum.sponsor.tagline}
                    </p>
                  )}
                </div>
              </div>

              {activeAlbum.sponsor.linkUrl && (
                <a
                  href={activeAlbum.sponsor.linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow transition-colors shrink-0"
                >
                  <span>{activeAlbum.sponsor.linkLabel || 'Ver comercio'}</span>
                  <ExternalLink size={13} />
                </a>
              )}
            </div>

            {activeAlbum.sponsor.bannerUrl && (
              <div className="rounded-xl overflow-hidden border border-white/10 bg-stone-950">
                {activeAlbum.sponsor.linkUrl ? (
                  <a
                    href={activeAlbum.sponsor.linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block group"
                    title={`Visitar ${activeAlbum.sponsor.name}`}
                  >
                    <img
                      src={activeAlbum.sponsor.bannerUrl}
                      alt={`Banner auspiciante: ${activeAlbum.sponsor.name}`}
                      className="w-full h-auto block object-contain group-hover:opacity-95 transition-opacity"
                      referrerPolicy="no-referrer"
                    />
                  </a>
                ) : (
                  <img
                    src={activeAlbum.sponsor.bannerUrl}
                    alt={`Banner auspiciante: ${activeAlbum.sponsor.name}`}
                    className="w-full h-auto block object-contain"
                    referrerPolicy="no-referrer"
                  />
                )}
              </div>
            )}
          </div>
        )}

        {/* PUENTE EDITORIAL INMEDIATO (VISIBLE ANTES DE LAS FOTOS) */}
        <section className="rounded-2xl bg-gradient-to-br from-[#20242a] via-[#1a1d21] to-[#141618] border border-amber-500/25 p-4 sm:p-5 shadow-xl space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3.5">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-amber-400 font-bold block mb-0.5">
                Seguí explorando El Nexo Digital
              </span>
              <h2 className="font-serif text-base sm:text-xl font-bold text-stone-100">
                Mucho más que fotos: radio en vivo, podcasts y revista cultural
              </h2>
            </div>

            {onPlayRadio && (
              <button
                onClick={isRadioPlaying ? onPauseRadio : onPlayRadio}
                className={`px-4 py-2 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg shrink-0 ${
                  isRadioPlaying
                    ? 'bg-emerald-500 text-stone-950 border border-emerald-300'
                    : 'bg-amber-400 hover:bg-amber-300 text-stone-950'
                }`}
              >
                <Radio size={15} />
                <span>{isRadioPlaying ? 'Radio sonando en vivo (Pausar)' : 'Escuchar Radio en Vivo'}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {latestPodcast && (
              <button
                onClick={() => onNavigate('podcasts-mp3')}
                className="p-3 sm:p-3.5 rounded-xl bg-stone-950/80 border border-white/10 hover:border-amber-400/50 text-left flex items-center gap-3 group transition-all"
              >
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-300 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Headphones size={19} />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400 font-bold block">
                    Último Podcast MP3
                  </span>
                  <h3 className="text-xs sm:text-sm font-serif font-bold text-stone-100 group-hover:text-amber-300 transition-colors truncate">
                    {latestPodcast.title}
                  </h3>
                  <p className="text-[11px] text-stone-400 truncate">
                    {latestPodcast.artist}
                  </p>
                </div>
              </button>
            )}

            {latestMagazine && (
              <button
                onClick={() => onNavigate('revistas')}
                className="p-3 sm:p-3.5 rounded-xl bg-stone-950/80 border border-white/10 hover:border-rose-400/50 text-left flex items-center gap-3 group transition-all"
              >
                <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-300 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <BookOpen size={19} />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-rose-400 font-bold block">
                    Revista Digital • {latestMagazine.date}
                  </span>
                  <h3 className="text-xs sm:text-sm font-serif font-bold text-stone-100 group-hover:text-rose-300 transition-colors truncate">
                    {latestMagazine.title}
                  </h3>
                  <p className="text-[11px] text-stone-400 truncate">
                    {latestMagazine.description}
                  </p>
                </div>
              </button>
            )}
          </div>
        </section>

        {/* Barra de Filtro: Todas vs Mis fotos elegidas */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-stone-900/70 border border-white/10 rounded-2xl p-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setOnlyFavorites(false)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                !onlyFavorites
                  ? 'bg-stone-200 text-stone-950 font-bold shadow'
                  : 'bg-stone-950/70 text-stone-400 hover:text-stone-200 border border-white/5'
              }`}
            >
              Todas ({albumPhotos.length})
            </button>

            <button
              onClick={() => setOnlyFavorites(true)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
                onlyFavorites
                  ? 'bg-rose-600 text-white font-bold shadow'
                  : 'bg-stone-950/70 text-stone-300 hover:text-rose-300 border border-white/10'
              }`}
            >
              <Heart size={13} className={onlyFavorites || favoriteCountInActiveAlbum > 0 ? 'fill-current' : ''} />
              <span>Mis fotos elegidas ({favoriteCountInActiveAlbum})</span>
            </button>
          </div>

          <span className="text-[11px] font-mono text-stone-400">
            Tocá el ❤️ para guardar tus favoritas o «Alta calidad» para descargar sin marcas de agua
          </span>
        </div>

        {/* Estado de carga o Grilla Masonry */}
        {isLoadingPhotos ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-stone-400">
            <Loader2 size={28} className="animate-spin text-amber-400" />
            <p className="text-xs font-mono uppercase tracking-wider">Cargando galería en alta definición...</p>
          </div>
        ) : visiblePhotos.length === 0 ? (
          <div className="py-14 px-4 text-center rounded-2xl bg-stone-900/60 border border-white/10 space-y-3">
            <Heart size={28} className="mx-auto text-stone-500" />
            <p className="text-sm text-stone-300 font-medium">
              {onlyFavorites
                ? 'Todavía no marcaste ninguna foto como elegida en este evento.'
                : 'No hay fotografías cargadas en este álbum por el momento.'}
            </p>
            {onlyFavorites && (
              <button
                onClick={() => setOnlyFavorites(false)}
                className="px-4 py-2 rounded-xl bg-amber-400 text-stone-950 text-xs font-bold uppercase tracking-wider"
              >
                Ver todas las fotos
              </button>
            )}
          </div>
        ) : (
          <div className="columns-2 sm:columns-3 lg:columns-4 gap-3 sm:gap-4">
            {visiblePhotos.map((photo) => renderPhotoCard(photo))}
          </div>
        )}

        {/* Cierre discreto al final de la galería */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 text-xs text-stone-400">
          <button
            onClick={closeAlbum}
            className="px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 border border-white/10 text-stone-200 font-mono uppercase tracking-wider flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft size={14} />
            <span>Volver a todos los eventos</span>
          </button>

          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="px-3.5 py-2 rounded-xl bg-stone-900/70 hover:bg-stone-800 border border-white/10 text-stone-300 font-mono uppercase tracking-wider transition-colors"
          >
            Subir al inicio ↑
          </button>
        </div>

        {/* Visor Lightbox a pantalla completa */}
        {lightboxIndex !== null && (
          <EventLightboxModal
            album={activeAlbum}
            photos={albumPhotos}
            currentIndex={lightboxIndex}
            isOpen={lightboxIndex !== null}
            isFavorite={isPhotoFavorite}
            onToggleFavorite={toggleFavorite}
            onChangeIndex={(idx) => setLightboxIndex(idx)}
            onClose={() => setLightboxIndex(null)}
          />
        )}
      </div>
    );
  }

  // ============================================================================
  // VISTA A: ÍNDICE PRINCIPAL DE EVENTOS Y COBERTURAS LOCALES
  // ============================================================================
  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 pb-24 text-stone-100">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 sm:p-2.5 rounded-xl bg-stone-900 border border-white/10 text-stone-300 hover:text-white hover:bg-stone-800 transition-all flex items-center gap-1.5"
            title="Volver al Inicio"
          >
            <ArrowLeft size={18} />
            <span className="text-xs font-mono uppercase tracking-wider hidden sm:inline">Inicio</span>
          </button>
          <div>
            <h1 className="text-xl sm:text-3xl font-serif font-bold text-stone-100 flex items-center gap-2">
              <Camera size={24} className="text-emerald-400" />
              Fotos de Eventos
            </h1>
            <p className="text-xs text-stone-400">
              Coberturas locales, deportes y cultura comunitaria. Buscá tus fotos y descargalas en alta calidad.
            </p>
          </div>
        </div>

        {/* Buscador de eventos */}
        <div className="relative w-full sm:w-64">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar torneo, lugar o evento..."
            className="w-full bg-stone-900 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-stone-200 placeholder-stone-500 focus:outline-none focus:border-emerald-400/50"
          />
        </div>
      </div>

      {/* Filtros por categoría y año */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {availableCategories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-emerald-500 text-stone-950 font-bold shadow'
                  : 'bg-stone-900/80 text-stone-400 border border-white/5 hover:bg-stone-800 hover:text-stone-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-mono uppercase tracking-widest text-stone-500 mr-1">
            Año:
          </span>
          {availableYears.map((yr) => (
            <button
              key={yr}
              onClick={() => setSelectedYear(yr)}
              className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-all ${
                selectedYear === yr
                  ? 'bg-amber-400 text-stone-950 font-bold'
                  : 'bg-stone-900 text-stone-400 border border-white/10 hover:text-stone-200'
              }`}
            >
              {yr}
            </button>
          ))}
        </div>
      </div>

      {/* Grilla de tarjetas de eventos */}
      {filteredAlbums.length === 0 ? (
        <div className="text-center py-14 rounded-2xl bg-stone-900/60 border border-white/10 space-y-2">
          <p className="text-sm text-stone-300">No encontramos álbumes con esos filtros.</p>
          <button
            onClick={() => {
              setSearchTerm('');
              setSelectedCategory('Todas');
              setSelectedYear('Todos');
            }}
            className="text-xs text-amber-400 underline"
          >
            Mostrar todos los eventos
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredAlbums.map((album) => {
            const coverSrc = getEventThumbUrl(album.coverUrl, 800);
            const photoCount = albumCounts[album.id] ?? album.photos.length;

            return (
              <div
                key={album.id}
                onClick={() => openAlbum(album)}
                className="rounded-2xl bg-stone-900/90 border border-white/10 hover:border-emerald-400/50 overflow-hidden flex flex-col justify-between group cursor-pointer shadow-xl transition-all hover:scale-[1.01]"
              >
                <div>
                  <div className="relative aspect-[16/10] bg-stone-950 overflow-hidden">
                    <img
                      src={coverSrc}
                      alt={album.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-transparent to-black/30" />

                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded bg-emerald-500 text-stone-950 text-[10px] font-mono uppercase font-black shadow">
                        {album.category}
                      </span>
                      {album.isFeatured && (
                        <span className="px-2 py-0.5 rounded bg-amber-400 text-stone-950 text-[10px] font-mono uppercase font-black shadow">
                          Reciente
                        </span>
                      )}
                    </div>

                    <span className="absolute bottom-2.5 right-3 px-2 py-0.5 rounded bg-black/80 backdrop-blur-md text-stone-200 text-[10px] font-mono border border-white/10 flex items-center gap-1">
                      <Images size={11} className="text-emerald-400" />
                      {photoCount > 0 ? `${photoCount} fotos` : 'Galería Cloudinary'}
                    </span>
                  </div>

                  <div className="p-4 sm:p-5 space-y-2">
                    <h2 className="font-serif text-lg font-bold text-stone-100 group-hover:text-emerald-300 transition-colors leading-snug">
                      {album.title}
                    </h2>

                    <div className="flex flex-col gap-1 text-[11px] font-mono text-stone-400">
                      <span className="flex items-center gap-1.5">
                        <Calendar size={12} className="text-amber-400 shrink-0" />
                        {album.date}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <MapPin size={12} className="text-amber-400 shrink-0" />
                        {album.location}
                      </span>
                    </div>

                    <p className="text-xs text-stone-400 leading-relaxed line-clamp-2 pt-1">
                      {album.description}
                    </p>
                  </div>
                </div>

                <div className="px-4 sm:px-5 pb-4 pt-2 border-t border-white/5 flex items-center justify-between gap-2">
                  {album.sponsor ? (
                    <span className="text-[10px] font-mono text-amber-300/90 truncate">
                      ★ Auspicia {album.sponsor.name}
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono text-stone-500">
                      Descarga gratuita HD
                    </span>
                  )}

                  <span className="px-3 py-1.5 rounded-xl bg-emerald-500/15 group-hover:bg-emerald-500 text-emerald-300 group-hover:text-stone-950 border border-emerald-500/30 text-xs font-bold transition-colors shrink-0">
                    Abrir galería
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default EventosView;
