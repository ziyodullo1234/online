import { createContext, MouseEvent, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import type { LucideIcon } from 'lucide-react';
import { CourseRosette } from '../components/CourseRosette';
import type { Game } from '../pages/Games';

// O'yinlarning umumiy qismlari: uslub, ovoz, soat, boshlanish va natija ekranlari.

export const EASE = 'cubic-bezier(.16, 1, .3, 1)';

const starPoints = (r: number, c: number) =>
  Array.from({ length: 16 }, (_, i) => {
    const radius = i % 2 ? r * 0.7654 : r;
    return [c + radius * Math.cos((i * Math.PI) / 8), c + radius * Math.sin((i * Math.PI) / 8)].map((n) => n.toFixed(2));
  });
export const STAR = `polygon(${starPoints(50, 50).map(([x, y]) => `${x}% ${y}%`).join(',')})`;
export const tiles = (fill: string, hole: string) => {
  const star = (r: number, color: string) => `<polygon points='${starPoints(r, 48).map((p) => p.join(',')).join(' ')}' fill='${color}'/>`;
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96'>${star(46, fill)}${star(18, hole)}</svg>`)}")`;
};

export const gameStyles = `
.g-big-star { clip-path: ${STAR}; background: #F4B942; }
.g-button { height: 56px; padding: 0 32px; border-radius: 999px; background: var(--deep); color: var(--on-deep); font-size: 18px; font-weight: 700; transition: background-color .3s ease, transform .3s ${EASE}, opacity .3s ease; }
.g-button:hover:not(:disabled) { transform: scale(1.04); }
.g-button:active:not(:disabled) { transform: scale(.96); }
.g-button:disabled { opacity: .45; }
.g-link { min-height: 44px; font-weight: 600; color: #101B3F; text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 4px; }
.g-pad { touch-action: manipulation; user-select: none; -webkit-user-select: none; transition: background-color .15s ease, transform .25s ${EASE}; }
.g-pad:active { transform: scale(.985); }
.g-card { perspective: 700px; }
.g-card-inner { position: relative; display: block; width: 100%; height: 100%; transform-style: preserve-3d; transition: transform .6s ${EASE}; }
.g-card.is-open .g-card-inner { transform: rotateY(180deg); }
.g-face { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; border-radius: 14px; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
.g-face.is-front { transform: rotateY(180deg); }
.g-timebar { transform-origin: left; animation: g-drain linear forwards; }
.g-caret { box-shadow: -3px 0 0 var(--deep); }
.g-board { background: color-mix(in srgb, var(--room) 9%, #fff); }
.g-star { clip-path: ${STAR}; }
.g-key { display: flex; align-items: center; justify-content: center; flex: 1 1 0; max-width: 58px; height: clamp(38px, 5.6svh, 54px); border-radius: 12px; background: #fff; color: #56617F; font-size: 18px; font-weight: 700; transition: background-color .15s ease, color .15s ease, transform .25s ${EASE}; }
.g-key.is-next { background: var(--deep); color: var(--on-deep); transform: translateY(-4px); }
.g-num { height: clamp(50px, 7.6svh, 70px); border-radius: 18px; background: #fff; color: #101B3F; font-size: 26px; font-weight: 800; }
@media (hover: hover) { .g-num:hover:not(:disabled) { background: color-mix(in srgb, var(--room) 30%, #fff); } }
.g-num.is-go { background: var(--deep); color: var(--on-deep); }
.g-num:disabled { opacity: .45; }
.g-slot { display: flex; align-items: center; justify-content: center; flex: 1 1 0; min-width: 0; max-width: 66px; aspect-ratio: .84; border-radius: 22%; border: 2px solid color-mix(in srgb, var(--room) 45%, #fff); font-weight: 800; font-size: clamp(16px, 5cqw, 34px); color: #101B3F; }
.g-slot.is-full { border-color: transparent; background: #fff; }
.g-slot.is-right { background: #17A3A0; color: #0A1236; border-color: transparent; }
.g-slot.is-wrong { background: #FBDAD7; color: #8C1D18; border-color: transparent; }
.g-sound { display: inline-flex; align-items: center; justify-content: center; width: 48px; height: 48px; border-radius: 50%; }

@media (prefers-reduced-motion: no-preference) {
  .g-rise { animation: g-rise .8s ${EASE} backwards; }
  .g-pop { animation: g-pop .5s ${EASE}; }
  .g-shake { animation: g-shake .4s ease; }
  .g-spin-in { animation: g-spin-in 1.1s ${EASE} backwards; }
  .g-turn { animation: g-turn 60s linear infinite; }
  .g-turn.is-quick { animation-duration: 9s; }
  .g-letter { animation: g-letter .35s ${EASE}; }
  .g-burst { animation: g-burst 1.2s ${EASE} backwards; }
  .g-right { animation: g-right .5s ${EASE}; }
}
@media (prefers-reduced-motion: reduce) {
  .g-card-inner, .g-pad, .g-button, .g-key { transition: none; }
}
@keyframes g-turn { to { transform: rotate(360deg); } }
@keyframes g-letter { from { transform: translateY(40%) scale(.6); opacity: 0; } }
@keyframes g-burst { from { transform: scale(.3) rotate(-90deg); opacity: 0; } }
@keyframes g-right { 45% { transform: scale(1.1); } }
@keyframes g-drain { to { transform: scaleX(0); } }
@keyframes g-rise { from { opacity: 0; transform: translateY(26px); } }
@keyframes g-pop { from { transform: scale(.8); opacity: .3; } }
@keyframes g-shake { 20%, 60% { transform: translateX(-9px); } 40%, 80% { transform: translateX(9px); } }
@keyframes g-spin-in { from { transform: scale(0) rotate(-200deg); } }
`;

// ---------- Umumiy yordamchilar ----------

/** Yangi rekord bo'lsa true qaytaradi */
export type Save = (score: number) => boolean;
export interface PlayProps { save: Save }

/** Ochiq o'yin: natija sahifasi rekord bilan solishtiradi */
export const Current = createContext<{ game: Game | null; best: number }>({ game: null, best: 0 });

// ---------- Ovoz ----------

const SOUND_KEY = 'oyin-ovozi';
const readSound = () => { try { return localStorage.getItem(SOUND_KEY) !== 'yoq'; } catch { return true; } };
let soundOn = readSound();
export const isSoundOn = () => soundOn;
export const setSoundOn = (on: boolean) => {
  soundOn = on;
  try { localStorage.setItem(SOUND_KEY, on ? 'bor' : 'yoq'); } catch { /* shu safar amal qiladi */ }
};
let audio: AudioContext | null = null;

/** Fayl yuklanmaydi: qisqa notalar brauzerning o'zida hosil bo'ladi */
export function play(notes: number[], length = 0.14, gap = 0.08) {
  if (!soundOn) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
    const context = audio;
    notes.forEach((frequency, i) => {
      const at = context.currentTime + i * gap;
      const tone = context.createOscillator();
      const volume = context.createGain();
      tone.type = 'triangle';
      tone.frequency.value = frequency;
      volume.gain.setValueAtTime(0.0001, at);
      volume.gain.exponentialRampToValueAtTime(0.16, at + 0.012);
      volume.gain.exponentialRampToValueAtTime(0.0001, at + length);
      tone.connect(volume).connect(context.destination);
      tone.start(at);
      tone.stop(at + length + 0.03);
    });
  } catch { /* ovozsiz ham o'ynaladi */ }
}
export const sound = {
  tap: () => play([420], 0.07),
  right: () => play([660, 880]),
  wrong: () => play([220, 165], 0.2, 0.1),
  end: () => play([523, 392], 0.22, 0.12),
  record: () => play([523, 659, 784, 1047], 0.26, 0.1),
};

export const random = (max: number) => Math.floor(Math.random() * max);
export const shuffle = <T,>(list: readonly T[]) => {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};
/** Oldingisidan boshqa tasodifiy element */
export const pickOther = <T,>(list: readonly T[], previous?: T) => {
  const rest = list.filter((item) => item !== previous);
  return rest[random(rest.length)];
};
export const normalize = (value: string) => value.replace(/[ʻʼ‘’`´]/g, "'");

/** Klaviatura butun sahifada ishlaydi, lekin tugma ustidagi Enter va bo'sh joyga tegmaydi */
export function useKeys(onKey: (key: string) => boolean | void) {
  const handler = useRef(onKey);
  handler.current = onKey;
  useEffect(() => {
    const listen = (e: globalThis.KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const target = e.target as HTMLElement;
      if (target.closest('input, textarea')) return;
      if ((e.key === 'Enter' || e.key === ' ') && target.closest('button, a')) return;
      if (handler.current(e.key)) e.preventDefault();
    };
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, []);
}
/** Sichqoncha bilan bosilgan tugma fokusni olmaydi: keyingi Enter shu tugmani qayta bosib yubormaydi */
export const keepFocus = (e: MouseEvent) => e.preventDefault();
/** Ekranda klaviatura ochib yubormaslik uchun: faqat sichqonchali qurilmada fokus beriladi */
export const hasMouse = () => window.matchMedia('(pointer: fine)').matches;

/** O'yin almashtirilganda o'zi tozalanadigan setTimeout */
export function useTimers() {
  const ids = useRef<number[]>([]);
  const clear = useCallback(() => {
    ids.current.forEach((id) => window.clearTimeout(id));
    ids.current = [];
  }, []);
  const after = useCallback((ms: number, run: () => void) => { ids.current.push(window.setTimeout(run, ms)); }, []);
  useEffect(() => clear, [clear]);
  return { after, clear };
}

export function useCountdown(seconds: number, running: boolean, onEnd: () => void, round: number | string = 0) {
  const [left, setLeft] = useState(seconds);
  const end = useRef(onEnd);
  end.current = onEnd;
  useEffect(() => {
    if (!running) return;
    setLeft(seconds);
    const until = performance.now() + seconds * 1000;
    const id = window.setInterval(() => {
      const next = Math.max(0, Math.ceil((until - performance.now()) / 1000));
      setLeft(next);
      if (next === 0) {
        window.clearInterval(id);
        end.current();
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [seconds, running, round]);
  return left;
}

export function Hud({ children, time }: { children?: ReactNode; time?: { left: number; total: number; running: boolean; round?: number | string } }) {
  const hurry = !!time && time.left <= 5;
  return (
    <>
      {time?.running && (
        <span key={time.round} aria-hidden="true" className={`g-timebar absolute inset-x-0 top-0 h-2 ${hurry ? 'bg-[#D6453D]' : 'bg-[#17A3A0]'}`} style={{ animationDuration: `${time.total}s` }} />
      )}
      <div className="flex min-h-8 w-full items-center justify-between gap-4 text-lg font-semibold text-[#56617F]">
        <div>{children}</div>
        {time && (
          <div className={hurry && time.running ? 'text-[#B3261E]' : ''}>
            <span className="text-2xl font-extrabold tabular-nums">{time.left}</span> soniya
          </div>
        )}
      </div>
    </>
  );
}

export const Body = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`flex w-full flex-1 flex-col items-center justify-center py-5 text-center ${className}`}>{children}</div>
);

/** O'yin nomidan chiqqan naqsh */
export function Pattern({ className = '', depth = 8 }: { className?: string; depth?: number }) {
  const { game } = useContext(Current);
  return <CourseRosette name={game?.name ?? ''} className={className} depth={depth} />;
}

export function Intro({ icon: Icon, onStart, children }: { icon: LucideIcon; onStart: () => void; children: ReactNode }) {
  return (
    <Body>
      <span aria-hidden="true" className="relative flex aspect-square w-[min(74vw,40svh)] max-w-[400px] items-center justify-center text-[color:var(--on-deep)]">
        <span className="g-burst absolute inset-0 text-[color:var(--deep)]"><Pattern className="g-turn h-full w-full" /></span>
        <span className="g-big-star g-spin-in absolute inset-[26%]" style={{ background: 'var(--deep)' }} />
        <Icon className="relative h-[19%] w-[19%]" strokeWidth={1.6} />
      </span>
      <p className="mb-7 mt-5 max-w-md text-balance text-xl leading-relaxed text-[#56617F]">{children}</p>
      <button type="button" onClick={onStart} className="g-button">O'yinni boshlash</button>
    </Body>
  );
}

export function Result({ value, unit, record, children, onAgain }: { value: number; unit: string; record: boolean; children?: ReactNode; onAgain: () => void }) {
  const [shown, setShown] = useState(0);
  // Tez bosayotgan odam natijani ko'rmay qayta boshlab yubormasin
  const [ready, setReady] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const { game, best } = useContext(Current);
  const gap = Math.abs(best - value);

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
    if (record) sound.record();
    else sound.end();
    if (record) confetti({ particleCount: 110, spread: 75, origin: { y: 0.55 }, colors: ['#F4B942', '#17A3A0', '#3158CC', '#D6453D'], disableForReducedMotion: true });
    const timer = window.setTimeout(() => setReady(true), 800);
    let frame = 0;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setShown(value);
    else {
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - start) / 900));
        setShown(Math.round(value * (1 - (1 - t) ** 3)));
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }
    return () => { window.clearTimeout(timer); cancelAnimationFrame(frame); };
  }, [value, record]);

  return (
    <Body>
      <div className="relative flex aspect-square w-[min(82vw,44svh)] max-w-[440px] items-center justify-center text-[#101B3F]">
        <span aria-hidden="true" className="g-burst absolute inset-0 text-[color:var(--deep)]"><Pattern className="g-turn h-full w-full" /></span>
        <span aria-hidden="true" className="g-big-star g-spin-in absolute inset-[21%]" />
        <span className="relative" aria-hidden="true">
          <span className="block text-[clamp(2.75rem,8svh,4.5rem)] font-extrabold leading-none tracking-tight tabular-nums">{shown}</span>
          <span className="mt-1 block font-semibold">{unit}</span>
        </span>
        <span className="sr-only">{value} {unit}</span>
      </div>
      <h3 ref={titleRef} tabIndex={-1} className="mt-3 text-4xl font-extrabold tracking-tight outline-none lg:text-5xl">{record ? 'Yangi rekord!' : "O'yin tugadi"}</h3>
      {children && <p className="mt-2 max-w-md text-lg text-[#56617F]">{children}</p>}
      {!record && best > 0 && game && <p className="mt-1 text-lg font-semibold">{gap === 0 ? 'Rekordingizni takrorladingiz.' : `Rekordingizgacha ${gap} ${game.unit} qoldi.`}</p>}
      <button type="button" disabled={!ready} onClick={onAgain} className="g-button mt-6">Yana o'ynash</button>
    </Body>
  );
}

/** Javoblar yo'li: har bir savol bitta yulduzcha */
export function Trail({ total, results, label }: { total: number; results: boolean[]; label?: string }) {
  return (
    <div className="flex flex-wrap gap-1 sm:gap-1.5" role="img" aria-label={label ?? `${total} ta savoldan ${results.length} tasi o'tdi, ${results.filter(Boolean).length} ta to'g'ri`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={`${i}-${i < results.length}`} className={`h-4 w-4 sm:h-5 sm:w-5 ${i < results.length ? 'g-pop' : ''}`} style={{ clipPath: STAR, background: i >= results.length ? '#CBD6EA' : results[i] ? '#17A3A0' : '#D6453D' }} />
      ))}
    </div>
  );
}
