import { useState, useEffect, useRef, useCallback, forwardRef, useImperativeHandle } from 'react';
import { Home, Play, Pause, SkipForward, BookOpen, Mic, Search, Camera } from 'lucide-react';
import type { MusicTrack, HeaderControls, NewsBroadcast, PodcastMP3 } from '../types.ts';

// Static Imports for Radio Data
import { GREETING_AUDIOS } from '../greetings.ts';
import { NEWS_BROADCASTS } from '../data/broadcasts.ts';
import { 
  ONLY_GENERAL, 
  ONLY_LEO, 
  ONLY_PODCASTS, 
  ONLY_MICROPROGRAMS,
  ONLY_JINGLES, 
  ONLY_SEPARATORS,
  COLLECTIONS_PROMO_TRACK
} from '../data/music.ts';
import { PODCASTS_MP3 } from '../data/podcastsMP3.ts';
import {
  loadMusicTracksFromTags,
  loadGreetingsFromTag,
  loadPodcastsFromTags,
  loadFillerVoicesFromTags,
  normalizeTrackKey,
  deduplicateTracks,
  type GreetingTagPools
} from '../utils/musicMedia.ts';
import { MONDAY_ONLY_AUDIO_URL } from '../data/musicTags.ts';
import PWAInstallButton from './PWAInstallButton.tsx';

interface HeaderProps {
  currentView: string;
  onNavigate: (view: string) => void;
  onOpenSearch?: () => void;
  onPlayingStateChange?: (playing: boolean) => void;
}

const shuffleArray = <T,>(array: T[]): T[] => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

const VIDEO_URLS: string[] = [
  'https://res.cloudinary.com/dus9zcgen/video/upload/v1783795280/3_idau6v.mp4',
  'https://res.cloudinary.com/dus9zcgen/video/upload/v1783795263/9_csxhey.mp4',
  'https://res.cloudinary.com/dus9zcgen/video/upload/v1783795268/10_unxnjq.mp4',
  'https://res.cloudinary.com/dus9zcgen/video/upload/v1783795264/8_rn9ldc.mp4',
  'https://res.cloudinary.com/dus9zcgen/video/upload/v1783795257/1_dyovqt.mp4',
  'https://res.cloudinary.com/dus9zcgen/video/upload/v1783795214/4_btsrz2.mp4',
  'https://res.cloudinary.com/dus9zcgen/video/upload/v1783795213/2_afasek.mp4',
  'https://res.cloudinary.com/dus9zcgen/video/upload/v1783795212/5_jwvrlu.mp4',
  'https://res.cloudinary.com/dus9zcgen/video/upload/v1783795196/6_nscbvc.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1774064355/marquesina_app1_aekb22.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1774064347/marquesina_app9_ldnyru.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1774064345/marquesina_app10_qgc8in.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1774064345/marquesina_app7_ohnqqj.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1774064344/marquesina_app6_hglg7r.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1774064341/marquesina_app11_vacrxs.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1774064341/marquesina_app5_rbxigs.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1774064337/marquesina_app8_ecjgfn.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1774064334/marquesina_app3_grkc5b.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1774064333/marquesina_app2_cjf782.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1774064329/marquesina_app4_a9cztq.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1774064329/marquesina_app_vfb7wa.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1757877700/tu_compa%C3%B1%C3%ADa2_nalqjp.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1757877508/tu_compa%C3%B1%C3%ADa_11_el38c4.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1757877473/tu_compa%C3%B1%C3%ADa_10_t5gpkm.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1757877470/tu_compa%C3%B1%C3%ADa_9_iomwyb.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1757877469/tu_compa%C3%B1%C3%ADa_8_bnqoa2.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1757877467/tu_compa%C3%B1%C3%ADa_7_okxvw2.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1757877467/tu_compa%C3%B1%C3%ADa_6_kkiqlc.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1757877465/tu_compa%C3%B1%C3%ADa_5_x13zf0.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1757877463/tu_compa%C3%B1%C3%ADa_4_jk7aeq.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1757877430/tu_compa%C3%B1%C3%ADa3_aoreex.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1757874034/tu_compa%C3%B1%C3%ADa_247_srq9ah.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1756345297/14_okcuk0.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1756345296/13_debkpb.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1756345294/12_ringmi.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1756345293/11_gud5kv.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1756345293/10_io3g8k.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1756345294/9_ulzdcy.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1756345059/8_vng8sz.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1756345004/7_aw3cxt.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1756345005/6_jdroij.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1756345004/5_ivvibp.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1756345005/4_hczosi.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1756345003/3_thswfg.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1756345002/2_gthspn.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1756345001/1_ndgmbp.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1756344401/spot_10_segundos_completo_gtdtqu.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1756344390/spot10_segundos_completo_zsk1g7.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1756344378/spot_10_segundos_completo_hhoeeb.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1756344292/spot_10_segundos_completo_bkagma.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1756344282/spot10segundos_completo_rku0iy.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1756344274/spot_10_segundos_completo_fzdqlg.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1756344264/spot_10_segundos_completo_kmryb2.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1756344252/spot_10_segundos_yirf7x.mp4',
  'https://res.cloudinary.com/ddmj6zevz/video/upload/v1755907719/animaci%C3%B3n_APP_pvxjop.mp4',
];

const Header = forwardRef<HeaderControls, HeaderProps>(({
  currentView,
  onNavigate,
  onOpenSearch,
  onPlayingStateChange
}, ref) => {

  const [currentDate, setCurrentDate] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isGreetingPlaying, setIsGreetingPlaying] = useState(false);
  const [videoQueue, setVideoQueue] = useState(() => shuffleArray(VIDEO_URLS));
  const [musicQueue, setMusicQueue] = useState<MusicTrack[]>([]);
  const [trackInstanceSeq, setTrackInstanceSeq] = useState(0);
  const [hasGreetingPlayed, setHasGreetingPlayed] = useState(false);
  const [playedBroadcasts, setPlayedBroadcasts] = useState<Record<number, boolean>>({});
  const [activeBroadcast, setActiveBroadcast] = useState<NewsBroadcast | null>(null);
  const [activePodcastMP3, setActivePodcastMP3] = useState<PodcastMP3 | null>(null);

  const audioRef = useRef<HTMLAudioElement>(null);
  const greetingAudioRef = useRef<HTMLAudioElement | null>(null);
  const newsAudioRef = useRef<HTMLAudioElement | null>(null);
  const separatorAudioRef = useRef<HTMLAudioElement | null>(null);
  const podcastMP3AudioRef = useRef<HTMLAudioElement | null>(null);
  const commercialJingleAudioRef = useRef<HTMLAudioElement | null>(null);
  const timeJingleAudioRef = useRef<HTMLAudioElement | null>(null);
  const musicVolumeRef = useRef(1.0);

  const recentVideosRef = useRef<string[]>([]);
  const extraMusicRef = useRef<{ general: MusicTrack[]; leo: MusicTrack[] }>({ general: [], leo: [] });
  const extraPodcastsRef = useRef<{ items: PodcastMP3[]; tracks: MusicTrack[] }>({ items: [], tracks: [] });
  const extraFillersRef = useRef<MusicTrack[]>([]);
  const extraGreetingsRef = useRef<GreetingTagPools>({ morning: [], afternoon: [], night: [], anytime: [] });
  const greetingBagsRef = useRef<{ morning: string[]; afternoon: string[]; night: string[] }>({
    morning: [],
    afternoon: [],
    night: []
  });
  const greetingSlotCounterRef = useRef(0);
  const lunesSlotCounterRef = useRef(0);
  const failedUrlsRef = useRef<Set<string>>(new Set());
  const handlingErrorUrlRef = useRef<string>('');
  const consecutiveSkipsRef = useRef<{ count: number; windowStart: number }>({ count: 0, windowStart: 0 });

  const activePodcastMP3Ref = useRef(activePodcastMP3);
  useEffect(() => {
    activePodcastMP3Ref.current = activePodcastMP3;
  }, [activePodcastMP3]);

  useEffect(() => {
    const updateDate = () => {
      const now = new Date();
      const options: Intl.DateTimeFormatOptions = { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' };
      setCurrentDate(now.toLocaleDateString('es-AR', options).replace(',', ' -'));
    };
    updateDate();
    const interval = setInterval(updateDate, 60000);
    return () => clearInterval(interval);
  }, []);

  const getGreetingTimeOfDay = useCallback((): 'morning' | 'afternoon' | 'night' => {
    const hours = new Date().getHours();
    if (hours >= 6 && hours < 12) return 'morning';
    if (hours >= 12 && hours < 19) return 'afternoon';
    return 'night';
  }, []);

  const pickTimeAwareGreetingUrl = useCallback((avoidUrl?: string): { url: string; slot: 'morning' | 'afternoon' | 'night' } | null => {
    const slot = getGreetingTimeOfDay();
    const failed = failedUrlsRef.current;

    const mergedPool = Array.from(
      new Set([
        ...(GREETING_AUDIOS[slot] || []),
        ...(extraGreetingsRef.current[slot] || []),
        ...(extraGreetingsRef.current.anytime || [])
      ])
    ).filter(u => u && !failed.has(u));

    if (mergedPool.length === 0) return null;

    let bag = greetingBagsRef.current[slot].filter(u => mergedPool.includes(u) && !failed.has(u));
    if (bag.length === 0) {
      bag = shuffleArray(mergedPool);
    }

    if (avoidUrl && bag.length > 1 && bag[0] === avoidUrl) {
      const first = bag.shift();
      if (first) bag.push(first);
    }

    const picked = bag.shift();
    greetingBagsRef.current[slot] = bag;
    return picked ? { url: picked, slot } : null;
  }, [getGreetingTimeOfDay]);

  const buildTimeAwareGreetingTrack = useCallback((avoidUrl?: string): MusicTrack | null => {
    const picked = pickTimeAwareGreetingUrl(avoidUrl);
    if (!picked) return null;
    greetingSlotCounterRef.current += 1;
    const labelMap = {
      morning: 'SALUDO DE MAÑANA — El Nexo Digital',
      afternoon: 'SALUDO DE TARDE — El Nexo Digital',
      night: 'SALUDO DE NOCHE — El Nexo Digital'
    };
    return {
      id: `greeting_dynamic_${greetingSlotCounterRef.current}`,
      url: picked.url,
      description: labelMap[picked.slot]
    };
  }, [pickTimeAwareGreetingUrl]);

  // Función para generar una cola de reproducción balanceada (Reloj de Radio)
  const generateBalancedQueue = useCallback((): MusicTrack[] => {
    const queue: MusicTrack[] = [];
    const failedUrls = failedUrlsRef.current;

    const filterWorking = (list: MusicTrack[]) => list.filter(t => t.url && !failedUrls.has(t.url));

    const existingGeneralKeys = new Set(ONLY_GENERAL.map(t => normalizeTrackKey(t.url)).filter(Boolean));
    const existingLeoKeys = new Set(ONLY_LEO.map(t => normalizeTrackKey(t.url)).filter(Boolean));

    const generalMusic = shuffleArray(
      filterWorking([
        ...ONLY_GENERAL,
        ...deduplicateTracks(extraMusicRef.current.general, existingGeneralKeys)
      ])
    );
    const leoMusic = shuffleArray(
      filterWorking([
        ...ONLY_LEO,
        ...deduplicateTracks(extraMusicRef.current.leo, existingLeoKeys)
      ])
    );
    const existingPodcastKeys = new Set(ONLY_PODCASTS.map(t => normalizeTrackKey(t.url)).filter(Boolean));
    const podcasts = shuffleArray(
      filterWorking([
        ...ONLY_PODCASTS,
        ...deduplicateTracks(extraPodcastsRef.current.tracks, existingPodcastKeys)
      ])
    );
    const microprograms = shuffleArray(filterWorking(ONLY_MICROPROGRAMS));
    const jingles = shuffleArray(deduplicateTracks(filterWorking(ONLY_JINGLES)));
    const separators = shuffleArray(
      deduplicateTracks(
        filterWorking([
          ...ONLY_SEPARATORS,
          ...extraFillersRef.current
        ])
      )
    );
    const promoSpot = !failedUrls.has(COLLECTIONS_PROMO_SPOT_URL()) ? COLLECTIONS_PROMO_TRACK : null;

    let gPool = [...generalMusic];
    let lPool = [...leoMusic];
    let pPool = [...podcasts];
    let mPool = [...microprograms];
    let jPool = [...jingles];
    let sPool = [...separators];

    const pushSafe = (track: MusicTrack | null) => {
      if (!track || !track.url || failedUrls.has(track.url)) return;
      const last = queue[queue.length - 1];
      if (last) {
        if (last.url === track.url) return;
        const lastKey = normalizeTrackKey(last.url);
        const nextKey = normalizeTrackKey(track.url);
        if (lastKey && nextKey && lastKey === nextKey) return;
      }
      queue.push(track);
    };

    const getNext = (pool: MusicTrack[], source: MusicTrack[]): MusicTrack | null => {
      if (source.length === 0) return null;
      if (pool.length === 0) {
        pool.push(...shuffleArray([...source]));
        const last = queue[queue.length - 1];
        if (last && pool.length > 1) {
          const lastKey = normalizeTrackKey(last.url);
          if (pool[0].url === last.url || (lastKey && normalizeTrackKey(pool[0].url) === lastKey)) {
            const first = pool.shift();
            if (first) pool.push(first);
          }
        }
      }
      return pool.shift() || null;
    };

    function COLLECTIONS_PROMO_SPOT_URL() {
      return COLLECTIONS_PROMO_TRACK.url;
    }

    // Generamos 60 bloques de programación variada
    for (let i = 0; i < 60; i++) {
      // 1. Siempre abrimos cada bloque con música variada (así el usuario escucha música al instante al dar Play)
      pushSafe(getNext(gPool, generalMusic));

      // 2. Contenido central: Podcast MP3 o Música de Leo Castrillo alternados
      if (i % 2 === 0) {
        const pod = getNext(pPool, podcasts);
        if (pod) {
          pushSafe(pod);
          if (i % 4 === 0 && promoSpot) {
            pushSafe(promoSpot);
          }
        }
      } else {
        pushSafe(getNext(lPool, leoMusic));
      }

      // 3. Bloque musical intermedio
      pushSafe(getNext(gPool, generalMusic));

      // 4. Microprogramas de radio cada 4 bloques + jingle comercial detrás
      if (i % 4 === 2) {
        const micro = getNext(mPool, microprograms);
        if (micro) {
          pushSafe(micro);
          pushSafe(getNext(jPool, jingles));
        }
      }

      // 5. Tema musical de cierre
      pushSafe(getNext(gPool, generalMusic));

      // 6. Jingle o Promo comercial intercalado sin repetir seguido
      if (i % 3 === 1) {
        pushSafe(getNext(jPool, jingles));
      } else if (i % 6 === 4 && promoSpot) {
        pushSafe(promoSpot);
      }

      // 7. Identidad / Separador institucional + Voces de relleno aleatorias (cualquier día y horario):
      const separatorInterval = separators.length > 1 ? 2 : 4;
      if (separators.length > 0 && i % separatorInterval === separatorInterval - 1) {
        pushSafe(getNext(sPool, separators));
      }

      // 8. Saludo del día según horario actual: cada 5 bloques (~16-18 temas, "de vez en cuando")
      // Se resuelve dinámicamente según la hora real al momento de entrar al aire.
      if (i % 5 === 2) {
        pushSafe(buildTimeAwareGreetingTrack(queue[queue.length - 1]?.url));
      }

      // 9. Turno exclusivo para los días Lunes ("Tranquilo Lunes"):
      // Sólo suena si al momento de entrar al aire el día local es Lunes (getDay() === 1).
      if (i % 6 === 0 && i % 5 !== 2 && !failedUrls.has(MONDAY_ONLY_AUDIO_URL)) {
        lunesSlotCounterRef.current += 1;
        pushSafe({
          id: `lunes_dynamic_${lunesSlotCounterRef.current}`,
          url: MONDAY_ONLY_AUDIO_URL,
          description: 'Especial Lunes — Tranquilo Lunes (El Nexo Digital)'
        });
      }
    }

    return queue;
  }, [buildTimeAwareGreetingTrack]);

  useEffect(() => {
    const balancedQueue = generateBalancedQueue();
    setMusicQueue(balancedQueue);

    let cancelled = false;
    loadGreetingsFromTag().then((tagGreetings) => {
      if (cancelled) return;
      extraGreetingsRef.current = tagGreetings;
    });

    Promise.all([loadMusicTracksFromTags(), loadPodcastsFromTags(), loadFillerVoicesFromTags()]).then(([musicRes, podcastRes, fillerTracks]) => {
      if (cancelled) return;

      const existingGeneralKeys = new Set(ONLY_GENERAL.map(t => normalizeTrackKey(t.url)).filter(Boolean));
      const existingLeoKeys = new Set(ONLY_LEO.map(t => normalizeTrackKey(t.url)).filter(Boolean));
      const existingPodcastKeys = new Set(ONLY_PODCASTS.map(t => normalizeTrackKey(t.url)).filter(Boolean));
      const existingSeparatorKeys = new Set(ONLY_SEPARATORS.map(t => normalizeTrackKey(t.url)).filter(Boolean));

      const uniqueGeneral = deduplicateTracks(musicRes.general, existingGeneralKeys);
      const uniqueLeo = deduplicateTracks(musicRes.leo, existingLeoKeys);
      const uniquePodcastTracks = deduplicateTracks(podcastRes.radioTracks, existingPodcastKeys);
      const uniqueFillers = deduplicateTracks(fillerTracks, existingSeparatorKeys);

      const hasNewMusic = uniqueGeneral.length > 0 || uniqueLeo.length > 0;
      const hasNewPodcasts = uniquePodcastTracks.length > 0;
      const hasNewFillers = uniqueFillers.length > 0;

      if (!hasNewMusic && !hasNewPodcasts && !hasNewFillers) return;

      if (hasNewMusic) {
        extraMusicRef.current = { general: uniqueGeneral, leo: uniqueLeo };
      }
      if (hasNewPodcasts) {
        const validIds = new Set(uniquePodcastTracks.map(t => t.id.replace('podcast_mp3_', '')));
        extraPodcastsRef.current = {
          items: podcastRes.podcasts.filter(p => validIds.has(p.id)),
          tracks: uniquePodcastTracks,
        };
      }
      if (hasNewFillers) {
        extraFillersRef.current = uniqueFillers;
      }

      setMusicQueue(prev => {
        const nextQueue = generateBalancedQueue();
        if (!prev[0]) return nextQueue;
        const currentUrl = prev[0].url;
        const currentKey = normalizeTrackKey(currentUrl);
        const filteredNext = nextQueue.filter((item, idx) => {
          if (idx > 0) return true;
          if (item.url === currentUrl) return false;
          const itemKey = normalizeTrackKey(item.url);
          return !(currentKey && itemKey && itemKey === currentKey);
        });
        return [prev[0], ...filteredNext];
      });
    });

    return () => {
      cancelled = true;
    };
  }, [generateBalancedQueue]);

  const selectNextVideo = useCallback(() => {
    setVideoQueue(prevQueue => {
      let [first, ...rest] = prevQueue;
      
      if (recentVideosRef.current.includes(first) && rest.length > 5) {
         const swapIndex = Math.floor(Math.random() * (rest.length - 1)) + 1;
         const temp = first;
         first = rest[swapIndex];
         rest[swapIndex] = temp;
      }

      const newHistory = [first, ...recentVideosRef.current].slice(0, 5);
      recentVideosRef.current = newHistory;

      if (rest.length === 0) {
        return shuffleArray(VIDEO_URLS);
      }
      return [...rest, first];
    });
  }, []);

  const playNextMusicTrack = useCallback(() => {
    handlingErrorUrlRef.current = '';
    setTrackInstanceSeq(seq => seq + 1);

    setMusicQueue(prevQueue => {
      const currentTrack = prevQueue[0];
      const failedUrls = failedUrlsRef.current;

      // Descartar pistas cuya URL falló en esta sesión
      const remaining = prevQueue.slice(1).filter(t => t.url && !failedUrls.has(t.url));

      // Evitar que el siguiente audio inmediato tenga exactamente la misma URL que acaba de sonar
      while (remaining.length > 1 && currentTrack && remaining[0].url === currentTrack.url) {
        const dup = remaining.shift();
        if (dup) remaining.push(dup);
      }

      // Si el track que acaba de terminar era un microprograma de radio, ponemos un jingle comercial detrás
      const isMicroProgram = currentTrack && (
        currentTrack.id.startsWith('micro_') && !currentTrack.id.startsWith('podcast_mp3_')
      );

      if (isMicroProgram) {
        const nextIsJingle = remaining[0] && (
          remaining[0].id.startsWith('jingle_') ||
          remaining[0].id.startsWith('promo_') ||
          (remaining[0].description && (
            remaining[0].description.toUpperCase().includes('PUBLICITARIO') ||
            remaining[0].description.toUpperCase().includes('COMERCIAL') ||
            remaining[0].description.toUpperCase().includes('JINGLE') ||
            remaining[0].description.toUpperCase().includes('PROMO')
          ))
        );

        const validJingles = ONLY_JINGLES.filter(
          j => j.url && !failedUrls.has(j.url) && j.url !== currentTrack.url
        );
        if (!nextIsJingle && validJingles.length > 0) {
          const randomJingle = validJingles[Math.floor(Math.random() * validJingles.length)];
          return [randomJingle, ...remaining];
        }
      }

      // Filtrar en tiempo real turnos exclusivos de Lunes si hoy NO es Lunes (getDay() !== 1)
      const isMonday = new Date().getDay() === 1;
      while (
        remaining.length > 0 &&
        remaining[0].id.startsWith('lunes_dynamic_') &&
        (!isMonday || failedUrls.has(MONDAY_ONLY_AUDIO_URL) || remaining[0].url === currentTrack?.url)
      ) {
        remaining.shift();
      }

      if (remaining.length <= 2) {
        const rebuilt = generateBalancedQueue();
        while (
          rebuilt.length > 1 &&
          rebuilt[0].id.startsWith('lunes_dynamic_') &&
          (!isMonday || failedUrls.has(MONDAY_ONLY_AUDIO_URL))
        ) {
          rebuilt.shift();
        }
        if (rebuilt.length > 1 && currentTrack && rebuilt[0].url === currentTrack.url) {
          const first = rebuilt.shift();
          if (first) rebuilt.push(first);
        }
        return rebuilt;
      }

      // Si el próximo ítem en entrar al aire es un turno de saludo,
      // lo actualizamos en tiempo real a la franja horaria actual del oyente.
      if (remaining[0]?.id.startsWith('greeting_dynamic_')) {
        const freshGreeting = buildTimeAwareGreetingTrack(currentTrack?.url);
        if (freshGreeting) {
          return [freshGreeting, ...remaining.slice(1)];
        }
        return remaining.slice(1);
      }

      return remaining;
    });
  }, [generateBalancedQueue, buildTimeAwareGreetingTrack]);

  // Refs para evitar doble salto en errores y bucles con URLs repetidas
  const lastPlayedSrcRef = useRef<string>('');
  const lastPlayedTrackRef = useRef<string>('');
  const stalledTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Escuchar evento global pauseRadio para pausar si otra vista reproduce contenido
  useEffect(() => {
    const handlePauseRadioEvent = () => {
      if (isPlaying) {
        pauseAllAudio();
        setIsGreetingPlaying(false);
        setIsPlaying(false);
      }
    };
    window.addEventListener('pauseRadio', handlePauseRadioEvent);
    return () => window.removeEventListener('pauseRadio', handlePauseRadioEvent);
  }, [isPlaying]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const skipFailedUrl = (failedUrl: string) => {
      if (!failedUrl || handlingErrorUrlRef.current === failedUrl) return;
      handlingErrorUrlRef.current = failedUrl;
      failedUrlsRef.current.add(failedUrl);

      const now = Date.now();
      if (now - consecutiveSkipsRef.current.windowStart > 3000) {
        consecutiveSkipsRef.current = { count: 1, windowStart: now };
      } else {
        consecutiveSkipsRef.current.count += 1;
      }

      if (consecutiveSkipsRef.current.count > 10) {
        console.warn('Demasiados audios consecutivos fallaron al cargar; pausando la radio por seguridad.');
        setIsPlaying(false);
        return;
      }

      playNextMusicTrack();
    };

    const handleMediaError = () => {
      const failedSrc = musicQueue[0]?.url || audio.currentSrc || audio.src;
      console.warn(`Audio error for: ${failedSrc}. Skipping track...`);
      skipFailedUrl(failedSrc);
    };

    // Stalled: los podcasts completos (de 15 a 45 min) son archivos más pesados que tardan
    // unos segundos en abrir el buffer inicial en Cloudinary. Damos 25 segundos antes de saltar.
    const handleStalled = () => {
      if (stalledTimeoutRef.current) clearTimeout(stalledTimeoutRef.current);
      stalledTimeoutRef.current = setTimeout(() => {
        if (audio.readyState < 2 && !audio.paused) {
          console.warn(`Audio playback stalled persistently for: ${audio.src}. Skipping...`);
          playNextMusicTrack();
        }
      }, 25000);
    };

    const handleClearStall = () => {
      consecutiveSkipsRef.current = { count: 0, windowStart: 0 };
      if (stalledTimeoutRef.current) {
        clearTimeout(stalledTimeoutRef.current);
        stalledTimeoutRef.current = null;
      }
    };

    audio.addEventListener('error', handleMediaError);
    audio.addEventListener('stalled', handleStalled);
    audio.addEventListener('playing', handleClearStall);
    audio.addEventListener('canplay', handleClearStall);
    audio.addEventListener('timeupdate', handleClearStall);
    audio.addEventListener('progress', handleClearStall);

    const currentTrack = musicQueue[0];
    if (!currentTrack) {
      return () => {
        audio.removeEventListener('error', handleMediaError);
        audio.removeEventListener('stalled', handleStalled);
        audio.removeEventListener('playing', handleClearStall);
        audio.removeEventListener('canplay', handleClearStall);
        audio.removeEventListener('timeupdate', handleClearStall);
        audio.removeEventListener('progress', handleClearStall);
        handleClearStall();
      };
    }

    if (currentTrack.id.startsWith('lunes_dynamic_') && new Date().getDay() !== 1) {
      playNextMusicTrack();
      return () => {
        audio.removeEventListener('error', handleMediaError);
        audio.removeEventListener('stalled', handleStalled);
        audio.removeEventListener('playing', handleClearStall);
        audio.removeEventListener('canplay', handleClearStall);
        audio.removeEventListener('timeupdate', handleClearStall);
        audio.removeEventListener('progress', handleClearStall);
        handleClearStall();
      };
    }

    if (failedUrlsRef.current.has(currentTrack.url)) {
      skipFailedUrl(currentTrack.url);
      return () => {
        audio.removeEventListener('error', handleMediaError);
        audio.removeEventListener('stalled', handleStalled);
        audio.removeEventListener('playing', handleClearStall);
        audio.removeEventListener('canplay', handleClearStall);
        audio.removeEventListener('timeupdate', handleClearStall);
        audio.removeEventListener('progress', handleClearStall);
        handleClearStall();
      };
    }

    const shouldPlayMusic = isPlaying && !isGreetingPlaying && !activeBroadcast;

    if (shouldPlayMusic) {
      const newSrc = currentTrack.url;
      const trackInstanceKey = `${currentTrack.id}::${trackInstanceSeq}`;

      if (lastPlayedTrackRef.current !== trackInstanceKey) {
        lastPlayedTrackRef.current = trackInstanceKey;

        // Actualizar UI de podcast si corresponde
        if (currentTrack.id.startsWith('podcast_mp3_')) {
          const podcastId = currentTrack.id.replace('podcast_mp3_', '');
          const podcastData =
            PODCASTS_MP3.find(p => String(p.id) === podcastId) ||
            extraPodcastsRef.current.items.find(p => String(p.id) === podcastId);
          setActivePodcastMP3(podcastData || null);
        } else {
          setActivePodcastMP3(null);
        }

        if (lastPlayedSrcRef.current !== newSrc) {
          console.log(`Playing next track: ${currentTrack.description} (${currentTrack.id})`);
          lastPlayedSrcRef.current = newSrc;
          audio.src = newSrc;
          audio.preload = 'auto';
          audio.load();
        } else {
          // Si por alguna razón el mismo archivo vuelve a reproducirse, reiniciamos desde 0:00
          audio.currentTime = 0;
        }
      }

      if (audio.paused || audio.ended) {
        audio.play().catch(error => {
          if (error.name !== 'AbortError') {
            console.warn(`Playback failed for ${newSrc}:`, error.name);
            if (error.name !== 'NotAllowedError') {
              skipFailedUrl(newSrc);
            }
          }
        });
      }
    } else {
      if (!audio.paused) {
        audio.pause();
      }
    }

    return () => {
      audio.removeEventListener('error', handleMediaError);
      audio.removeEventListener('stalled', handleStalled);
      audio.removeEventListener('playing', handleClearStall);
      audio.removeEventListener('canplay', handleClearStall);
      audio.removeEventListener('timeupdate', handleClearStall);
      audio.removeEventListener('progress', handleClearStall);
      handleClearStall();
    };
  }, [musicQueue, trackInstanceSeq, isPlaying, isGreetingPlaying, activeBroadcast, playNextMusicTrack]);

  const playBroadcast = useCallback((broadcast: NewsBroadcast, hour: number) => {
    const musicAudio = audioRef.current;
    if (podcastMP3AudioRef.current) {
      podcastMP3AudioRef.current.pause();
      podcastMP3AudioRef.current = null;
      setActivePodcastMP3(null);
      if (musicAudio) musicAudio.volume = musicVolumeRef.current;
    }
    setActiveBroadcast(broadcast);
    const resumeMusic = () => {
      setActiveBroadcast(null);
      if (newsAudioRef.current) {
          newsAudioRef.current.removeEventListener('ended', resumeMusic);
          newsAudioRef.current.removeEventListener('error', resumeMusic);
          newsAudioRef.current = null;
      }
    };
    newsAudioRef.current = new Audio(broadcast.url);
    newsAudioRef.current.addEventListener('ended', resumeMusic);
    newsAudioRef.current.addEventListener('error', (e) => {
        console.error("Broadcast play failed", e);
        resumeMusic();
    });
    newsAudioRef.current.play().catch(e => {
        console.error("Broadcast play promise rejected", e);
        resumeMusic();
    });
    setPlayedBroadcasts(prev => ({ ...prev, [hour]: true }));
  }, []);

  useEffect(() => {
    const checkTime = () => {
      const now = new Date();
      const hour = now.getHours();
      const minutes = now.getMinutes();
      if (hour === 0 && minutes === 0) {
        if (Object.keys(playedBroadcasts).length > 0) {
          setPlayedBroadcasts({});
        }
        return;
      }
      const broadcast = NEWS_BROADCASTS[hour];
      if (broadcast && minutes === 0 && !playedBroadcasts[hour] && isPlaying) {
        playBroadcast(broadcast, hour);
      }
    };
    const mountTimeout = setTimeout(checkTime, 1000); 
    const intervalId = setInterval(checkTime, 60 * 1000);
    return () => {
      clearTimeout(mountTimeout);
      clearInterval(intervalId);
    };
  }, [playedBroadcasts, playBroadcast, isPlaying]);

  const selectRandomGreeting = (): string | null => {
    const picked = pickTimeAwareGreetingUrl();
    return picked ? picked.url : null;
  };

  const pauseAllAudio = () => {
    if (audioRef.current) audioRef.current.pause();
    if (greetingAudioRef.current) greetingAudioRef.current.pause();
    if (separatorAudioRef.current) separatorAudioRef.current.pause();
    if (podcastMP3AudioRef.current) podcastMP3AudioRef.current.pause();
    if (newsAudioRef.current) newsAudioRef.current.pause();
    if (commercialJingleAudioRef.current) commercialJingleAudioRef.current.pause();
    if (timeJingleAudioRef.current) timeJingleAudioRef.current.pause();
  };
  
  const togglePlayPause = () => {
    const musicAudio = audioRef.current;
    if (!musicAudio) return;
    if (isPlaying) {
      pauseAllAudio();
      setIsGreetingPlaying(false);
      setIsPlaying(false);
      return;
    }
    setIsPlaying(true);
    if (!hasGreetingPlayed) {
      const greetingUrl = selectRandomGreeting();
      setHasGreetingPlayed(true);
      if (greetingUrl) {
        setIsGreetingPlaying(true);
        const greetingAudio = new Audio(greetingUrl);
        greetingAudioRef.current = greetingAudio;

        const onGreetingEnd = () => {
          setIsGreetingPlaying(false);
          greetingAudio.removeEventListener('ended', onGreetingEnd);
          greetingAudio.removeEventListener('error', onGreetingError);
        };
        const onGreetingError = () => {
          failedUrlsRef.current.add(greetingUrl);
          onGreetingEnd();
        };

        greetingAudio.addEventListener('ended', onGreetingEnd);
        greetingAudio.addEventListener('error', onGreetingError);
        greetingAudio.play().catch(onGreetingError);
        return;
      }
    }
  };

  const handleChangeVibe = () => {
    if (activeBroadcast) {
      newsAudioRef.current?.pause();
      setActiveBroadcast(null);
    }
    if (activePodcastMP3) {
      podcastMP3AudioRef.current?.pause();
      setActivePodcastMP3(null);
    }
    playNextMusicTrack();
    if (!isPlaying) setIsPlaying(true);
  };

  useEffect(() => {
    onPlayingStateChange?.(isPlaying);
  }, [isPlaying, onPlayingStateChange]);

  useImperativeHandle(ref, () => ({
    playRadio: () => { if (!isPlaying) togglePlayPause(); },
    pauseRadio: () => { if (isPlaying) togglePlayPause(); },
    getIsPlayingState: () => isPlaying,
  }));

  const currentTrack = musicQueue[0] || null;
  const currentTitle = activeBroadcast?.description || activePodcastMP3?.title || currentTrack?.description || 'El Nexo Digital';
  const currentArtist = isPlaying ? (activePodcastMP3?.artist || 'El Nexo Digital Radio') : 'El Nexo Digital Radio';

  const [listenerCount, setListenerCount] = useState(() => Math.floor(Math.random() * (142 - 85 + 1)) + 85);

  useEffect(() => {
    const interval = setInterval(() => {
      setListenerCount(Math.floor(Math.random() * (142 - 85 + 1)) + 85);
    }, 40000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="z-30 w-full pt-2 sm:pt-4 px-2 sm:px-4 flex flex-col items-center mb-2">
      {/* Barra superior mínima con marca y estado de transmisión */}
      <div className="w-full max-w-5xl flex items-center justify-between px-3 py-1.5 mb-1.5 text-xs text-stone-400">
        <div 
          onClick={() => onNavigate('hub')}
          className="flex items-center gap-2 cursor-pointer group"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)] animate-pulse" />
          <span className="font-serif tracking-wider uppercase text-amber-200/90 font-bold group-hover:text-amber-100 transition-colors">
            El Nexo Digital
          </span>
          <span className="hidden sm:inline text-stone-600 font-mono">|</span>
          <span className="hidden sm:inline text-[10px] font-mono tracking-widest uppercase text-stone-400">
            Ateneo & Radio Cultural
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {onOpenSearch && (
            <button
              onClick={onOpenSearch}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-stone-900 border border-white/10 hover:border-amber-400/40 text-stone-300 hover:text-amber-300 text-[10px] font-mono uppercase transition-colors"
              title="Buscar por contexto o tema en todo El Nexo"
            >
              <Search size={12} />
              <span className="hidden sm:inline">Buscar por tema</span>
            </button>
          )}

          <PWAInstallButton />

          {isPlaying ? (
            <span className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-500/30">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              Al Aire
            </span>
          ) : (
            <span className="text-[10px] font-mono uppercase tracking-wider text-stone-500 bg-stone-900/60 px-2 py-0.5 rounded-full border border-white/5">
              Pausa
            </span>
          )}
        </div>
      </div>

      {/* Contenedor principal compacto del reproductor (Video + Marquesina + Controles Play/Avance + Navegación) */}
      <div className="w-full max-w-5xl bg-stone-900/95 backdrop-blur-xl rounded-2xl sm:rounded-3xl border border-white/10 shadow-2xl overflow-hidden flex flex-col">
        
        {/* 1. Pantalla de Video - Totalmente limpia y despejada (sin botones ni textos flotantes encima) */}
        <div className="w-full aspect-[1080/380] sm:aspect-[1080/340] relative bg-black overflow-hidden">
          <video
            key={videoQueue[0]}
            src={videoQueue[0]}
            autoPlay
            muted
            loop={!!activeBroadcast}
            playsInline
            crossOrigin="anonymous"
            onEnded={activeBroadcast ? undefined : selectNextVideo}
            className="w-full h-full object-cover"
          />
        </div>

        {/* 2. Marquesina viva continua - Contador de audiencia y fecha incorporados directamente en el texto */}
        <div className="bg-black/95 border-y border-amber-500/30 py-2.5 overflow-hidden shadow-inner">
          <div className="marquee-container">
            <div className="marquee-content marquee-slow">
              <span className="text-amber-300 font-mono text-xs uppercase tracking-[0.25em] whitespace-nowrap leading-none font-semibold">
                🟢 HAY {listenerCount} NEXÓLOGOS EN LÍNEA, BIENVENIDOS &nbsp;&nbsp;&nbsp;✦&nbsp;&nbsp;&nbsp; {currentDate} &nbsp;&nbsp;&nbsp;✦&nbsp;&nbsp;&nbsp; SONANDO: {currentArtist} — {currentTitle} &nbsp;&nbsp;&nbsp;✦&nbsp;&nbsp;&nbsp; EL NEXO DIGITAL RADIO &nbsp;&nbsp;&nbsp;✦&nbsp;&nbsp;&nbsp; 🟢 HAY {listenerCount} NEXÓLOGOS EN LÍNEA, BIENVENIDOS &nbsp;&nbsp;&nbsp;✦&nbsp;&nbsp;&nbsp; {currentDate} &nbsp;&nbsp;&nbsp;✦&nbsp;&nbsp;&nbsp; SONANDO: {currentArtist} — {currentTitle} &nbsp;&nbsp;&nbsp;✦&nbsp;&nbsp;&nbsp;
              </span>
            </div>
          </div>
        </div>

        {/* 3. Botones de Play y Avance - Debajo de la marquesina con diseño táctil y paleta de color diferenciada */}
        <div className="px-3 py-2.5 sm:px-6 sm:py-3.5 bg-stone-900/90 border-b border-white/5 flex items-center justify-between flex-wrap gap-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
            <span className="text-[11px] font-mono font-bold tracking-wider uppercase text-stone-200">
              Radio En Vivo
            </span>
            <span className="hidden sm:inline text-stone-600 font-mono">•</span>
            <span className="hidden sm:inline text-[10px] font-mono text-stone-400 uppercase tracking-widest">
              Emisión 24/7
            </span>
          </div>

          {/* Grupo de control Play y Avance */}
          <div className="flex items-center gap-3">
            {/* Botón PLAY / PAUSA: Destacado, táctil y con color de estado */}
            <button 
              onClick={togglePlayPause}
              className={`px-5 py-2.5 sm:px-6 sm:py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-all shadow-lg hover:scale-105 active:scale-95 ${
                isPlaying
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-stone-950 border border-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.4)]'
                  : 'bg-amber-400 hover:bg-amber-300 text-stone-950 border border-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.4)]'
              }`}
              title={isPlaying ? "Pausar emisión" : "Escuchar emisión"}
            >
              {isPlaying ? (
                <>
                  <Pause size={16} fill="currentColor" />
                  <span>Pausar</span>
                </>
              ) : (
                <>
                  <Play size={16} fill="currentColor" className="ml-0.5" />
                  <span>Escuchar</span>
                </>
              )}
            </button>

            {/* Botón AVANCE / SIGUIENTE TEMA: Con color contrastante para no confundir */}
            <button 
              onClick={handleChangeVibe}
              className="px-4 py-2.5 sm:px-5 sm:py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 bg-stone-800 hover:bg-stone-700 text-amber-300 hover:text-white border border-amber-500/40 transition-all hover:scale-105 active:scale-95 shadow-md"
              title="Avanzar al siguiente tema"
            >
              <SkipForward size={16} />
              <span>Avance</span>
            </button>
          </div>

          <div className="text-[10px] font-mono text-stone-400 hidden sm:block">
            <span className="text-amber-400/90 font-medium">Sintonía Continua</span>
          </div>
        </div>

        {/* 4. Botones de Navegación de Contenidos - Colores temáticos diferenciados por formato */}
        <div className="p-2 sm:p-2.5 bg-stone-950/95 flex items-center justify-center gap-1.5 sm:gap-2.5 flex-wrap">
          <button
            onClick={() => onNavigate('hub')}
            className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs font-semibold tracking-wider uppercase transition-all flex items-center gap-1.5 ${
              currentView === 'hub'
                ? 'bg-stone-200 text-stone-950 shadow-md font-bold'
                : 'bg-stone-900/80 text-stone-400 border border-white/5 hover:bg-stone-800 hover:text-stone-200'
            }`}
          >
            <Home size={13} />
            <span>Inicio</span>
          </button>

          <button
            onClick={() => onNavigate('revistas')}
            className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs font-semibold tracking-wider uppercase transition-all flex items-center gap-1.5 ${
              currentView === 'revistas'
                ? 'bg-rose-600 text-white shadow-[0_0_15px_rgba(225,29,72,0.4)] font-bold'
                : 'bg-rose-950/40 text-rose-300 border border-rose-500/30 hover:bg-rose-900/50 hover:text-rose-100'
            }`}
          >
            <BookOpen size={13} />
            <span>Revista Digital</span>
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse ml-0.5" />
          </button>

          <button
            onClick={() => onNavigate('podcasts-mp4')}
            className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs font-semibold tracking-wider uppercase transition-all flex items-center gap-1.5 ${
              currentView === 'podcasts-mp4'
                ? 'bg-purple-600 text-white shadow-[0_0_15px_rgba(147,51,234,0.4)] font-bold'
                : 'bg-purple-950/40 text-purple-300 border border-purple-500/30 hover:bg-purple-900/50 hover:text-purple-100'
            }`}
          >
            <Mic size={13} />
            <span>Podcast MP4</span>
          </button>

          <button
            onClick={() => onNavigate('podcasts-mp3')}
            className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs font-semibold tracking-wider uppercase transition-all flex items-center gap-1.5 ${
              currentView === 'podcasts-mp3'
                ? 'bg-amber-500 text-stone-950 shadow-[0_0_15px_rgba(245,158,11,0.4)] font-bold'
                : 'bg-amber-950/40 text-amber-300 border border-amber-500/30 hover:bg-amber-900/50 hover:text-amber-100'
            }`}
          >
            <span className="text-xs">🎧</span>
            <span>Podcast MP3</span>
          </button>

          <button
            onClick={() => onNavigate('eventos')}
            className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs font-semibold tracking-wider uppercase transition-all flex items-center gap-1.5 ${
              currentView === 'eventos'
                ? 'bg-emerald-500 text-stone-950 shadow-[0_0_15px_rgba(16,185,129,0.4)] font-bold'
                : 'bg-emerald-950/40 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-900/50 hover:text-emerald-100'
            }`}
          >
            <Camera size={13} />
            <span>Fotos de Eventos</span>
          </button>
        </div>

        <audio ref={audioRef} onEnded={playNextMusicTrack} />
      </div>
    </header>
  );
});

export default Header;
