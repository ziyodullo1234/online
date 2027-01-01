import { createContext, CSSProperties, FormEvent, MouseEvent, ReactNode, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import confetti from 'canvas-confetti';
import {
  ArrowLeft, Atom, BookOpen, Brain, Calculator, Check, Code, Delete, Globe, Heart, Keyboard, LayoutGrid, Lightbulb, ListOrdered,
  LucideIcon, MousePointerClick, Music, Palette, Rocket, Shuffle, Target, Trophy, Volume2, VolumeX, X, Zap,
} from 'lucide-react';
import { CourseRosette } from '../components/CourseRosette';
import { Header } from '../components/Header';
import '../styles/premium.css';

const EASE = 'cubic-bezier(.16, 1, .3, 1)';

const starPoints = (r: number, c: number) =>
  Array.from({ length: 16 }, (_, i) => {
    const radius = i % 2 ? r * 0.7654 : r;
    return [c + radius * Math.cos((i * Math.PI) / 8), c + radius * Math.sin((i * Math.PI) / 8)].map((n) => n.toFixed(2));
  });
const STAR = `polygon(${starPoints(50, 50).map(([x, y]) => `${x}% ${y}%`).join(',')})`;
const tiles = (fill: string, hole: string) => {
  const star = (r: number, color: string) => `<polygon points='${starPoints(r, 48).map((p) => p.join(',')).join(' ')}' fill='${color}'/>`;
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96'>${star(46, fill)}${star(18, hole)}</svg>`)}")`;
};

const gameStyles = `
.g-big-star { clip-path: ${STAR}; background: #F4B942; }
.g-button { height: 56px; padding: 0 32px; border-radius: 999px; background: var(--deep); color: var(--on-deep); font-size: 18px; font-weight: 700; transition: background-color .3s ease, transform .3s ${EASE}, opacity .3s ease; }
.g-button:hover:not(:disabled) { transform: scale(1.04); }
.g-button:active:not(:disabled) { transform: scale(.96); }
.g-button:disabled { opacity: .45; }
.g-link { min-height: 44px; font-weight: 600; color: #101B3F; text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 4px; }
.g-input { height: 56px; border-radius: 14px; border: 2px solid #8C99B8; background: #fff; text-align: center; font-size: 22px; font-weight: 700; color: #101B3F; }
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
.g-cell { display: flex; align-items: center; justify-content: center; aspect-ratio: 1; clip-path: ${STAR}; background: var(--deep); color: #fff; font-size: clamp(11px, 1.5svh, 16px); font-weight: 700; font-variant-numeric: tabular-nums; transition: background-color .45s ease, color .45s ease, transform .6s ${EASE}; }
@media (hover: hover) { .g-cell.is-in:hover { background: #101B3F; transform: scale(1.3); } }
.g-cell.is-out { background: color-mix(in srgb, var(--room) 16%, #fff); color: #56617F; transform: scale(.8); }
.g-cell.is-tried { background: #F4B942; color: #101B3F; transform: none; }
.g-cell.is-found { position: relative; z-index: 1; background: #17A3A0; color: #0A1236; transform: scale(2.4) rotate(45deg); }
.g-cell.is-found > span { transform: rotate(-45deg); }
.g-slot { display: flex; align-items: center; justify-content: center; flex: 1 1 0; min-width: 0; max-width: 66px; aspect-ratio: .84; border-radius: 22%; border: 2px solid color-mix(in srgb, var(--room) 45%, #fff); font-weight: 800; font-size: clamp(16px, 5cqw, 34px); color: #101B3F; }
.g-slot.is-full { border-color: transparent; background: #fff; }
.g-slot.is-right { background: #17A3A0; color: #0A1236; border-color: transparent; }
.g-slot.is-wrong { background: #FBDAD7; color: #8C1D18; border-color: transparent; }
.g-deck { position: relative; width: 100%; max-width: 620px; height: clamp(230px, 38svh, 360px); }
.g-sheet { position: absolute; inset: 0; border-radius: 1.75rem; }
.g-sheet.is-yes { transform: translateX(-14px) rotate(-3deg); }
.g-sheet.is-no { transform: translateX(14px) rotate(3deg); }
.g-sheet.is-top { transition: transform .5s ${EASE}, background-color .3s ease, color .3s ease; }
.g-hitter { transition: transform .45s ${EASE}; }
.g-sound { display: inline-flex; align-items: center; justify-content: center; width: 48px; height: 48px; border-radius: 50%; }

@media (prefers-reduced-motion: no-preference) {
  .g-rise { animation: g-rise .8s ${EASE} backwards; }
  .g-pop { animation: g-pop .5s ${EASE}; }
  .g-shake { animation: g-shake .4s ease; }
  .g-spin-in { animation: g-spin-in 1.1s ${EASE} backwards; }
  .g-spark { animation: g-spark .7s ease-out forwards; }
  .g-turn { animation: g-turn 60s linear infinite; }
  .g-turn.is-quick { animation-duration: 9s; }
  .g-letter { animation: g-letter .35s ${EASE}; }
  .g-dealt { animation: g-dealt .6s ${EASE}; }
  .g-burst { animation: g-burst 1.2s ${EASE} backwards; }
  .g-right { animation: g-right .5s ${EASE}; }
}
@media (prefers-reduced-motion: reduce) {
  .g-card-inner, .g-pad, .g-button, .g-key, .g-cell, .g-sheet.is-top, .g-hitter { transition: none; }
  .g-spark { display: none; }
}
@keyframes g-turn { to { transform: rotate(360deg); } }
@keyframes g-letter { from { transform: translateY(40%) scale(.6); opacity: 0; } }
@keyframes g-dealt { from { transform: translateY(46px) scale(.92); opacity: 0; } }
@keyframes g-burst { from { transform: scale(.3) rotate(-90deg); opacity: 0; } }
@keyframes g-right { 45% { transform: scale(1.1); } }
@keyframes g-drain { to { transform: scaleX(0); } }
@keyframes g-rise { from { opacity: 0; transform: translateY(26px); } }
@keyframes g-pop { from { transform: scale(.8); opacity: .3; } }
@keyframes g-shake { 20%, 60% { transform: translateX(-9px); } 40%, 80% { transform: translateX(9px); } }
@keyframes g-spin-in { from { transform: scale(0) rotate(-200deg); } }
@keyframes g-spark { from { transform: translate(-50%, -50%) scale(.4); opacity: 1; } to { transform: translate(-50%, -160%) scale(1.4) rotate(90deg); opacity: 0; } }
`;

// ---------- Umumiy yordamchilar ----------

/** Yangi rekord bo'lsa true qaytaradi */
export type Save = (score: number) => boolean;
export interface PlayProps { save: Save }

/** Ochiq o'yin: natija sahifasi rekord bilan solishtiradi */
const Current = createContext<{ game: Game | null; best: number }>({ game: null, best: 0 });

// ---------- Ovoz ----------

const SOUND_KEY = 'oyin-ovozi';
const readSound = () => { try { return localStorage.getItem(SOUND_KEY) !== 'yoq'; } catch { return true; } };
let soundOn = readSound();
let audio: AudioContext | null = null;

/** Fayl yuklanmaydi: qisqa notalar brauzerning o'zida hosil bo'ladi */
function play(notes: number[], length = 0.14, gap = 0.08) {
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
const sound = {
  tap: () => play([420], 0.07),
  right: () => play([660, 880]),
  wrong: () => play([220, 165], 0.2, 0.1),
  end: () => play([523, 392], 0.22, 0.12),
  record: () => play([523, 659, 784, 1047], 0.26, 0.1),
};

const random = (max: number) => Math.floor(Math.random() * max);
const shuffle = <T,>(list: readonly T[]) => {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};
/** Oldingisidan boshqa tasodifiy element */
const pickOther = <T,>(list: readonly T[], previous?: T) => {
  const rest = list.filter((item) => item !== previous);
  return rest[random(rest.length)];
};
const normalize = (value: string) => value.replace(/[ʻʼ‘’`´]/g, "'");

/** Klaviatura butun sahifada ishlaydi, lekin tugma ustidagi Enter va bo'sh joyga tegmaydi */
function useKeys(onKey: (key: string) => boolean | void) {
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
const keepFocus = (e: MouseEvent) => e.preventDefault();
/** Ekranda klaviatura ochib yubormaslik uchun: faqat sichqonchali qurilmada fokus beriladi */
const hasMouse = () => window.matchMedia('(pointer: fine)').matches;

/** O'yin almashtirilganda o'zi tozalanadigan setTimeout */
function useTimers() {
  const ids = useRef<number[]>([]);
  const clear = useCallback(() => {
    ids.current.forEach((id) => window.clearTimeout(id));
    ids.current = [];
  }, []);
  const after = useCallback((ms: number, run: () => void) => { ids.current.push(window.setTimeout(run, ms)); }, []);
  useEffect(() => clear, [clear]);
  return { after, clear };
}

function useCountdown(seconds: number, running: boolean, onEnd: () => void, round: number | string = 0) {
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

function Hud({ children, time }: { children?: ReactNode; time?: { left: number; total: number; running: boolean; round?: number | string } }) {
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

const Body = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`flex w-full flex-1 flex-col items-center justify-center py-5 text-center ${className}`}>{children}</div>
);

/** O'yin nomidan chiqqan naqsh */
function Pattern({ className = '', depth = 8 }: { className?: string; depth?: number }) {
  const { game } = useContext(Current);
  return <CourseRosette name={game?.name ?? ''} className={className} depth={depth} />;
}

function Intro({ icon: Icon, onStart, children }: { icon: LucideIcon; onStart: () => void; children: ReactNode }) {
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

function Result({ value, unit, record, children, onAgain }: { value: number; unit: string; record: boolean; children?: ReactNode; onAgain: () => void }) {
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
function Trail({ total, results, label }: { total: number; results: boolean[]; label?: string }) {
  return (
    <div className="flex flex-wrap gap-1 sm:gap-1.5" role="img" aria-label={label ?? `${total} ta savoldan ${results.length} tasi o'tdi, ${results.filter(Boolean).length} ta to'g'ri`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={`${i}-${i < results.length}`} className={`h-4 w-4 sm:h-5 sm:w-5 ${i < results.length ? 'g-pop' : ''}`} style={{ clipPath: STAR, background: i >= results.length ? '#CBD6EA' : results[i] ? '#17A3A0' : '#D6453D' }} />
      ))}
    </div>
  );
}

// ---------- 1. Tez yozish ----------

const TYPING_TEXTS = [
  "JavaScript dasturlash tili veb-sahifalarni interaktiv qilish uchun ishlatiladi.",
  "React.js bilan zamonaviy va tezkor veb-ilovalar yaratish juda oson va qiziqarli.",
  "TypeScript JavaScriptga tiplar qo'shib, xatoliklarni kamaytiradi va kod sifatini oshiradi.",
  "O'zbekiston Respublikasi mustaqillikka erishgach, rivojlanishning yangi bosqichiga chiqdi.",
  "Dasturlashni o'rganish uchun sabr-toqat va doimiy amaliyot zarur.",
];

const KEY_ROWS = ["qwertyuiop", "asdfghjkl'", 'zxcvbnm,.-'];

/** Keyingi bosiladigan tugmani ko'rsatadi. Telefonda o'z klaviaturasi bor, shuning uchun u yerda chiqmaydi. */
function KeyboardMap({ next }: { next: string }) {
  const key = next.toLowerCase();
  const big = key !== next;
  return (
    <div aria-hidden="true" className="mt-8 hidden w-full max-w-[680px] flex-col items-center gap-2 lg:flex">
      {KEY_ROWS.map((row, i) => (
        <div key={row} className="flex w-full justify-center gap-2">
          {i === 2 && <span className={`g-key max-w-none! grow-[1.6]! ${big ? 'is-next' : ''}`}>Shift</span>}
          {[...row].map((char) => <span key={char} className={`g-key ${char === key ? 'is-next' : ''}`}>{char}</span>)}
        </div>
      ))}
      <span className={`g-key w-1/2 max-w-none! flex-none! ${next === ' ' ? 'is-next' : ''}`} />
    </div>
  );
}

function TypingTest({ save }: PlayProps) {
  const [phase, setPhase] = useState<'intro' | 'play' | 'done'>('intro');
  const [text, setText] = useState(() => pickOther(TYPING_TEXTS));
  const [typed, setTyped] = useState('');
  const [result, setResult] = useState({ wpm: 0, accuracy: 0, record: false });
  const startedAt = useRef(0);
  const countWords = (value: string) => {
    const target = text.split(' ');
    return value.trim().split(/\s+/).filter((word, i) => word === target[i]).length;
  };
  const running = phase === 'play' && typed.length > 0;

  const finish = (value: string) => {
    const minutes = Math.max(1, performance.now() - startedAt.current) / 60000;
    const words = countWords(value);
    const correct = [...value].filter((char, i) => char === text[i]).length;
    const wpm = Math.round(words / minutes);
    setResult({ wpm, accuracy: value ? Math.round((correct / value.length) * 100) : 0, record: save(wpm) });
    setPhase('done');
  };
  const left = useCountdown(30, running, () => finish(typed));

  const start = () => {
    setText((previous) => pickOther(TYPING_TEXTS, previous));
    setTyped('');
    setPhase('play');
  };
  const onType = (raw: string) => {
    const value = normalize(raw).replace(/\n/g, '').slice(0, text.length);
    if (!typed && value) startedAt.current = performance.now();
    setTyped(value);
    if (value.length === text.length) finish(value);
  };

  if (phase === 'intro') return <Intro icon={Keyboard} onStart={start}>Vaqt birinchi harfni yozganingizda boshlanadi.</Intro>;
  if (phase === 'done') return <Result value={result.wpm} unit="so'z/daqiqa" record={result.record} onAgain={start}>Aniqlik: {result.accuracy}%</Result>;

  return (
    <>
      <Hud time={{ left: running ? left : 30, total: 30, running }}>{running ? <><span className="text-2xl font-extrabold tabular-nums text-[#101B3F]">{countWords(typed)}</span> ta so'z to'g'ri</> : 'Yozishni boshlang'}</Hud>
      <Body>
        <div className="relative w-full rounded-2xl p-3 text-left focus-within:ring-2 focus-within:ring-[#8C99B8]">
          <p aria-hidden="true" className="text-[clamp(1.5rem,2.7vw,2.25rem)] font-semibold leading-[1.6]">
            {[...text].map((char, i) => (
              <span key={i} className={i === typed.length ? 'g-caret text-[#6B7591]' : i > typed.length ? 'text-[#6B7591]' : typed[i] === char ? 'text-[#0B7A77]' : 'bg-[#FBDAD7] text-[#B3261E]'}>{char}</span>
            ))}
          </p>
          <textarea
            autoFocus
            value={typed}
            onChange={(e) => onType(e.target.value)}
            onPaste={(e) => e.preventDefault()}
            onSelect={(e) => {
              const end = e.currentTarget.value.length;
              if (e.currentTarget.selectionStart !== end) e.currentTarget.setSelectionRange(end, end);
            }}
            aria-label={`Shu matnni yozing: ${text}`}
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            className="absolute inset-0 h-full w-full cursor-text resize-none text-base opacity-0"
          />
        </div>
        <KeyboardMap next={text[typed.length] ?? ''} />
      </Body>
    </>
  );
}

// ---------- 2. Matematika ----------

const makeSums = () =>
  Array.from({ length: 10 }, () => {
    const plus = Math.random() > 0.5;
    const a = random(plus ? 50 : 12) + 1;
    const b = random(plus ? 50 : 12) + 1;
    return { text: `${a} ${plus ? '+' : '×'} ${b}`, answer: plus ? a + b : a * b };
  });

function MathQuiz({ save }: PlayProps) {
  const [phase, setPhase] = useState<'intro' | 'play' | 'done'>('intro');
  const [sums, setSums] = useState(makeSums);
  const [results, setResults] = useState<boolean[]>([]);
  const [answer, setAnswer] = useState('');
  const [record, setRecord] = useState(false);
  // Javobdan keyin to'g'ri natija bir lahza ko'rinib turadi
  const [checked, setChecked] = useState<boolean | null>(null);
  const { after, clear } = useTimers();
  const index = results.length - (checked === null ? 0 : 1);
  const score = results.filter(Boolean).length * 10;

  const next = (correct: boolean) => {
    const all = [...results, correct];
    setResults(all);
    setChecked(correct);
    if (correct) sound.right();
    else sound.wrong();
    after(correct ? 650 : 1300, () => {
      setChecked(null);
      setAnswer('');
      if (all.length === sums.length) {
        setRecord(save(all.filter(Boolean).length * 10));
        setPhase('done');
      }
    });
  };
  const left = useCountdown(15, phase === 'play' && checked === null, () => next(false), index);
  const start = () => { clear(); setSums(makeSums()); setResults([]); setAnswer(''); setChecked(null); setPhase('play'); };
  const press = (key: string) => {
    if (phase !== 'play' || checked !== null) return false;
    if (/^\d$/.test(key)) { setAnswer((a) => (a + key).slice(0, 4)); sound.tap(); }
    else if (key === 'Backspace') setAnswer((a) => a.slice(0, -1));
    else if (key === 'Enter') { if (answer) next(Number(answer) === sums[index].answer); }
    else return false;
    return true;
  };
  useKeys(press);

  if (phase === 'intro') return <Intro icon={Calculator} onStart={start}>Javobni tugmalar yoki klaviatura bilan yozing. Vaqt tugasa, keyingi savolga o'tiladi.</Intro>;
  if (phase === 'done') {
    const grade = score >= 80 ? "A'lo natija" : score >= 60 ? 'Yaxshi natija' : score >= 40 ? 'Qoniqarli natija' : "Mashq qilsangiz, tezlashasiz";
    return <Result value={score} unit="ball" record={record} onAgain={start}>{grade}: 10 ta savoldan {score / 10} tasi to'g'ri.</Result>;
  }
  return (
    <>
      <Hud time={{ left, total: 15, running: checked === null, round: index }}><Trail total={10} results={results} /></Hud>
      <Body>
        <p key={index} className="g-rise text-[clamp(3.25rem,9vw,7rem)] font-extrabold leading-none tracking-[-0.05em] tabular-nums" aria-live="polite">{sums[index].text}</p>
        <p
          aria-label={answer ? `Javobingiz: ${answer}` : 'Javob kutilmoqda'}
          className={`mt-4 flex h-20 min-w-40 items-center justify-center rounded-full px-10 text-5xl font-extrabold tabular-nums ${checked === null ? 'bg-white' : checked ? 'g-right bg-[#17A3A0] text-[#0A1236]' : 'g-shake bg-[#FBDAD7] text-[#8C1D18]'}`}
        >
          {checked === null ? answer || <span className="text-[#6B7591]">?</span> : sums[index].answer}
        </p>
        <div onMouseDown={keepFocus} className="mt-6 grid w-full max-w-[380px] grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => <button key={n} type="button" onClick={() => press(n)} className="g-pad g-num">{n}</button>)}
          <button type="button" aria-label="Oxirgi raqamni o'chirish" disabled={!answer} onClick={() => press('Backspace')} className="g-pad g-num flex items-center justify-center"><Delete className="h-7 w-7" /></button>
          <button type="button" onClick={() => press('0')} className="g-pad g-num">0</button>
          <button type="button" aria-label="Javob berish" disabled={!answer} onClick={() => press('Enter')} className="g-pad g-num is-go flex items-center justify-center"><Check className="h-8 w-8" strokeWidth={3} /></button>
        </div>
        <button type="button" disabled={checked !== null} onMouseDown={keepFocus} onClick={() => next(false)} className="g-link mt-3">O'tkazib yuborish</button>
      </Body>
    </>
  );
}

// ---------- 3. Xotira ----------

const MEMORY_ITEMS: { name: string; icon: LucideIcon; bg: string }[] = [
  { name: 'Raketa', icon: Rocket, bg: '#F4B942' },
  { name: 'Atom', icon: Atom, bg: '#43D6D1' },
  { name: 'Kitob', icon: BookOpen, bg: '#8FB0FF' },
  { name: 'Kod', icon: Code, bg: '#B99AF5' },
  { name: 'Globus', icon: Globe, bg: '#7EDB8F' },
  { name: 'Lampochka', icon: Lightbulb, bg: '#FFE05C' },
  { name: 'Nota', icon: Music, bg: '#FF9CC0' },
  { name: 'Kubok', icon: Trophy, bg: '#FF9A6B' },
];
const deal = () => shuffle([...MEMORY_ITEMS.keys(), ...MEMORY_ITEMS.keys()]);

function MemoryGame({ save }: PlayProps) {
  const [deck, setDeck] = useState(deal);
  const [round, setRound] = useState(0);
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [done, setDone] = useState<{ record: boolean } | null>(null);
  const { after, clear } = useTimers();

  const start = () => {
    clear();
    setDeck(deal());
    setRound((r) => r + 1);
    setOpen([]);
    setMatched([]);
    setMoves(0);
    setDone(null);
  };
  const flip = (i: number) => {
    if (open.length === 2 || open.includes(i) || matched.includes(deck[i])) return;
    const now = [...open, i];
    setOpen(now);
    if (now.length < 2) return;
    const total = moves + 1;
    setMoves(total);
    if (deck[now[0]] !== deck[now[1]]) {
      sound.tap();
      after(850, () => setOpen([]));
      return;
    }
    const all = [...matched, deck[i]];
    sound.right();
    setMatched(all);
    setOpen([]);
    if (all.length === MEMORY_ITEMS.length) after(900, () => setDone({ record: save(total) }));
  };

  if (done) return <Result value={moves} unit="harakat" record={done.record} onAgain={start}>Barcha 8 ta juftlikni topdingiz.</Result>;
  return (
    <>
      <Hud><span className="flex flex-wrap items-center gap-x-4 gap-y-1"><Trail total={8} results={matched.map(() => true)} label={`8 ta juftlikdan ${matched.length} tasi topildi`} />{moves} ta harakat</span></Hud>
      <Body>
        <div key={round} className="grid w-full max-w-[min(600px,62svh)] grid-cols-4 gap-2.5 sm:gap-3.5">
          {deck.map((id, i) => {
            const item = MEMORY_ITEMS[id];
            const found = matched.includes(id);
            const shown = found || open.includes(i);
            return (
              <button key={i} type="button" onClick={() => flip(i)} aria-label={shown ? `${item.name}${found ? ', topildi' : ''}` : `${i + 1}-karta, yopiq`} className={`g-card g-rise aspect-square rounded-[14px] ${shown ? 'is-open' : ''}`} style={{ animationDelay: `${0.35 + i * 0.025}s` }}>
                <span className="g-card-inner">
                  <span className="g-face bg-[#14235C]" style={{ backgroundImage: tiles('#2443A8', '#14235C'), backgroundSize: '100% 100%' }} />
                  <span className="g-face is-front" style={{ background: item.bg }}>
                    <item.icon className={`h-1/2 w-1/2 text-[#14235C] ${found ? 'g-pop' : ''}`} strokeWidth={1.75} />
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <button type="button" onClick={start} className="g-link mt-4">Qayta aralashtirish</button>
      </Body>
    </>
  );
}

// ---------- 4. Reaksiya ----------

function ReactionGame({ save }: PlayProps) {
  const [phase, setPhase] = useState<'idle' | 'waiting' | 'ready' | 'early' | 'done'>('idle');
  const [result, setResult] = useState({ ms: 0, record: false });
  const shownAt = useRef(0);
  const { after, clear } = useTimers();

  const start = () => {
    clear();
    setPhase('waiting');
    after(2000 + Math.random() * 3000, () => setPhase('ready'));
  };
  // Vaqt rang ekranga chiqqan kadrdan hisoblanadi
  useEffect(() => {
    if (phase !== 'ready') return;
    shownAt.current = performance.now();
    const frame = requestAnimationFrame((now) => { shownAt.current = now; });
    return () => cancelAnimationFrame(frame);
  }, [phase]);

  const press = () => {
    if (phase === 'ready') {
      const ms = Math.max(1, Math.round(performance.now() - shownAt.current));
      sound.right();
      setResult({ ms, record: save(ms) });
      setPhase('done');
    } else if (phase === 'waiting') {
      clear();
      sound.wrong();
      setPhase('early');
    } else start();
  };

  if (phase === 'done') return <Result value={result.ms} unit="millisekund" record={result.record} onAgain={start} />;
  const look = {
    idle: ['text-[#101B3F] [--tone:var(--room)]', 'Boshlash uchun bosing', "Keyin maydon yashil bo'lishini kuting"],
    waiting: ['[--tone:#fff] bg-[#F4B942] text-[#101B3F]', 'Kuting', "Yashil bo'lishi bilan bosing"],
    ready: ['[--tone:#0A1236] bg-[#0B7F55] text-white', 'Bosing!', ''],
    early: ['[--tone:#fff] bg-[#FBDAD7] text-[#7D1610]', 'Shoshildingiz', "Yashil rangni kutish kerak edi. Qayta urinish uchun bosing"],
  }[phase];
  return (
    <button
      type="button"
      onPointerDown={(e) => { if (e.button === 0) press(); }}
      onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); press(); } }}
      className={`g-pad absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-[inherit] px-6 ${look[0]}`}
    >
      <span aria-hidden="true" className={`absolute left-1/2 top-1/2 text-[color:var(--tone)] aspect-square w-[min(150vw,118svh)] -translate-x-1/2 -translate-y-1/2 lg:w-[min(64vw,118svh)] ${phase === 'ready' ? 'g-burst' : ''}`}>
        <Pattern className={`g-turn h-full w-full ${phase === 'waiting' ? 'is-quick' : ''}`} />
      </span>
      <span aria-live="assertive" className="relative">
        <span key={phase} className={`block text-[clamp(2.75rem,8vw,6.5rem)] font-extrabold leading-none tracking-[-0.05em] ${phase === 'early' ? 'g-shake' : ''}`}>{look[1]}</span>
        <span className="mx-auto mt-4 block max-w-md text-xl font-semibold">{look[2]}</span>
      </span>
    </button>
  );
}

// ---------- 5. Son topish ----------

function GuessGame({ save }: PlayProps) {
  const [secret, setSecret] = useState(() => random(100) + 1);
  const [guesses, setGuesses] = useState<number[]>([]);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState<{ record: boolean } | null>(null);
  const { after, clear } = useTimers();
  const found = guesses.includes(secret);
  const low = Math.max(1, ...guesses.filter((g) => g < secret).map((g) => g + 1));
  const high = Math.min(100, ...guesses.filter((g) => g > secret).map((g) => g - 1));
  const last = guesses[guesses.length - 1];

  const start = () => { clear(); setSecret(random(100) + 1); setGuesses([]); setValue(''); setError(''); setDone(null); };
  const submit = (e: FormEvent) => { e.preventDefault(); take(Number(value)); };
  const take = (guess: number) => {
    if (found) return;
    if (!guess || guess < 1 || guess > 100) { setError('1 dan 100 gacha son yozing.'); return; }
    const all = [...guesses, guess];
    setGuesses(all);
    setValue('');
    setError('');
    if (guess === secret) {
      sound.right();
      after(1300, () => setDone({ record: save(all.length) }));
    } else sound.tap();
  };

  if (done) return <Result value={guesses.length} unit="urinish" record={done.record} onAgain={start}>Yashiringan son {secret} edi.</Result>;
  return (
    <>
      <Hud>{guesses.length} ta urinish</Hud>
      <Body>
        <p key={guesses.length} className="g-pop text-[clamp(2.25rem,5vw,3.75rem)] font-extrabold leading-tight tracking-tight" aria-live="polite">
          {last === undefined ? 'Son yashirildi' : found ? `Topdingiz: ${secret}` : last < secret ? `${last} dan katta` : `${last} dan kichik`}
        </p>
        <p className="mt-1 text-lg text-[#56617F]">{found ? '' : `Son ${low} va ${high} oralig'ida`}&nbsp;</p>
        {/* Sichqoncha va barmoq uchun. Klaviatura bilan pastdagi maydondan o'ynaladi. */}
        <div aria-hidden="true" className="mt-4 grid w-full max-w-[min(520px,44svh)] grid-cols-10 gap-[3px] max-lg:max-w-[min(480px,46svh)]">
          {Array.from({ length: 100 }, (_, i) => i + 1).map((n) => {
            const look = found && n === secret ? 'is-found' : guesses.includes(n) ? 'is-tried' : n < low || n > high || found ? 'is-out' : 'is-in';
            return <button key={n} type="button" tabIndex={-1} onClick={() => { if (look === 'is-in') take(n); }} className={`g-cell ${look}`} style={{ transitionDelay: last && look === 'is-out' ? `${Math.min(500, Math.abs(n - last) * 12)}ms` : undefined }}><span>{n}</span></button>;
          })}
        </div>
        <form onSubmit={submit} noValidate className="mt-5 flex gap-3">
          <input autoFocus={hasMouse()} inputMode="numeric" autoComplete="off" aria-label="Taxminingiz" aria-invalid={!!error} aria-describedby="guess-error" value={value} onChange={(e) => setValue(e.target.value.replace(/\D/g, '').slice(0, 3))} className="g-input w-28" />
          <button type="submit" disabled={found} className="g-button">Tekshirish</button>
        </form>
        <p id="guess-error" role="alert" className="mt-2 min-h-6 font-semibold text-[#B3261E]">{error}</p>
      </Body>
    </>
  );
}

// ---------- 6. So'z topish ----------

const WORDS: [string, string][] = [
  ['DASTURLASH', 'Kompyuterga buyruq yozish ishi'],
  ['KOMPYUTER', "Dasturlar ishlaydigan qurilma"],
  ['PROTSESSOR', 'Hisob-kitobni bajaradigan qism'],
  ['MONITOR', "Tasvirni ko'rsatadigan ekran"],
  ['KLAVIATURA', 'Harflar shu bilan teriladi'],
  ['INTERNET', "Butun dunyodagi kompyuterlarni bog'laydigan tarmoq"],
  ['TEXNOLOGIYA', "Ishni osonlashtiradigan zamonaviy usul va vositalar"],
  ['BRAUZER', 'Saytlarni ochadigan dastur'],
  ['SERVER', "Sayt ma'lumotlarini tarqatib turadigan kompyuter"],
  ['PAROL', 'Hisobga kirish uchun maxfiy belgilar'],
  ['JADVAL', "Qator va ustunlardan iborat"],
  ['ALGORITM', 'Masalani yechish uchun aniq qadamlar'],
  ['FUNKSIYA', "Nom berib, qayta-qayta chaqiriladigan kod bo'lagi"],
  ['MASSIV', "Bir nechta qiymatni ketma-ket saqlaydi"],
];
const newWord = (previous?: string) => {
  const [word, clue] = pickOther(WORDS, WORDS.find(([w]) => w === previous));
  let letters = shuffle([...word]);
  while (letters.join('') === word) letters = shuffle([...word]);
  return { word, clue, letters };
};

function WordScramble({ save }: PlayProps) {
  const [{ word, clue, letters }, setRound] = useState(() => newWord());
  /** Kataklarga qo'yilgan harflarning `letters` dagi o'rni */
  const [placed, setPlaced] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState<'' | 'right' | 'wrong'>('');
  const { after } = useTimers();
  const locked = status === 'right';

  const nextWord = () => { setRound(newWord(word)); setPlaced([]); setStatus(''); };
  const put = (i: number) => {
    if (locked || placed.includes(i)) return;
    const all = [...placed, i];
    setPlaced(all);
    setStatus('');
    if (all.length < word.length) { sound.tap(); return; }
    if (all.map((n) => letters[n]).join('') !== word) { setStatus('wrong'); sound.wrong(); return; }
    setStatus('right');
    sound.right();
    setScore(score + 10);
    save(score + 10);
    after(1400, nextWord);
  };
  const take = (at: number) => { if (!locked && at >= 0) { setPlaced(placed.filter((_, i) => i !== at)); setStatus(''); } };
  useKeys((key) => {
    if (key === 'Backspace') { take(placed.length - 1); return true; }
    const i = letters.findIndex((letter, n) => letter === key.toUpperCase() && !placed.includes(n));
    if (i < 0) return false;
    put(i);
    return true;
  });

  return (
    <>
      <Hud><span className="text-2xl font-extrabold tabular-nums text-[#101B3F]">{score}</span> ball</Hud>
      <Body>
        <p className="max-w-lg text-balance text-[clamp(1.35rem,2.6vw,2rem)] font-bold leading-snug tracking-tight">{clue}</p>
        <div className="mt-8 w-full" style={{ containerType: 'inline-size' }}>
          <div key={word} className={`flex justify-center gap-1 sm:gap-2 ${status === 'wrong' ? 'g-shake' : ''}`} role="group" aria-label="Yig'ilayotgan so'z">
            {letters.map((_, at) => {
              const letter = letters[placed[at]];
              return letter
                ? <button key={`${at}-${placed[at]}`} type="button" aria-label={`${letter}, olib tashlash`} onClick={() => take(at)} className={`g-slot g-letter is-full ${status ? `is-${status}` : ''} ${locked ? 'g-right' : ''}`} style={locked ? { animationDelay: `${at * 0.05}s` } : undefined}>{letter}</button>
                : <span key={at} aria-hidden="true" className="g-slot" />;
            })}
          </div>
        </div>
        <p aria-live="polite" className={`mt-4 min-h-7 text-lg font-bold ${status === 'wrong' ? 'text-[#B3261E]' : 'text-[#0B6B68]'}`}>
          {status === 'right' ? "To'g'ri, 10 ball qo'shildi" : status === 'wrong' ? "Bu so'z emas. Harfni olib, qayta qo'ying" : ''}
        </p>
        <div key={`${word}-harf`} className="mt-4 flex max-w-2xl flex-wrap justify-center gap-2.5" role="group" aria-label="Aralashgan harflar">
          {letters.map((letter, i) => {
            const used = placed.includes(i);
            return <button key={i} type="button" disabled={used || locked} onClick={() => put(i)} className={`g-pad g-rise h-14 w-13 rounded-2xl bg-[var(--deep)] text-2xl font-extrabold text-[color:var(--on-deep)] sm:h-18 sm:w-16 sm:text-3xl ${used ? 'opacity-20' : ''}`} style={{ animationDelay: `${i * 0.04}s`, rotate: `${((i * 37) % 13) - 6}deg` }}>{letter}</button>;
          })}
        </div>
        <div className="mt-6 flex gap-6">
          <button type="button" onClick={() => take(placed.length - 1)} disabled={!placed.length || locked} className="g-link disabled:opacity-50">Harfni o'chirish</button>
          <button type="button" onClick={nextWord} disabled={locked} className="g-link disabled:opacity-50">Boshqa so'z</button>
        </div>
      </Body>
    </>
  );
}

// ---------- 7. Mantiq ----------

const STATEMENTS = [
  { text: 'JavaScript faqat brauzerda ishlaydi.', answer: false },
  { text: 'Python dasturlash tili 1991 yilda chiqqan.', answer: true },
  { text: 'HTML dasturlash tili hisoblanadi.', answer: false },
  { text: 'React Facebook jamoasi tomonidan yaratilgan.', answer: true },
  { text: "CSS yordamida ma'lumotlar bazasi boshqariladi.", answer: false },
  { text: 'Bir bayt 8 bitdan iborat.', answer: true },
  { text: 'Java va JavaScript bitta tilning ikki nomi.', answer: false },
  { text: "Git kod o'zgarishlari tarixini saqlaydi.", answer: true },
  { text: "Kompyuter o'chsa ham operativ xotiradagi ma'lumot saqlanib qoladi.", answer: false },
  { text: 'Ikkilik sanoq sistemasida faqat 0 va 1 raqamlari bor.', answer: true },
  { text: 'Bir megabayt bir gigabaytdan katta.', answer: false },
  { text: "TypeScript kodi ishga tushishdan oldin odatda JavaScript'ga aylantiriladi.", answer: true },
  { text: 'PNG rasmda shaffof fon saqlab bo\'lmaydi.', answer: false },
  { text: "Excel'da formula = belgisidan boshlanadi.", answer: true },
  { text: 'Google Chrome operatsion tizim hisoblanadi.', answer: false },
  { text: 'HTTPS orqali yuborilgan ma\'lumot shifrlanadi.', answer: true },
];
const QUIZ_LENGTH = 10;
const newQuiz = () => shuffle(STATEMENTS).slice(0, QUIZ_LENGTH);

function TrueFalseQuiz({ save }: PlayProps) {
  const [questions, setQuestions] = useState(newQuiz);
  const [results, setResults] = useState<boolean[]>([]);
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState<{ record: boolean } | null>(null);
  const { after, clear } = useTimers();
  const answered = results.length > index;
  const right = results.filter(Boolean).length;

  const start = () => { clear(); setQuestions(newQuiz()); setResults([]); setIndex(0); setDone(null); };
  const answer = (value: boolean) => {
    if (answered || done) return;
    const correct = value === questions[index].answer;
    const all = [...results, correct];
    setResults(all);
    if (correct) sound.right();
    else sound.wrong();
    after(correct ? 900 : 1700, () => {
      if (all.length < questions.length) setIndex(all.length);
      else setDone({ record: save(all.filter(Boolean).length * 10) });
    });
  };
  useKeys((key) => {
    if (key !== 'ArrowLeft' && key !== 'ArrowRight') return false;
    answer(key === 'ArrowLeft');
    return true;
  });

  if (done) return <Result value={right * 10} unit="ball" record={done.record} onAgain={start}>{questions.length} ta savoldan {right} tasi to'g'ri.</Result>;
  const { text, answer: truth } = questions[index];
  const correct = results[index];
  return (
    <>
      <Hud><Trail total={questions.length} results={results} /></Hud>
      <Body>
        <div className="g-deck">
          {index < questions.length - 2 && <span aria-hidden="true" className="g-sheet rotate-6 bg-[#F4B942]" />}
          {index < questions.length - 1 && <span aria-hidden="true" className="g-sheet -rotate-3 bg-[#8FB0FF]" />}
          <div key={index} className="g-dealt absolute inset-0">
            <div
              className={`g-sheet is-top flex flex-col items-center justify-center overflow-hidden px-6 sm:px-12 ${answered ? (truth ? 'is-yes' : 'is-no') : ''}`}
              style={{ background: !answered ? '#101B4D' : correct ? '#17A3A0' : '#FBDAD7', color: !answered ? '#fff' : correct ? '#0A1236' : '#7D1610' }}
            >
              <span aria-hidden="true" className="absolute -right-24 -top-24 h-80 w-80 opacity-60"><Pattern className="h-full w-full" depth={6} /></span>
              <p className="relative text-balance text-[clamp(1.55rem,3.2vw,2.6rem)] font-bold leading-snug tracking-tight" aria-live="polite">{text}</p>
              <p aria-live="assertive" className="relative mt-3 min-h-8 text-xl font-bold">{answered && (correct ? 'Topdingiz' : `Aslida bu ${truth ? "to'g'ri" : "noto'g'ri"}`)}</p>
            </div>
          </div>
        </div>
        <div className="mt-10 grid w-full max-w-[620px] grid-cols-2 gap-3">
          {[true, false].map((value) => (
            <button key={String(value)} type="button" aria-disabled={answered} onClick={() => answer(value)} className="g-pad flex h-20 items-center justify-center gap-2 rounded-full text-xl font-extrabold text-white transition-opacity" style={{ background: value ? '#0B7F55' : '#C8372F', opacity: answered && value !== truth ? 0.3 : 1 }}>
              {value ? <Check aria-hidden="true" className="h-7 w-7" strokeWidth={3} /> : <X aria-hidden="true" className="h-7 w-7" strokeWidth={3} />}
              {value ? "To'g'ri" : "Noto'g'ri"}
            </button>
          ))}
        </div>
      </Body>
    </>
  );
}

// ---------- 8. Klik tezligi ----------

function ClickCounter({ save }: PlayProps) {
  const [phase, setPhase] = useState<'intro' | 'play' | 'done'>('intro');
  const [clicks, setClicks] = useState(0);
  const [sparks, setSparks] = useState<{ id: number; x: number; y: number }[]>([]);
  const [record, setRecord] = useState(false);
  const left = useCountdown(10, phase === 'play', () => { setRecord(save(clicks)); setPhase('done'); });

  const start = () => { setClicks(0); setSparks([]); setPhase('play'); };
  const hit = (x: number, y: number) => {
    play([300 + Math.min(clicks, 110) * 6], 0.06);
    setClicks((n) => n + 1);
    setSparks((list) => [...list.slice(-9), { id: (list[list.length - 1]?.id ?? 0) + 1, x, y }]);
  };

  if (phase === 'intro') return <Intro icon={MousePointerClick} onStart={start}>Boshlagach, katta maydonni 10 soniya davomida tez-tez bosing.</Intro>;
  if (phase === 'done') return <Result value={clicks} unit="marta" record={record} onAgain={start}>Soniyasiga o'rtacha {(clicks / 10).toFixed(1).replace('.', ',')} marta bosdingiz.</Result>;
  return (
    <>
      <Hud time={{ left, total: 10, running: true }} />
      <button
        type="button"
        aria-label={`Bosing. Hozircha ${clicks} marta`}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          const box = e.currentTarget.getBoundingClientRect();
          hit(e.clientX - box.left, e.clientY - box.top);
        }}
        onKeyDown={(e) => {
          if ((e.key !== 'Enter' && e.key !== ' ') || e.repeat) return;
          e.preventDefault();
          hit(e.currentTarget.clientWidth / 2, e.currentTarget.clientHeight / 2);
        }}
        className="g-pad relative mt-4 flex min-h-[300px] w-full flex-1 flex-col items-center justify-center overflow-hidden rounded-2xl bg-[#101B4D] text-white"
      >
        {/* Naqsh har bosishda buriladi va kattalashadi */}
        <span aria-hidden="true" className="g-hitter absolute left-1/2 top-1/2 -ml-[min(43vw,32svh)] -mt-[min(43vw,32svh)] h-[min(86vw,64svh)] w-[min(86vw,64svh)]" style={{ transform: `scale(${0.75 + Math.min(clicks, 100) * 0.008}) rotate(${clicks * 9}deg)`, color: 'var(--room)' }}>
          <Pattern className="h-full w-full" />
          <span className="g-star absolute inset-[24%]" style={{ background: 'var(--room)' }} />
        </span>
        {sparks.map((s) => <span key={s.id} aria-hidden="true" className="g-spark g-big-star absolute h-16 w-16" style={{ left: s.x, top: s.y }} />)}
        <span className="relative text-[clamp(4.5rem,11vw,8rem)] font-extrabold leading-none tracking-tighter tabular-nums text-[#101B3F]">{clicks}</span>
      </button>
    </>
  );
}

// ---------- 9. Rang va so'z ----------

const INKS = [
  { name: 'Qizil', hex: '#D92D20' },
  { name: "Ko'k", hex: '#2159E8' },
  { name: 'Yashil', hex: '#138A3E' },
  { name: 'Sariq', hex: '#D9A400' },
  { name: 'Binafsha', hex: '#8A2BE2' },
];
const newInk = (previous?: { word: string }) => {
  const word = pickOther(INKS, INKS.find((i) => i.name === previous?.word));
  const ink = Math.random() < 0.15 ? word : pickOther(INKS, word);
  return { word: word.name, ink, options: shuffle(INKS) };
};

function StroopTest({ save }: PlayProps) {
  const [phase, setPhase] = useState<'intro' | 'play' | 'done'>('intro');
  const [round, setRound] = useState(() => newInk());
  const [turn, setTurn] = useState(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [wrong, setWrong] = useState(false);
  const [record, setRecord] = useState(false);

  const finish = () => { setRecord(save(score)); setPhase('done'); };
  const left = useCountdown(45, phase === 'play', finish);
  const start = () => { setRound(newInk()); setTurn(0); setScore(0); setLives(3); setWrong(false); setPhase('play'); };
  const answer = (name: string) => {
    const correct = name === round.ink.name;
    setWrong(!correct);
    if (correct) sound.right();
    else sound.wrong();
    if (correct) setScore(score + 10);
    else {
      setLives(lives - 1);
      if (lives === 1) { finish(); return; }
    }
    setTurn(turn + 1);
    setRound(newInk(round));
  };

  if (phase === 'intro') return <Intro icon={Palette} onStart={start}>So'z nimani anglatishiga emas, harflar qaysi rangda yozilganiga qarang.</Intro>;
  if (phase === 'done') return <Result value={score} unit="ball" record={record} onAgain={start}>{lives > 0 ? 'Vaqt tugadi.' : 'Jonlar tugadi.'} {score / 10} ta rangni to'g'ri topdingiz.</Result>;
  return (
    <>
      <Hud time={{ left, total: 45, running: true }}>
        <span className="flex items-center gap-5">
          <span className="flex gap-1" role="img" aria-label={`${lives} ta jon qoldi`}>
            {[1, 2, 3].map((n) => <Heart key={n} className={`h-6 w-6 ${n <= lives ? 'fill-[#D6453D] text-[#D6453D]' : 'text-[#8C99B8]'}`} />)}
          </span>
          <span><span className="text-2xl font-extrabold tabular-nums text-[#101B3F]">{score}</span> ball</span>
        </span>
      </Hud>
      <Body>
        <div key={turn} className={wrong ? 'g-shake' : 'g-pop'}>
          <p className="text-[clamp(4rem,13vw,11rem)] font-extrabold leading-none tracking-[-0.06em]" style={{ color: round.ink.hex }}>{round.word}</p>
        </div>
        <div className="mt-10 flex w-full max-w-2xl flex-wrap justify-center gap-3">
          {round.options.map((o) => (
            <button key={o.name} type="button" onClick={() => answer(o.name)} className="g-pad h-18 min-w-[30%] flex-1 rounded-full bg-[#101B4D] px-3 text-lg font-bold text-white hover:bg-[#2443A8] sm:text-xl">{o.name}</button>
          ))}
        </div>
      </Body>
    </>
  );
}

// ---------- 10. Ketma-ketlik ----------

const PADS = [
  { name: 'Qizil', dim: '#8E2F33', lit: '#FF6B5E', note: 330, corner: '50% 18px 18px 18px' },
  { name: 'Zafar', dim: '#8F6A1D', lit: '#FFD15C', note: 440, corner: '18px 50% 18px 18px' },
  { name: 'Feruza', dim: '#0F6361', lit: '#43E6E0', note: 554, corner: '18px 18px 18px 50%' },
  { name: "Ko'k", dim: '#2443A8', lit: '#8FB0FF', note: 659, corner: '18px 18px 50% 18px' },
];

function SequenceMemory({ save }: PlayProps) {
  const [phase, setPhase] = useState<'intro' | 'showing' | 'input' | 'done'>('intro');
  const [sequence, setSequence] = useState<number[]>([]);
  const [step, setStep] = useState(0);
  const [lit, setLit] = useState<number | null>(null);
  const [record, setRecord] = useState(false);
  const { after, clear } = useTimers();

  const show = (list: number[]) => {
    clear();
    setSequence(list);
    setStep(0);
    setLit(null);
    setPhase('showing');
    list.forEach((pad, i) => {
      after(800 + i * 700, () => { setLit(pad); play([PADS[pad].note], 0.35); });
      after(1200 + i * 700, () => setLit(null));
    });
    after(1200 + (list.length - 1) * 700, () => setPhase('input'));
  };
  const start = () => show([random(4)]);
  const press = (pad: number) => {
    if (phase !== 'input') return;
    if (pad !== sequence[step]) {
      sound.wrong();
      setRecord(save(sequence.length - 1));
      setPhase('done');
      return;
    }
    clear();
    setLit(pad);
    play([PADS[pad].note], 0.3);
    if (step + 1 < sequence.length) {
      setStep(step + 1);
      after(220, () => setLit(null));
    } else {
      setPhase('showing');
      after(350, () => show([...sequence, random(4)]));
    }
  };

  if (phase === 'intro') return <Intro icon={ListOrdered} onStart={start}>Har safar ketma-ketlikka yana bitta rang qo'shiladi.</Intro>;
  if (phase === 'done') return <Result value={sequence.length - 1} unit="daraja" record={record} onAgain={start}>{sequence.length > 1 ? `${sequence.length - 1} ta rangli ketma-ketlikni esladingiz.` : 'Birinchi rangni diqqat bilan kuzating.'}</Result>;
  return (
    <>
      <Hud><Trail total={sequence.length} results={Array(phase === 'input' ? step : 0).fill(true)} label={`${sequence.length} ta rangdan ${step} tasi takrorlandi`} /></Hud>
      <Body>
        <p aria-live="polite" className="mb-6 text-2xl font-bold">{phase === 'showing' ? 'Kuzating' : 'Endi siz takrorlang'}</p>
        <div className="relative grid aspect-square w-full max-w-[min(540px,56svh)] grid-cols-2 gap-3 sm:gap-4">
          {PADS.map((pad, i) => (
            <button key={pad.name} type="button" aria-label={pad.name} aria-disabled={phase !== 'input'} onClick={() => press(i)} className="g-pad" style={{ borderRadius: pad.corner, background: lit === i ? pad.lit : pad.dim, transform: lit === i ? 'scale(1.05)' : undefined }} />
          ))}
          <span className="pointer-events-none absolute inset-[31%] flex items-center justify-center">
            <span aria-hidden="true" className="g-star absolute inset-0 transition-transform duration-500" style={{ background: 'color-mix(in srgb, var(--room) 9%, #fff)', transform: `rotate(${phase === 'input' ? 45 : 0}deg)` }} />
            <span className="relative text-center leading-none"><span key={sequence.length} className="g-pop block text-[clamp(2.25rem,7svh,4rem)] font-extrabold tabular-nums">{sequence.length}</span><span className="text-base font-semibold">daraja</span></span>
          </span>
        </div>
      </Body>
    </>
  );
}

// ---------- Plitkalardagi jonli namunalar ----------

const demoStyles = `
.k-demo { position: absolute; inset: 0 0 3.75rem; container-type: size; display: flex; align-items: center; justify-content: center; font-weight: 800; line-height: 1; letter-spacing: -.04em; }
.k-type { font-size: min(40cqh, 17cqw); }
.k-type b { font-weight: inherit; }
.k-type i { display: inline-block; width: .07em; height: .95em; margin-left: .06em; vertical-align: -.12em; background: #F4B942; }
.k-sum { position: relative; height: 1.15em; overflow: hidden; font-size: min(44cqh, 32cqw); }
.k-sum span { display: block; height: 1.15em; line-height: 1.15em; text-align: center; white-space: nowrap; }
.k-cards { display: grid; grid-template-columns: repeat(var(--cols), 1fr); gap: 3.5cqmin; perspective: 700px; }
.k-cards > span { position: relative; width: min(24cqw, 25cqh); aspect-ratio: 1; transform-style: preserve-3d; }
.k-cards em { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; border-radius: 16%; backface-visibility: hidden; }
.k-cards em:last-child { background: #F4F7FB; transform: rotateY(180deg); }
.k-star { clip-path: ${STAR}; display: flex; align-items: center; justify-content: center; width: min(76cqh, 60cqw); aspect-ratio: 1; }
.k-star svg { width: 40%; height: 40%; }
.k-guess { width: 74cqw; }
.k-guess > div { height: 1.1em; overflow: hidden; font-size: min(50cqh, 30cqw); text-align: center; }
.k-guess > div span { display: block; height: 1.1em; line-height: 1.1em; }
.k-guess > p { position: relative; height: max(8px, 5cqh); margin-top: 5cqh; overflow: hidden; border-radius: 99px; background: rgba(255,255,255,.28); }
.k-guess > p i { position: absolute; inset: 0; background: #fff; transform-origin: left; }
.k-letters { display: flex; gap: 1.4cqw; }
.k-letters span { display: flex; align-items: center; justify-content: center; width: min(13cqw, 34cqh); aspect-ratio: .86; border-radius: 18%; background: #F4F7FB; color: #101B3F; font-size: min(8.5cqw, 22cqh); letter-spacing: 0; transform: translate(calc(var(--to) * (100% + 1.4cqw)), var(--lift)) rotate(var(--tilt)); }
.k-quiz { display: flex; gap: 5cqw; }
.k-quiz span { display: flex; align-items: center; justify-content: center; width: min(38cqw, 58cqh); aspect-ratio: 1; border-radius: 50%; color: #fff; }
.k-quiz svg { width: 50%; height: 50%; }
.k-tap { position: relative; display: flex; }
.k-tap .k-star { width: min(74cqw, 62cqh); }
.k-tap > i { position: absolute; left: 50%; top: 50%; width: 22cqw; height: 22cqw; margin: -11cqw; clip-path: ${STAR}; background: #fff; opacity: 0; }
.k-ink { font-size: min(46cqh, 21cqw); color: #2159E8; }
.k-pads { display: grid; grid-template-columns: 1fr 1fr; gap: 3cqmin; width: min(78cqh, 72cqw); aspect-ratio: 1; }

.k-tile { position: relative; overflow: hidden; border-radius: 1.75rem; text-align: left; background: var(--room); color: var(--ink); transition: transform .6s ${EASE}; -webkit-tap-highlight-color: transparent; }
.k-tile:active { transform: scale(.97); }
.k-pattern { color: var(--pattern); position: absolute; left: 50%; top: 42%; height: 150%; aspect-ratio: 1; transform: translate(-50%, -50%); transition: transform 1.2s ${EASE}; }
.is-tall .k-pattern { height: 96%; }
.k-tile:focus-visible, .k-round:focus-visible { outline: 3px solid #F4B942 !important; outline-offset: 4px; }
.k-tile .k-demo { transition: transform .7s ${EASE}; }
@media (hover: hover) {
  .k-tile:hover { transform: translateY(-6px); }
  .k-tile:hover .k-demo { transform: scale(1.07); }
  .k-tile:hover .k-pattern { transform: translate(-50%, -50%) rotate(45deg) scale(1.08); }
}
.k-round { transition: transform .5s ${EASE}, background-color .3s ease; }
.k-round:hover { transform: scale(1.04); }

/* Tanlangan plitka kattalashib, o'yin maydoniga aylanadi */
@media (prefers-reduced-motion: no-preference) {
  .k-room.is-growing { animation: k-grow .85s cubic-bezier(.65, 0, .15, 1) backwards; }
  .k-room.is-growing .k-late { animation: g-rise .9s ${EASE} .5s backwards; }
  .k-enter { animation: k-enter .9s ${EASE} backwards; }

  .is-live .k-type b { animation: k-on .01s linear backwards; animation-delay: calc(var(--n) * .2s + .1s); }
  .is-live .k-sum span { animation: k-sum 2.8s ${EASE}; }
  .is-live .k-cards > .is-pair { animation: k-flip 2.8s ${EASE}; }
  .is-live .k-cards > .is-pair ~ .is-pair { animation-delay: .35s; }
  .is-live .k-react { animation: k-react 2.8s ease; }
  .is-live .k-guess > div span { animation: k-guess 2.8s ${EASE}; }
  .is-live .k-guess > p i { animation: k-range 2.8s ${EASE}; }
  .is-live .k-letters span { animation: k-sort 2.8s ${EASE}; }
  .is-live .k-quiz span { animation: k-pick 1.4s ${EASE} 2; }
  .is-live .k-quiz span + span { animation-delay: .7s; }
  .is-live .k-tap .k-star { animation: k-tap .35s ease 7; }
  .is-live .k-tap > i { animation: k-spark .7s ease-out calc(var(--n) * .23s) 3; }
  .is-live .k-ink { animation: k-ink 2.8s steps(1); }
  .is-live .k-pads span { animation: k-pad 2.8s ease calc(var(--n) * .6s); }
}
@media (prefers-reduced-motion: reduce) {
  .k-tile, .k-tile .k-demo, .k-pattern, .k-round { transition: none; }
}
@keyframes k-grow { from { clip-path: inset(var(--t) var(--r) var(--b) var(--l) round 1.75rem); } to { clip-path: inset(0 0 0 0 round 0); } }
@keyframes k-enter { from { opacity: 0; transform: translateY(70px) scale(.94); } }
@keyframes k-on { from { opacity: 0; } to { opacity: 0; } }
@keyframes k-sum { 0%, 25% { transform: none; } 40%, 80% { transform: translateY(-100%); } 95%, 100% { transform: none; } }
@keyframes k-flip { 0% { transform: none; } 25%, 70% { transform: rotateY(180deg); } 95%, 100% { transform: none; } }
@keyframes k-react { 0%, 38% { background: #F4B942; transform: none; } 44%, 84% { background: #7CF2B4; transform: scale(1.14) rotate(45deg); } 100% { background: #F4B942; transform: none; } }
@keyframes k-guess { 0%, 8% { transform: none; } 18%, 32% { transform: translateY(-100%); } 42%, 56% { transform: translateY(-200%); } 66%, 88% { transform: translateY(-300%); } 100% { transform: none; } }
@keyframes k-range { 0%, 8% { transform: none; } 18%, 32% { transform: translateX(50%) scaleX(.5); } 42%, 56% { transform: translateX(50%) scaleX(.25); } 66%, 88% { transform: translateX(61%) scaleX(.03); } 100% { transform: none; } }
@keyframes k-sort { 30%, 80% { transform: none; } }
@keyframes k-pick { 0%, 60%, 100% { transform: none; } 25% { transform: scale(1.18); } }
@keyframes k-tap { 40% { transform: scale(.84); } }
@keyframes k-spark { from { transform: rotate(var(--a)) translateY(0) scale(.3); opacity: 1; } to { transform: rotate(var(--a)) translateY(-52cqmin) scale(1); opacity: 0; } }
@keyframes k-ink { 0% { color: #138A3E; } 25% { color: #8A2BE2; } 50% { color: #B45309; } 75% { color: #2159E8; } }
@keyframes k-pad { 0%, 24%, 100% { background: var(--dim); transform: none; } 6%, 16% { background: var(--lit); transform: scale(1.07); } }
`;

const order = (n: number) => ({ '--n': n }) as CSSProperties;
// So'z aralash turadi: har bir harf o'z o'rnidan necha katak surilgani
const LETTERS: [string, number, string, string][] = [['K', 3, '-9%', '-8deg'], ['O', 1, '12%', '6deg'], ['D', -2, '-4%', '9deg'], ['L', 2, '9%', '-5deg'], ['A', -3, '-11%', '7deg'], ['R', -1, '5%', '-9deg']];
const CARD_BACK = tiles('#2443A8', '#14235C');

const DEMOS: Record<string, ReactNode> = {
  typing: <p className="k-type">{[...'Kelajak'].map((c, i) => <b key={i} style={order(i)}>{c}</b>)}<i /></p>,
  math: <p className="k-sum"><span>7 × 8</span><span>56</span></p>,
  memory: (
    <div className="k-cards" style={{ '--cols': 2 } as CSSProperties}>
      {[0, 1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={n === 1 || n === 4 ? 'is-pair' : ''}>
          <em style={{ backgroundColor: '#14235C', backgroundImage: CARD_BACK, backgroundSize: '100% 100%' }} />
          <em><Rocket className="h-1/2 w-1/2 text-[#14235C]" /></em>
        </span>
      ))}
    </div>
  ),
  reaction: <span className="k-star k-react bg-[#F4B942] text-[#0A1236]"><Zap fill="currentColor" /></span>,
  guess: <div className="k-guess"><div><span>?</span><span>50</span><span>75</span><span>62</span></div><p><i /></p></div>,
  scramble: <div className="k-letters">{LETTERS.map(([c, to, lift, tilt]) => <span key={c} style={{ '--to': to, '--lift': lift, '--tilt': tilt } as CSSProperties}>{c}</span>)}</div>,
  quiz: <div className="k-quiz"><span className="bg-[#0B7F55]"><Check strokeWidth={3.2} /></span><span className="bg-[#C8372F]"><X strokeWidth={3.2} /></span></div>,
  clicker: <div className="k-tap">{[0, 1, 2, 3, 4].map((n) => <i key={n} style={{ '--n': n, '--a': `${n * 72 - 30}deg` } as CSSProperties} />)}<span className="k-star bg-[#101B4D] text-white"><MousePointerClick /></span></div>,
  stroop: <p className="k-ink">Qizil</p>,
  sequence: <div className="k-pads">{PADS.map((p, i) => <span key={p.name} style={{ '--n': [0, 2, 3, 1][i], '--dim': p.dim, '--lit': p.lit, background: p.dim, borderRadius: p.corner } as CSSProperties} />)}</div>,
};

// ---------- Sahifa ----------

export interface Game {
  id: string;
  name: string;
  icon: LucideIcon;
  rule: string;
  storageKey: string;
  unit: string;
  /** Kichik natija yaxshiroq (vaqt, urinishlar) */
  lower?: boolean;
  /** Plitka va o'yin xonasining rangi, ustidagi matn rangi */
  room: string;
  ink: string;
  /** Plitkaning devordagi o'lchami */
  size?: 'wide' | 'tall';
  Play: (props: PlayProps) => ReactNode;
}

export const GAMES: Game[] = [
  { id: 'typing', name: 'Tez yozish', icon: Keyboard, room: '#2F55C8', ink: '#FFFFFF', size: 'wide', rule: 'Berilgan matnni 30 soniyada tez va xatosiz yozing.', storageKey: 'bestWpm', unit: "so'z/daqiqa", Play: TypingTest },
  { id: 'math', name: 'Matematika', icon: Calculator, room: '#F4B942', ink: '#101B3F', rule: "10 ta misol, har biriga 15 soniya. To'g'ri javob 10 ball.", storageKey: 'bestMathScore', unit: 'ball', Play: MathQuiz },
  { id: 'memory', name: 'Xotira', icon: LayoutGrid, room: '#1FB5B1', ink: '#0A1236', size: 'tall', rule: "Bir xil rasmli kartalarni juft qilib toping. Harakat qancha kam bo'lsa, shuncha yaxshi.", storageKey: 'bestMemoryMoves', unit: 'harakat', lower: true, Play: MemoryGame },
  { id: 'reaction', name: 'Reaksiya', icon: Zap, room: '#0B7F55', ink: '#FFFFFF', rule: "Maydon yashil bo'lgan zahoti bosing.", storageKey: 'bestReactionTime', unit: 'ms', lower: true, Play: ReactionGame },
  { id: 'guess', name: 'Son topish', icon: Target, room: '#7A35DB', ink: '#FFFFFF', size: 'wide', rule: '1 dan 100 gacha yashiringan sonni eng kam urinishda toping.', storageKey: 'bestGuessAttempts', unit: 'urinish', lower: true, Play: GuessGame },
  { id: 'scramble', name: "So'z topish", icon: Shuffle, room: '#C73E1A', ink: '#FFFFFF', size: 'wide', rule: "Aralashib ketgan harflardan so'z yig'ing. Harflarni bosing yoki klaviaturada yozing.", storageKey: 'bestScrambleScore', unit: 'ball', Play: WordScramble },
  { id: 'quiz', name: 'Mantiq', icon: Brain, room: '#C9D8FA', ink: '#101B3F', rule: "Gapni o'qing va u to'g'ri yoki noto'g'ri ekanini ayting.", storageKey: 'bestQuizScore', unit: 'ball', Play: TrueFalseQuiz },
  { id: 'clicker', name: 'Klik tezligi', icon: MousePointerClick, room: '#FF8F6B', ink: '#101B3F', size: 'tall', rule: '10 soniyada necha marta bosa olasiz?', storageKey: 'bestClickCount', unit: 'marta', Play: ClickCounter },
  { id: 'stroop', name: "Rang va so'z", icon: Palette, room: '#F4F7FB', ink: '#101B3F', size: 'wide', rule: "Harflarning rangini tanlang. 45 soniya va 3 ta jon bor.", storageKey: 'bestStroopScore', unit: 'ball', Play: StroopTest },
  { id: 'sequence', name: 'Ketma-ketlik', icon: ListOrdered, room: '#22337F', ink: '#FFFFFF', rule: 'Ranglar yonish tartibini eslab qoling va takrorlang.', storageKey: 'bestSequenceLevel', unit: 'daraja', Play: SequenceMemory },
];
const SIZES = { wide: 'col-span-2', tall: 'row-span-2' };
// Oq matnli xonalarda tugma xona rangida, och xonalarda to'q ko'k bo'ladi
const colors = (g: Game) => ({ '--room': g.room, '--ink': g.ink, '--deep': g.ink === '#FFFFFF' ? g.room : '#101B4D', '--pattern': g.id === 'stroop' ? '#3158CC' : g.ink === '#FFFFFF' ? '#0A1236' : '#FFFFFF', '--on-deep': g.ink === '#FFFFFF' ? '#FFFFFF' : g.room }) as CSSProperties;
const HEADER = 64;

export const readRecords = () => {
  const records: Record<string, number> = {};
  try {
    GAMES.forEach((g) => { records[g.id] = Number(localStorage.getItem(g.storageKey)) || 0; });
  } catch { /* brauzer xotirasi yopiq bo'lsa, rekordlarsiz ishlayveradi */ }
  return records;
};

/** Namunalar navbat bilan jonlanadi, birdaniga ikkitasi. Qolganlari tinch turadi. */
function useDemoTour() {
  const [turn, setTurn] = useState(-1);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const first = window.setTimeout(() => setTurn(0), 1300);
    const loop = window.setInterval(() => { if (!document.hidden) setTurn((n) => n + 1); }, 2900);
    return () => { window.clearTimeout(first); window.clearInterval(loop); };
  }, []);
  // 3 ga sakrash: ketma-ket jonlanadigan plitkalar yonma-yon tushmaydi
  return (index: number) => turn >= 0 && ((turn * 3) % 10 === index || (turn * 3 + 5) % 10 === index);
}

function Lobby({ records, onOpen }: { records: Record<string, number>; onOpen: (id: string, from: Element) => void }) {
  const isLive = useDemoTour();
  const [hovered, setHovered] = useState('');
  const done = GAMES.filter((g) => records[g.id] > 0).length;

  return (
    <div className="mx-auto max-w-[1360px] px-4 pb-16 pt-9 sm:px-10 lg:pt-12 2xl:max-w-[1600px]">
      <div className="flex flex-col gap-x-16 gap-y-6 px-1 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="g-rise text-[clamp(2.9rem,8.2vw,8.5rem)] font-extrabold leading-[.95] tracking-[-0.05em]">Aqliy o'yinlar</h1>
          <p className="g-rise mt-4 max-w-xl lg:mt-7 text-lg leading-relaxed text-[#D5DFF7] lg:text-xl" style={{ animationDelay: '.1s' }}>
            {done > 0 ? `${GAMES.length} ta o'yindan ${done} tasida rekordingiz bor.` : "Bittasini tanlang va birinchi rekordingizni qo'ying."} Rekordlar shu brauzerda saqlanadi.
          </p>
          {/* Har o'yinga bitta yulduz: rekord qo'yilganda o'sha o'yin rangiga bo'yaladi */}
          <div aria-hidden="true" className="mt-5 flex gap-2 lg:mt-6">
            {GAMES.map((g, i) => <span key={g.id} className="g-spin-in g-star h-6 w-6 lg:h-8 lg:w-8" style={{ background: records[g.id] > 0 ? (g.id === 'sequence' ? '#8FB0FF' : g.room) : '#2A3C86', animationDelay: `${0.3 + i * 0.05}s` }} />)}
          </div>
        </div>
        <button type="button" onClick={(e) => onOpen(GAMES[random(GAMES.length)].id, e.currentTarget)} className="k-round flex h-16 shrink-0 items-center justify-center gap-3 self-start rounded-full bg-[#F4B942] px-8 text-lg font-bold text-[#101B3F] lg:self-auto lg:text-xl">
          <Shuffle aria-hidden="true" className="h-6 w-6" /> Tasodifiy o'yin
        </button>
      </div>

      <ul className="mt-9 grid grid-flow-dense auto-rows-[clamp(172px,24vw,250px)] grid-cols-2 gap-3 sm:gap-4 lg:mt-12 lg:auto-rows-[clamp(210px,17.5vw,290px)] lg:grid-cols-4">
        {GAMES.map((g, i) => (
          <li key={g.id} className={`k-enter ${g.size ? SIZES[g.size] : ''} ${g.size === 'tall' ? 'is-tall' : ''}`} style={{ animationDelay: `${0.15 + i * 0.055}s` }}>
            <button
              type="button"
              id={`game-${g.id}`}
              aria-label={`${g.name}. ${g.rule}${records[g.id] > 0 ? ` Rekordingiz: ${records[g.id]} ${g.unit}` : ''}`}
              onClick={(e) => onOpen(g.id, e.currentTarget)}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse') setHovered(g.id); }}
              onPointerLeave={() => setHovered('')}
              className={`k-tile h-full w-full ${isLive(i) || hovered === g.id ? 'is-live' : ''}`}
              style={colors(g)}
            >
              <span aria-hidden="true" className="contents">
                <span className="k-pattern"><CourseRosette name={g.name} className="h-full w-full" depth={6} /></span>
                <div className="k-demo">{DEMOS[g.id]}</div>
                <span className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-2 sm:inset-x-6 sm:bottom-5">
                  <span className="text-lg font-extrabold leading-tight tracking-tight max-[359px]:text-base sm:text-2xl">{g.name}</span>
                  {records[g.id] > 0 && <span className="flex shrink-0 items-center gap-1 text-base font-bold tabular-nums sm:text-xl"><Trophy className="h-4 w-4 max-[359px]:hidden sm:h-5 sm:w-5" />{records[g.id]}</span>}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface Origin { t: number; r: number; b: number; l: number }

function Room({ game, best, origin, save, onBack, onNext }: { game: Game; best: number; origin: Origin | null; save: Save; onBack: () => void; onNext: (id: string, from: Element) => void }) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [loud, setLoud] = useState(soundOn);
  const toggleSound = () => {
    soundOn = !loud;
    setLoud(soundOn);
    try { localStorage.setItem(SOUND_KEY, soundOn ? 'bor' : 'yoq'); } catch { /* shu safar amal qiladi */ }
    sound.right();
  };
  const next = GAMES[(GAMES.indexOf(game) + 1) % GAMES.length];
  const from = origin && { '--t': `${origin.t}px`, '--r': `${origin.r}px`, '--b': `${origin.b}px`, '--l': `${origin.l}px` };

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    titleRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <Current.Provider value={{ game, best }}>
    <section aria-label={game.name} className={`k-room relative flex min-h-[calc(100svh-4rem)] flex-col ${origin ? 'is-growing' : ''}`} style={{ ...colors(game), ...from, background: game.room, color: game.ink } as CSSProperties}>
      <span aria-hidden="true" className="pointer-events-none absolute text-[color:var(--pattern)] -right-28 -top-28 h-80 w-80 lg:-left-56 lg:right-auto lg:top-auto lg:-bottom-48 lg:h-[46rem] lg:w-[46rem]">
        <CourseRosette name={game.name} className="g-turn h-full w-full" />
      </span>
      <div className="relative mx-auto grid w-full max-w-[1360px] flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[auto_1fr] gap-4 px-3 pb-3 pt-3 sm:px-10 sm:pb-10 lg:grid-cols-[minmax(280px,380px)_minmax(0,1fr)] lg:grid-rows-1 lg:gap-10 lg:pt-8 2xl:max-w-[1600px]">
        <div className="k-late flex flex-col px-2 lg:px-0 lg:py-2">
          <div className="flex items-center justify-between gap-3">
            <button type="button" onClick={onBack} className="k-round -ml-2 flex h-12 items-center gap-2 rounded-full px-2 text-lg font-bold"><ArrowLeft aria-hidden="true" className="h-6 w-6" /> Barcha o'yinlar</button>
            <span className="flex items-center gap-1">
              {best > 0 && <span className="flex items-center gap-1.5 text-lg font-bold tabular-nums lg:hidden"><Trophy aria-hidden="true" className="h-5 w-5" /><span className="sr-only">Rekordingiz, {game.unit}: </span>{best}</span>}
              <button type="button" aria-label="O'yin ovozi" aria-pressed={loud} onClick={toggleSound} className="k-round g-sound">{loud ? <Volume2 className="h-6 w-6" /> : <VolumeX className="h-6 w-6" />}</button>
            </span>
          </div>
          <h1 ref={titleRef} tabIndex={-1} className="mt-1 text-4xl font-extrabold leading-none tracking-[-0.04em] outline-none lg:mt-10 lg:text-[clamp(2.8rem,4.6vw,4.4rem)]">{game.name}</h1>
          <p className="mt-2 text-[17px] font-medium leading-snug lg:mt-5 lg:text-xl lg:leading-relaxed">{game.rule}</p>
          <div className="mt-auto hidden pt-10 lg:block">
            <p className="text-lg font-semibold">Rekordingiz</p>
            {best > 0
              ? <p key={best} className="g-pop origin-left text-xl font-bold"><span className="text-8xl font-extrabold tracking-[-0.04em]">{best}</span> {game.unit}</p>
              : <p className="mt-1 text-3xl font-extrabold tracking-tight">Hali yo'q</p>}
            <button type="button" onClick={(e) => onNext(next.id, e.currentTarget)} className="k-round mt-8 h-14 rounded-full px-7 text-lg font-bold" style={{ background: game.ink, color: game.room }}>Keyingi: {next.name}</button>
          </div>
        </div>

        <div className="k-late g-board relative flex min-h-[440px] min-w-0 flex-col items-center overflow-clip rounded-[1.75rem] p-5 text-[#101B3F] sm:p-9">
          <game.Play save={save} />
        </div>
        <button type="button" onClick={(e) => onNext(next.id, e.currentTarget)} className="k-round h-14 rounded-full text-lg font-bold lg:hidden" style={{ background: game.ink, color: game.room }}>Keyingi: {next.name}</button>
      </div>
    </section>
    </Current.Provider>
  );
}

export function Games() {
  // Tanlangan o'yin manzilda turadi (/games?oyin=math): orqaga tugmasi ishlaydi, havolani ulashsa bo'ladi
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [records, setRecords] = useState(readRecords);
  const [origin, setOrigin] = useState<Origin | null>(null);
  const lobbyScroll = useRef(0);
  const lastGame = useRef('');
  const game = GAMES.find((g) => g.id === params.get('oyin'));

  const open = (id: string, from: Element, replace = false) => {
    const box = from.getBoundingClientRect();
    if (!replace) lobbyScroll.current = window.scrollY;
    setOrigin({ t: box.top - HEADER, r: window.innerWidth - box.right, b: Math.max(0, window.innerHeight - box.bottom), l: box.left });
    setParams({ oyin: id }, { replace });
  };
  const back = () => {
    if (origin) navigate(-1);
    else setParams({}, { replace: true });
  };

  // O'yindan qaytganda devor o'sha joyida ochiladi
  useLayoutEffect(() => {
    if (game) {
      lastGame.current = game.id;
      return;
    }
    if (!lastGame.current) return;
    setOrigin(null);
    window.scrollTo(0, lobbyScroll.current);
    document.getElementById(`game-${lastGame.current}`)?.focus({ preventScroll: true });
  }, [game]);

  const save: Save = (score) => {
    if (!game) return false;
    const best = records[game.id];
    const isRecord = score > 0 && (!best || (game.lower ? score < best : score > best));
    if (isRecord) {
      setRecords((all) => ({ ...all, [game.id]: score }));
      try { localStorage.setItem(game.storageKey, String(score)); } catch { /* saqlab bo'lmadi, shu sahifada ko'rinadi */ }
    }
    return isRecord;
  };

  return (
    <div className="premium" style={{ background: '#101B4D' }}>
      <style>{gameStyles}{demoStyles}</style>
      <Header />
      <main className="min-h-[calc(100svh-4rem)] overflow-clip bg-[#101B4D] text-white">
        {game
          ? <Room key={game.id} game={game} best={records[game.id] ?? 0} origin={origin} save={save} onBack={back} onNext={(id, from) => open(id, from, true)} />
          : <Lobby records={records} onOpen={open} />}
      </main>
    </div>
  );
}
