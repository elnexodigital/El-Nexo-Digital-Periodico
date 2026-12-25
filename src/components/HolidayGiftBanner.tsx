import React, { useEffect, useRef, useState } from 'react';
import { Gift, Play, Pause, Download, Sparkles, Music } from 'lucide-react';

const HOLIDAY_PLAYLIST_URL =
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1798217441/playlist_de_navidad_exws3k.mp3';
const HOLIDAY_PLAYLIST_DOWNLOAD_URL =
  'https://res.cloudinary.com/ddmj6zevz/video/upload/fl_attachment:Playlist_de_Navidad_El_Nexo_Digital/v1798217441/playlist_de_navidad_exws3k.mp3';

// Visible hasta el 10 de enero inclusive; se oculta automáticamente a partir del 11/01/2027
const HOLIDAY_EXPIRY_DATE = new Date('2027-01-11T00:00:00');

const formatTime = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export const HolidayGiftBanner: React.FC = () => {
  const [isVisible] = useState(() => new Date() < HOLIDAY_EXPIRY_DATE);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleLoadedMetadata = () => setDuration(audio.duration || 0);
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };
    const handlePause = () => setIsPlaying(false);
    const handlePlay = () => setIsPlaying(true);

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('play', handlePlay);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('play', handlePlay);
    };
  }, []);

  if (!isVisible) return null;

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
    } else {
      window.dispatchEvent(new Event('pauseRadio'));
      audio.play().catch((err) => {
        console.error('Error reproduciendo la playlist de Navidad:', err);
      });
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    const nextTime = Number(e.target.value);
    if (audio && Number.isFinite(nextTime)) {
      audio.currentTime = nextTime;
      setCurrentTime(nextTime);
    }
  };

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <section
      className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-amber-400/50 bg-gradient-to-br from-rose-950/90 via-stone-900/95 to-amber-950/60 p-4 sm:p-6 shadow-[0_0_35px_rgba(245,158,11,0.16)]"
      aria-label="Regalo de las Fiestas: Playlist de Navidad"
    >
      {/* Destellos sutiles decorativos */}
      <div className="pointer-events-none absolute -top-12 -right-12 h-44 w-44 rounded-full bg-amber-400/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-14 -left-10 h-44 w-44 rounded-full bg-rose-500/20 blur-3xl" />

      <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Ícono paquete de regalo + texto */}
        <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
          <button
            onClick={togglePlay}
            className="relative shrink-0 w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-rose-600 via-red-600 to-rose-800 border-2 border-amber-300/80 shadow-[0_0_24px_rgba(251,191,36,0.35)] flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer group"
            title={isPlaying ? 'Pausar regalo musical' : 'Abrir y escuchar regalo musical'}
          >
            {/* Cinta dorada horizontal y vertical formando paquete de regalo */}
            <span className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-2.5 bg-amber-300/25" />
            <span className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-2.5 bg-amber-300/25" />
            <Gift
              size={30}
              strokeWidth={2}
              className={`relative z-10 text-amber-200 drop-shadow ${
                isPlaying ? 'animate-pulse' : 'group-hover:scale-110 transition-transform'
              }`}
            />
            <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-amber-300 text-stone-950 flex items-center justify-center shadow">
              <Sparkles size={11} />
            </span>
          </button>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/30 border border-amber-300/40 text-amber-200 text-[10px] font-mono uppercase font-bold tracking-wider">
                <Gift size={10} />
                Regalo de las Fiestas
              </span>
              <span className="text-[10px] font-mono uppercase tracking-wider text-amber-300/80">
                Disponible hasta el 10 de enero
              </span>
            </div>

            <h2 className="text-lg sm:text-2xl font-serif font-bold text-stone-50 leading-tight flex items-center gap-2">
              <span>Playlist de Navidad</span>
              <Music size={18} className="text-amber-300 shrink-0 hidden sm:inline" />
            </h2>

            <p className="text-xs sm:text-sm text-stone-300 leading-snug">
              Una selección especial con los últimos temas propios de{' '}
              <span className="text-amber-200 font-semibold">Leo Castrillo</span> para acompañarte en estas fiestas.
            </p>
          </div>
        </div>

        {/* Botones de acción */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={togglePlay}
            className={`flex-1 sm:flex-none px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg hover:scale-105 active:scale-95 cursor-pointer ${
              isPlaying
                ? 'bg-emerald-400 hover:bg-emerald-300 text-stone-950 shadow-[0_0_20px_rgba(52,211,153,0.4)]'
                : 'bg-amber-400 hover:bg-amber-300 text-stone-950 shadow-[0_0_20px_rgba(251,191,36,0.4)]'
            }`}
          >
            {isPlaying ? (
              <>
                <Pause size={16} fill="currentColor" />
                <span>Pausar</span>
              </>
            ) : (
              <>
                <Play size={16} fill="currentColor" className="ml-0.5" />
                <span>Escuchar regalo</span>
              </>
            )}
          </button>

          <a
            href={HOLIDAY_PLAYLIST_DOWNLOAD_URL}
            download="Playlist_de_Navidad_El_Nexo_Digital.mp3"
            className="px-3.5 py-2.5 rounded-xl bg-stone-950/70 hover:bg-stone-800 border border-amber-400/30 text-amber-200 hover:text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
            title="Descargar playlist de regalo en MP3"
          >
            <Download size={15} />
            <span className="hidden sm:inline">Bajar MP3</span>
          </a>
        </div>
      </div>

      {/* Barra de progreso interactiva */}
      {(isPlaying || currentTime > 0) && (
        <div className="relative z-10 mt-4 pt-3 border-t border-white/10 flex items-center gap-3">
          <span className="text-[10px] font-mono text-amber-200 tabular-nums w-10 text-right shrink-0">
            {formatTime(currentTime)}
          </span>

          <div className="relative flex-1 flex items-center">
            <div className="w-full h-1.5 rounded-full bg-stone-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-rose-400 via-amber-300 to-emerald-400 transition-all duration-150"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={duration || 0}
              step={1}
              value={currentTime}
              onChange={handleSeek}
              aria-label="Posición de reproducción de la Playlist de Navidad"
              className="absolute inset-0 w-full opacity-0 cursor-pointer"
            />
          </div>

          <span className="text-[10px] font-mono text-stone-400 tabular-nums w-10 shrink-0">
            {duration > 0 ? formatTime(duration) : '--:--'}
          </span>
        </div>
      )}

      <audio ref={audioRef} src={HOLIDAY_PLAYLIST_URL} preload="none" />
    </section>
  );
};

export default HolidayGiftBanner;
