import { CSSProperties, KeyboardEvent, PointerEvent, ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Maximize, Minimize, Pause, PictureInPicture2, Play, RotateCcw, RotateCw, Volume2, VolumeX } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { videoUrl } from '../lib/video';
import { CourseRosette } from './CourseRosette';

const EASE = 'cubic-bezier(.16, 1, .3, 1)';
const STAR = 'polygon(50% 0, 64.6% 14.6%, 85.4% 14.6%, 85.4% 35.4%, 100% 50%, 85.4% 64.6%, 85.4% 85.4%, 64.6% 85.4%, 50% 100%, 35.4% 85.4%, 14.6% 85.4%, 14.6% 64.6%, 0 50%, 14.6% 35.4%, 14.6% 14.6%, 35.4% 14.6%)';
// --room va --ink kurs sahifasidan keladi
const styles = `
.v-box { background: var(--ink); color: var(--room); container-type: inline-size; user-select: none; -webkit-user-select: none; }
.v-box:fullscreen { border-radius: 0; width: 100vw; height: 100vh; }
.v-box.is-idle { cursor: none; }
.v-star { clip-path: ${STAR}; }
.v-play { transition: transform .6s ${EASE}; }
.v-play .v-star { transition: transform .9s ${EASE}; }
.v-play:hover .v-star { transform: rotate(45deg); }
.v-play:hover { transform: scale(1.06); }
.v-cover { transition: opacity .5s ease, visibility 0s; }
.v-cover.is-off { opacity: 0; visibility: hidden; pointer-events: none; transition: opacity .5s ease, visibility 0s .5s; }
.v-bar { background: var(--ink); transition: transform .5s ${EASE}, opacity .3s ease; }
.is-idle .v-bar { transform: translateY(24px); opacity: 0; }
.v-button { display: flex; height: 44px; min-width: 44px; align-items: center; justify-content: center; border-radius: 999px; transition: background-color .25s ease, color .25s ease; }
@media (hover: hover) { .v-button:hover { background: var(--room); color: var(--ink); } }
.v-range { appearance: none; -webkit-appearance: none; display: block; width: 100%; height: 24px; margin: 0; background: none; cursor: pointer; touch-action: none; }
.v-range::-webkit-slider-runnable-track { height: 6px; border-radius: 9px; background: linear-gradient(90deg, var(--room) var(--at), color-mix(in srgb, var(--room) 50%, var(--ink)) 0 var(--loaded, 0%), color-mix(in srgb, var(--room) 24%, var(--ink)) 0); }
.v-range::-moz-range-track { height: 6px; border-radius: 9px; background: linear-gradient(90deg, var(--room) var(--at), color-mix(in srgb, var(--room) 50%, var(--ink)) 0 var(--loaded, 0%), color-mix(in srgb, var(--room) 24%, var(--ink)) 0); }
.v-range::-webkit-slider-thumb { -webkit-appearance: none; width: 22px; height: 22px; margin-top: -8px; background: var(--room); clip-path: ${STAR}; transition: transform .3s ${EASE}; }
.v-range::-moz-range-thumb { width: 22px; height: 22px; border: 0; border-radius: 0; background: var(--room); clip-path: ${STAR}; }
.v-range:hover::-webkit-slider-thumb, .v-range:active::-webkit-slider-thumb { transform: rotate(45deg) scale(1.15); }
.premium .v-box :is(button, input):focus-visible { outline: 3px solid var(--room); outline-offset: 2px; }
.premium .v-box:focus-visible { outline: 3px solid var(--ink); outline-offset: 4px; }
.v-wide { display: none; }
@container (min-width: 560px) { .v-wide { display: flex; } }
@container (max-width: 559px) { .v-bar { padding: 0 8px; } .v-bar .v-button { height: 40px; min-width: 40px; } .v-bar .v-range { height: 20px; margin-bottom: -4px; } }
@media (prefers-reduced-motion: no-preference) {
  .v-wait { animation: v-turn 1.4s linear infinite; }
  .v-skip { animation: v-skip .6s ease-out both; }
  .v-box .course-rosette-layer > g { transform-origin: 200px 200px; animation: v-turn 90s linear infinite; }
  .v-box .course-rosette-layer:nth-child(even) > g { animation-direction: reverse; animation-duration: 64s; }
}
@media (prefers-reduced-motion: reduce) { .v-box * { transition: none !important; } }
@keyframes v-turn { to { transform: rotate(360deg); } }
@keyframes v-skip { 0% { opacity: 0; transform: scale(.7); } 30% { opacity: 1; transform: none; } 100% { opacity: 0; } }
`;

const clock = (seconds: number) => {
  const s = Math.max(0, Math.floor(seconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor(s / 60) % 60;
  return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(s % 60).padStart(2, '0')}`;
};
const SPEEDS = [1, 1.25, 1.5, 2, 0.75];
const STEP = 10;

/** Brauzerda saqlanadigan kichik sozlama. Saqlash yopiq bo'lsa ham pleyer ishlaydi. */
const memory = {
  get: (key: string) => { try { return Number(localStorage.getItem(key)) || 0; } catch { return 0; } },
  set: (key: string, value: number | null) => { try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, String(value)); } catch { /* saqlanmadi */ } },
};

interface CoverProps { course: string; number: number; title: string; time?: string; waiting?: boolean; onPlay: () => void; className?: string }

/** Video boshlangunicha turadigan muqova */
function Cover({ course, number, title, time, waiting = false, onPlay, className = '' }: CoverProps) {
  return (
    <button type="button" onClick={onPlay} disabled={waiting} aria-label={waiting ? 'Video yuklanmoqda' : `${number}-dars, ${title}: ${time ?? "ko'rish"}`} className={`v-cover absolute inset-0 z-20 block h-full w-full overflow-hidden text-left ${className}`} style={{ background: 'var(--ink)' }}>
      <CourseRosette name={course} className="absolute -right-[12%] top-1/2 w-[72%] -translate-y-1/2" />
      <span className="absolute left-[72%] top-1/2 -translate-x-[40%] -translate-y-1/2">
        <span className="v-play relative flex h-[clamp(84px,24cqw,210px)] w-[clamp(84px,24cqw,210px)] items-center justify-center">
          <span className={`v-star absolute inset-0 ${waiting ? 'v-wait' : ''}`} style={{ background: 'var(--room)' }} />
          {!waiting && <Play aria-hidden="true" className="relative ml-[6%] h-[34%] w-[34%]" style={{ color: 'var(--ink)' }} fill="currentColor" strokeWidth={0} />}
        </span>
      </span>
      <span className="absolute inset-y-0 left-0 flex w-[56%] flex-col justify-between p-[5cqw]">
        <span className="text-[clamp(15px,2.6cqw,22px)] font-bold">{number}-dars</span>
        <span>
          <span className="line-clamp-3 text-[clamp(20px,5.4cqw,52px)] font-extrabold leading-[1.05] tracking-[-0.03em] [overflow-wrap:anywhere]">{title}</span>
          <span className="mt-[1.6cqw] block text-[clamp(14px,2.4cqw,20px)] font-semibold tabular-nums">{waiting ? 'Yuklanmoqda' : time ?? "Ko'rish"}</span>
        </span>
      </span>
    </button>
  );
}

interface LessonInfo { course: string; number: number; title: string }

/** YouTube darsi: muqova bosilganda YouTube'ning o'z pleyeri ochiladi */
export function YoutubePlayer({ id, ...info }: LessonInfo & { id: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="v-box absolute inset-0 overflow-hidden">
      <style>{styles}</style>
      {open
        ? <iframe
            title={info.title} className="absolute inset-0 h-full w-full" src={`https://www.youtube-nocookie.com/embed/${id}?rel=0&autoplay=1&playsinline=1`}
            allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"
          />
        : <Cover {...info} onPlay={() => setOpen(true)} />}
    </div>
  );
}

/** Kompyuterdan yuklangan dars. Havola vaqtincha: muddati tugasa, to'xtagan joyidan yangisi bilan davom etadi. */
export function FilePlayer({ path, next, finish, ...info }: LessonInfo & { path: string; next?: { title: string; open: () => void }; finish?: ReactNode }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const { user } = useAuth();
  const place = `dars-joyi:${user?.id ?? 'mehmon'}:${path}`;
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [ended, setEnded] = useState(false);
  const [time, setTime] = useState(() => memory.get(place));
  const [length, setLength] = useState(0);
  const [loaded, setLoaded] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(() => (SPEEDS.includes(memory.get('dars-tezligi')) ? memory.get('dars-tezligi') : 1));
  const [full, setFull] = useState(false);
  const [idle, setIdle] = useState(false);
  const [skip, setSkip] = useState<{ way: number; id: number } | null>(null);
  const spot = useRef(time); // havola yangilanganda ham shu joydan davom etadi
  const saved = useRef(0);
  const retried = useRef(0);
  const wanted = useRef(false); // odam "ko'rish"ni bosgan
  const rest = useRef(0);
  const tap = useRef({ at: 0, timer: 0 });

  const load = useCallback(async () => {
    const link = await videoUrl(path);
    if (link) setUrl(link);
    else setFailed(true);
  }, [path]);
  useEffect(() => { void load(); }, [load]);

  /** Tugmalar ko'rinadi, video yurib turgan bo'lsa biroz o'tib yashirinadi */
  const wake = useCallback(() => {
    setIdle(false);
    window.clearTimeout(rest.current);
    rest.current = window.setTimeout(() => {
      const video = videoRef.current;
      const bar = boxRef.current?.querySelector('.v-bar');
      if (video && !video.paused && !bar?.matches(':has(:focus-visible)')) setIdle(true);
    }, 2600);
  }, []);

  useEffect(() => {
    const onFull = () => setFull(document.fullscreenElement === boxRef.current);
    document.addEventListener('fullscreenchange', onFull);
    const taps = tap.current;
    return () => {
      document.removeEventListener('fullscreenchange', onFull);
      window.clearTimeout(rest.current);
      window.clearTimeout(taps.timer);
    };
  }, []);

  // Telefon ekranida va quloqchinda dars nomi chiqadi
  const { course, number, title } = info;
  useEffect(() => {
    if (!started || !('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: `${number}-dars. ${title}`, artist: course, album: "Erkinov O'quv markazi" });
    return () => { navigator.mediaSession.metadata = null; };
  }, [started, course, number, title]);

  const play = () => {
    const video = videoRef.current;
    if (!video) return;
    wanted.current = true;
    setStarted(true);
    setEnded(false);
    wake();
    boxRef.current?.focus({ preventScroll: true });
    video.play().catch(() => undefined);
  };
  const toggle = () => {
    const video = videoRef.current!;
    if (video.paused) play();
    else {
      wanted.current = false;
      video.pause();
    }
  };
  const seek = (to: number) => {
    const video = videoRef.current!;
    const at = Math.min(Math.max(0, to), video.duration || 0);
    video.currentTime = at;
    spot.current = at;
    setTime(at);
    setEnded(false);
    wake();
  };
  const jump = (way: number) => {
    seek(videoRef.current!.currentTime + way * STEP);
    setSkip({ way, id: Date.now() });
  };
  const changeVolume = (value: number) => {
    const video = videoRef.current!;
    video.volume = value;
    video.muted = value === 0;
  };
  const toggleMute = () => {
    const video = videoRef.current!;
    if (video.muted && !video.volume) video.volume = 1;
    video.muted = !video.muted;
  };
  const nextSpeed = () => {
    const value = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
    videoRef.current!.playbackRate = value;
    setSpeed(value);
    memory.set('dars-tezligi', value);
  };
  const toggleFull = () => {
    const box = boxRef.current!;
    if (document.fullscreenElement) void document.exitFullscreen();
    // iPhone faqat videoning o'zini butun ekranga ochadi
    else if (box.requestFullscreen) void box.requestFullscreen().catch(() => undefined);
    else (videoRef.current as HTMLVideoElement & { webkitEnterFullscreen?: () => void }).webkitEnterFullscreen?.();
  };
  const toggleMini = () => {
    if (document.pictureInPictureElement) void document.exitPictureInPicture();
    else void videoRef.current!.requestPictureInPicture().catch(() => undefined);
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!started || ended || e.ctrlKey || e.metaKey || e.altKey) return;
    const target = e.target as HTMLElement;
    const onControl = target.closest('button, input');
    const key = e.key.toLowerCase();
    if (key === ' ' && onControl) return;
    if (key.startsWith('arrow') && target.matches('input')) return;
    const actions: Record<string, () => void> = {
      ' ': toggle, k: toggle, arrowleft: () => jump(-1), arrowright: () => jump(1), j: () => jump(-1), l: () => jump(1), f: toggleFull, m: toggleMute,
      arrowup: () => changeVolume(Math.min(1, videoRef.current!.volume + 0.1)), arrowdown: () => changeVolume(Math.max(0, videoRef.current!.volume - 0.1)),
    };
    if (!actions[key]) return;
    e.preventDefault();
    wake();
    actions[key]();
  };

  // Sichqoncha: bosish to'xtatadi, ikki marta bosish ekranni to'ldiradi. Barmoq: bosish tugmalarni chiqaradi, chetini ikki marta bosish 10 soniyaga suradi.
  const onSurface = (e: PointerEvent<HTMLVideoElement>) => {
    const double = Date.now() - tap.current.at < 300;
    tap.current.at = double ? 0 : Date.now();
    if (e.pointerType === 'mouse') {
      if (e.button !== 0) return;
      toggle();
      if (double) toggleFull();
      return;
    }
    window.clearTimeout(tap.current.timer);
    if (double) {
      const box = e.currentTarget.getBoundingClientRect();
      jump(e.clientX < box.left + box.width / 2 ? -1 : 1);
    } else {
      tap.current.timer = window.setTimeout(() => {
        if (idle || !playing) wake();
        else setIdle(true);
      }, 300);
    }
  };

  const onError = () => {
    // Bir daqiqa ichida ikkinchi marta xato bersa, demak muammo havolada emas
    if (Date.now() - retried.current < 60_000) return setFailed(true);
    retried.current = Date.now();
    void load();
  };

  const onTime = (video: HTMLVideoElement) => {
    if (!video.currentTime) return;
    spot.current = video.currentTime;
    setTime(video.currentTime);
    if (Math.abs(video.currentTime - saved.current) < 4) return;
    saved.current = video.currentTime;
    // Oxiriga yetgan dars keyingi safar boshidan boshlanadi
    memory.set(place, video.duration - video.currentTime < 15 ? null : Math.floor(video.currentTime));
  };

  if (failed) {
    return (
      <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-5 text-center text-lg font-bold sm:text-2xl">
        Video ochilmadi. Internetni tekshiring.
        <button type="button" onClick={() => { retried.current = 0; setFailed(false); setUrl(null); void load(); }} className="l-go is-flip h-12 rounded-full px-6 text-lg">Qayta urinish</button>
      </div>
    );
  }

  const quiet = muted || volume === 0;
  const canMini = typeof document !== 'undefined' && document.pictureInPictureEnabled;
  return (
    <div
      ref={boxRef} role="region" aria-label={`Video: ${title}`} tabIndex={started ? 0 : -1} onKeyDown={onKey}
      onPointerMove={(e) => { if (e.pointerType === 'mouse') wake(); }} onPointerLeave={(e) => { if (e.pointerType === 'mouse' && playing) setIdle(true); }}
      className={`v-box absolute inset-0 overflow-hidden rounded-[inherit] ${idle && playing ? 'is-idle' : ''}`}
    >
      <style>{styles}</style>
      {url && (
        <video
          ref={videoRef} src={url} playsInline preload="metadata" onContextMenu={(e) => e.preventDefault()} onPointerUp={onSurface}
          onLoadedMetadata={(e) => {
            const video = e.currentTarget;
            setLength(video.duration);
            video.playbackRate = speed;
            if (spot.current && spot.current < video.duration - 2) video.currentTime = spot.current;
            if (wanted.current) video.play().catch(() => undefined);
          }}
          onDurationChange={(e) => setLength(e.currentTarget.duration)}
          onTimeUpdate={(e) => onTime(e.currentTarget)}
          onProgress={(e) => { const b = e.currentTarget.buffered; if (b.length) setLoaded(b.end(b.length - 1)); }}
          onPlay={() => { setPlaying(true); setEnded(false); wake(); }}
          onPause={() => { setPlaying(false); setIdle(false); if (spot.current > 5 && length - spot.current > 15) memory.set(place, Math.floor(spot.current)); }}
          onWaiting={() => setWaiting(true)} onPlaying={() => setWaiting(false)} onCanPlay={() => setWaiting(false)}
          onVolumeChange={(e) => { setVolume(e.currentTarget.volume); setMuted(e.currentTarget.muted); }}
          onEnded={() => { wanted.current = false; spot.current = 0; memory.set(place, null); setEnded(true); setIdle(false); }}
          onError={onError} className="absolute inset-0 h-full w-full bg-black object-contain"
        />
      )}

      <Cover
        {...info} waiting={!url || !length} onPlay={play} className={started ? 'is-off' : ''}
        time={time > 5 ? `${clock(time)} dan davom ettirish` : length ? `${clock(length)} davom etadi` : undefined}
      />

      {started && !ended && (
        <>
          {waiting && playing && <span role="status" className="pointer-events-none absolute inset-0 flex items-center justify-center"><span aria-hidden="true" className="v-star v-wait h-16 w-16" style={{ background: 'var(--room)' }} /><span className="sr-only">Yuklanmoqda</span></span>}
          {!playing && !waiting && (
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center pb-12">
              <span className="relative flex h-[clamp(72px,15cqw,128px)] w-[clamp(72px,15cqw,128px)] items-center justify-center"><span className="v-star absolute inset-0" style={{ background: 'var(--room)' }} /><Play className="relative ml-[6%] h-[34%] w-[34%]" style={{ color: 'var(--ink)' }} fill="currentColor" strokeWidth={0} /></span>
            </span>
          )}
          {skip && (
            <span key={skip.id} aria-hidden="true" className={`v-skip pointer-events-none absolute top-1/2 -mt-10 flex h-20 w-20 items-center justify-center text-xl font-extrabold ${skip.way < 0 ? 'left-[12%]' : 'right-[12%]'}`} style={{ color: 'var(--ink)' }}>
              <span className="v-star absolute inset-0" style={{ background: 'var(--room)' }} /><span className="relative">{skip.way < 0 ? '−' : '+'}{STEP}</span>
            </span>
          )}
          <div className="v-bar absolute inset-x-2 bottom-2 z-10 rounded-2xl px-3 pb-1.5 pt-1 sm:inset-x-4 sm:bottom-4 sm:px-4 sm:pb-2 sm:pt-2">
            <input
              type="range" min={0} max={length || 1} step="any" value={time} onChange={(e) => seek(Number(e.target.value))}
              onKeyDown={(e) => { const way = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (way) { e.preventDefault(); jump(way); } }}
              aria-label="Videoning joyi" aria-valuetext={`${clock(time)}, jami ${clock(length)}`} className="v-range" style={{ '--at': `${(time / (length || 1)) * 100}%`, '--loaded': `${(loaded / (length || 1)) * 100}%` } as CSSProperties}
            />
            <div className="flex items-center gap-0.5 sm:gap-1">
              <button type="button" onClick={toggle} aria-label={playing ? "To'xtatish" : 'Davom ettirish'} className="v-button">{playing ? <Pause className="h-6 w-6" fill="currentColor" strokeWidth={0} /> : <Play className="h-6 w-6" fill="currentColor" strokeWidth={0} />}</button>
              <button type="button" onClick={() => jump(-1)} aria-label="10 soniya orqaga" className="v-button"><RotateCcw className="h-5 w-5" strokeWidth={2.4} /></button>
              <button type="button" onClick={() => jump(1)} aria-label="10 soniya oldinga" className="v-button"><RotateCw className="h-5 w-5" strokeWidth={2.4} /></button>
              <div className="v-wide items-center">
                <button type="button" onClick={toggleMute} aria-label={quiet ? 'Ovozni yoqish' : "Ovozni o'chirish"} className="v-button">{quiet ? <VolumeX className="h-5 w-5" strokeWidth={2.4} /> : <Volume2 className="h-5 w-5" strokeWidth={2.4} />}</button>
                <input type="range" min={0} max={1} step={0.05} value={quiet ? 0 : volume} onChange={(e) => changeVolume(Number(e.target.value))} aria-label="Ovoz balandligi" className="v-range mx-2" style={{ width: 84, '--at': `${(quiet ? 0 : volume) * 100}%` } as CSSProperties} />
              </div>
              <p className="ml-1 whitespace-nowrap text-[15px] font-bold tabular-nums">{clock(time)}<span className="v-wide !inline font-semibold opacity-80"> / {clock(length)}</span></p>
              <span className="flex-1" />
              <button type="button" onClick={nextSpeed} aria-label={`Tezlik ${speed}`} className="v-button px-2.5 text-[15px] font-extrabold tabular-nums">{String(speed).replace('.', ',')}x</button>
              {canMini && <div className="v-wide"><button type="button" onClick={toggleMini} aria-label="Kichik oynada ko'rish" className="v-button"><PictureInPicture2 className="h-5 w-5" strokeWidth={2.4} /></button></div>}
              <button type="button" onClick={toggleFull} aria-label={full ? 'Butun ekrandan chiqish' : 'Butun ekran'} className="v-button">{full ? <Minimize className="h-5 w-5" strokeWidth={2.6} /> : <Maximize className="h-5 w-5" strokeWidth={2.6} />}</button>
            </div>
          </div>
        </>
      )}

      {ended && (
        <div className="absolute inset-0 z-20 flex flex-col justify-center overflow-hidden p-[5cqw]" style={{ background: 'var(--ink)' }}>
          <CourseRosette name={course} className="absolute -right-[12%] top-1/2 w-[72%] -translate-y-1/2" />
          <p role="status" className="relative text-[clamp(20px,5cqw,48px)] font-extrabold leading-[1.05] tracking-[-0.03em]">{next ? 'Keyingi dars' : 'Bu oxirgi dars edi'}</p>
          {next && <p className="relative mt-[1cqw] line-clamp-2 max-w-[80%] text-[clamp(15px,2.8cqw,24px)] font-semibold [overflow-wrap:anywhere]">{next.title}</p>}
          <div className="relative mt-[3cqw] flex flex-wrap gap-2">
            {finish ?? (next && <button type="button" onClick={next.open} className="l-go is-flip flex h-12 items-center gap-2 rounded-full px-6 text-base font-bold sm:h-14 sm:text-lg">O'tish <ArrowRight aria-hidden="true" className="h-5 w-5" strokeWidth={2.6} /></button>)}
            <button type="button" onClick={() => { seek(0); play(); }} className="v-button h-12 gap-2 px-5 text-base font-bold sm:h-14 sm:text-lg"><RotateCcw aria-hidden="true" className="h-5 w-5" strokeWidth={2.6} /> Qayta ko'rish</button>
          </div>
        </div>
      )}
    </div>
  );
}
