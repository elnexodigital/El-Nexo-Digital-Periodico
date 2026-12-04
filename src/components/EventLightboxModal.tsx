import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Download,
  Heart,
  Share2,
  Check,
  Loader2,
  Camera,
} from 'lucide-react';
import type { EventAlbum, EventPhotoItem } from '../types.ts';
import {
  resolveEventPhotoBaseUrl,
  getEventLightboxUrl,
  triggerEventPhotoDownload,
} from '../utils/eventMedia.ts';

interface EventLightboxModalProps {
  album: EventAlbum;
  photos: EventPhotoItem[];
  currentIndex: number;
  isOpen: boolean;
  isFavorite: (photoId: string) => boolean;
  onToggleFavorite: (photoId: string) => void;
  onChangeIndex: (newIndex: number) => void;
  onClose: () => void;
}

const EventLightboxModal: React.FC<EventLightboxModalProps> = ({
  album,
  photos,
  currentIndex,
  isOpen,
  isFavorite,
  onToggleFavorite,
  onChangeIndex,
  onClose,
}) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const safeIndex = Math.max(0, Math.min(currentIndex, photos.length - 1));
  const currentPhoto = photos[safeIndex];

  const hasPrev = safeIndex > 0;
  const hasNext = safeIndex < photos.length - 1;

  const goPrev = () => {
    if (hasPrev) onChangeIndex(safeIndex - 1);
  };

  const goNext = () => {
    if (hasNext) onChangeIndex(safeIndex + 1);
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && safeIndex > 0) onChangeIndex(safeIndex - 1);
      if (e.key === 'ArrowRight' && safeIndex < photos.length - 1) onChangeIndex(safeIndex + 1);
    };
    window.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, safeIndex, photos.length, onChangeIndex, onClose]);

  if (!isOpen || !currentPhoto) return null;

  const baseUrl = resolveEventPhotoBaseUrl(currentPhoto, album.cloudName);
  const previewUrl = getEventLightboxUrl(baseUrl);
  const fav = isFavorite(currentPhoto.id);

  const handleDownload = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      await triggerEventPhotoDownload(
        baseUrl,
        `el-nexo-${album.slug}-foto-${safeIndex + 1}`
      );
    } finally {
      setTimeout(() => setIsDownloading(false), 600);
    }
  };

  const handleSharePhoto = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?evento=${encodeURIComponent(album.slug)}&foto=${safeIndex + 1}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${album.title} — Foto ${safeIndex + 1}`,
          text: `Mirá esta foto de ${album.title} en El Nexo Digital`,
          url: shareUrl,
        });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2200);
      } catch {
        // Silencioso si el navegador bloquea el portapapeles
      }
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
    touchStartY.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const endY = e.changedTouches[0]?.clientY ?? touchStartY.current;
    const diffX = endX - touchStartX.current;
    const diffY = endY - touchStartY.current;

    if (Math.abs(diffX) > 45 && Math.abs(diffX) > Math.abs(diffY)) {
      if (diffX > 0 && hasPrev) {
        goPrev();
      } else if (diffX < 0 && hasNext) {
        goNext();
      }
    }
    touchStartX.current = null;
    touchStartY.current = null;
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col justify-between text-stone-100 select-none"
      role="dialog"
      aria-modal="true"
      aria-label={`Visor de fotos: ${album.title}`}
    >
      {/* Barra superior del visor */}
      <div className="flex items-center justify-between gap-3 px-3 sm:px-6 py-3 bg-stone-950/80 border-b border-white/10">
        <div className="min-w-0 flex items-center gap-2.5">
          <span className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 shrink-0">
            <Camera size={16} />
          </span>
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-serif font-bold text-stone-100 truncate">
              {album.title}
            </h3>
            <p className="text-[10px] font-mono text-stone-400">
              Foto {safeIndex + 1} de {photos.length} • {album.date}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => onToggleFavorite(currentPhoto.id)}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-all ${
              fav
                ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                : 'bg-stone-900 text-stone-300 border-white/10 hover:border-rose-400/40 hover:text-rose-200'
            }`}
            title={fav ? 'Quitar de mis elegidas' : 'Guardar en mis fotos elegidas'}
          >
            <Heart size={14} className={fav ? 'fill-rose-400 text-rose-400' : ''} />
            <span className="hidden sm:inline">{fav ? 'Elegida' : 'Elegir'}</span>
          </button>

          <button
            onClick={handleSharePhoto}
            className="px-2.5 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-stone-200 border border-white/10 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            title="Compartir enlace de esta foto"
          >
            {copiedLink ? <Check size={14} className="text-emerald-400" /> : <Share2 size={14} />}
            <span className="hidden sm:inline">{copiedLink ? 'Copiado' : 'Compartir'}</span>
          </button>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-stone-300 hover:text-white border border-white/10 transition-colors"
            title="Cerrar visor (Esc)"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Área central de la fotografía */}
      <div
        className="relative flex-1 flex items-center justify-center p-2 sm:p-6 overflow-hidden"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {hasPrev && (
          <button
            onClick={goPrev}
            className="absolute left-2 sm:left-5 z-10 p-2.5 sm:p-3 rounded-full bg-stone-950/75 hover:bg-amber-400 hover:text-stone-950 text-stone-100 border border-white/15 shadow-xl transition-all"
            title="Foto anterior (←)"
            aria-label="Foto anterior"
          >
            <ChevronLeft size={22} />
          </button>
        )}

        <img
          key={currentPhoto.id}
          src={previewUrl}
          alt={currentPhoto.caption || `${album.title} - Foto ${safeIndex + 1}`}
          className="max-h-full max-w-full object-contain rounded-lg shadow-2xl select-none"
          referrerPolicy="no-referrer"
        />

        {hasNext && (
          <button
            onClick={goNext}
            className="absolute right-2 sm:right-5 z-10 p-2.5 sm:p-3 rounded-full bg-stone-950/75 hover:bg-amber-400 hover:text-stone-950 text-stone-100 border border-white/15 shadow-xl transition-all"
            title="Siguiente foto (→)"
            aria-label="Siguiente foto"
          >
            <ChevronRight size={22} />
          </button>
        )}
      </div>

      {/* Barra inferior con epígrafe y descarga en alta calidad */}
      <div className="px-3 sm:px-6 py-3 sm:py-4 bg-stone-950/90 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="text-center sm:text-left min-w-0">
          {currentPhoto.caption ? (
            <p className="text-xs sm:text-sm text-stone-200 leading-snug">
              {currentPhoto.caption}
            </p>
          ) : (
            <p className="text-xs text-stone-400 font-mono">
              Archivo original sin marcas de agua • Listo para guardar o imprimir
            </p>
          )}
          <p className="text-[10px] font-mono text-stone-500 mt-0.5 sm:hidden">
            Deslizá a los costados para cambiar de foto
          </p>
        </div>

        <button
          onClick={handleDownload}
          disabled={isDownloading}
          className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-70 text-stone-950 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(251,191,36,0.3)] transition-all active:scale-95 shrink-0"
        >
          {isDownloading ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              <span>Preparando descarga...</span>
            </>
          ) : (
            <>
              <Download size={16} />
              <span>Descargar foto en alta calidad</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default EventLightboxModal;
