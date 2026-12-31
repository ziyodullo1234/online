import { CSSProperties, FormEvent, ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import {
  Atom, BookOpen, Brain, Calculator, Code, Globe, Heart, Keyboard, LayoutGrid, Lightbulb, ListOrdered,
  LucideIcon, MousePointerClick, Music, Palette, Rocket, Shuffle, Target, Trophy, Zap,
} from 'lucide-react';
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
.g-star { clip-path: ${STAR}; background: #2443A8; transition: transform .9s ${EASE}, background-color .4s ease; }
.g-pick:hover .g-star { background: #3158CC; transform: rotate(22.5deg); }
.g-pick[aria-pressed='true'] .g-star { background: #F4B942; transform: rotate(180deg) scale(1.1); }
.g-big-star { clip-path: ${STAR}; background: #F4B942; }
.g-button { height: 56px; padding: 0 32px; border-radius: 999px; background: #2443A8; color: #fff; font-size: 18px; font-weight: 700; transition: background-color .3s ease, transform .3s ${EASE}, opacity .3s ease; }
.g-button:hover:not(:disabled) { background: #14235C; }
.g-button:active:not(:disabled) { transform: scale(.96); }
.g-button:disabled { opacity: .45; }
.g-link { min-height: 44px; font-weight: 600; color: #2443A8; text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 4px; }
.g-input { height: 56px; border-radius: 14px; border: 2px solid #8C99B8; background: #fff; text-align: center; font-size: 22px; font-weight: 700; color: #101B3F; }
.g-pad { touch-action: manipulation; user-select: none; -webkit-user-select: none; transition: background-color .15s ease, transform .25s ${EASE}; }
.g-pad:active { transform: scale(.985); }
.g-leaf { position: absolute; top: 0; bottom: 0; width: 50.5%; z-index: 10; pointer-events: none; visibility: hidden; background-size: 96px 96px; }
.g-card { perspective: 700px; }
.g-card-inner { position: relative; display: block; width: 100%; height: 100%; transform-style: preserve-3d; transition: transform .6s ${EASE}; }
.g-card.is-open .g-card-inner { transform: rotateY(180deg); }
.g-face { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; border-radius: 14px; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
.g-face.is-front { transform: rotateY(180deg); }
.g-timebar { transform-origin: left; animation: g-drain linear forwards; }
.g-caret { box-shadow: -2px 0 0 #2443A8; }

@media (prefers-reduced-motion: no-preference) {
  .g-rise { animation: g-rise .8s ${EASE} backwards; }
  .g-star-in { animation: g-star-in 1s ${EASE} backwards; }
  .g-pop { animation: g-pop .5s ${EASE}; }
  .g-shake { animation: g-shake .4s ease; }
  .g-leaf { visibility: visible; }
  .g-leaf.is-left { animation: g-leaf-left 1s ${EASE} .12s both; }
  .g-leaf.is-right { animation: g-leaf-right 1s ${EASE} .12s both; }
  .g-spin-in { animation: g-spin-in 1.1s ${EASE} backwards; }
  .g-spark { animation: g-spark .7s ease-out forwards; }
}
@media (prefers-reduced-motion: reduce) {
  .g-star, .g-card-inner, .g-pad, .g-button { transition: none; }
  .g-spark { display: none; }
}
@keyframes g-drain { to { transform: scaleX(0); } }
@keyframes g-rise { from { opacity: 0; transform: translateY(26px); } }
@keyframes g-star-in { from { opacity: 0; transform: scale(.3) rotate(-90deg); } }
@keyframes g-pop { from { transform: scale(.8); opacity: .3; } }
@keyframes g-shake { 20%, 60% { transform: translateX(-9px); } 40%, 80% { transform: translateX(9px); } }
@keyframes g-leaf-left { to { transform: translateX(-101%); visibility: hidden; } }
@keyframes g-leaf-right { to { transform: translateX(101%); visibility: hidden; } }
@keyframes g-spin-in { from { transform: scale(0) rotate(-200deg); } }
@keyframes g-spark { from { transform: translate(-50%, -50%) scale(.4); opacity: 1; } to { transform: translate(-50%, -160%) scale(1.4) rotate(90deg); opacity: 0; } }
`;

// ---------- Umumiy yordamchilar ----------

/** Yangi rekord bo'lsa true qaytaradi */
type Save = (score: number) => boolean;
interface PlayProps { save: Save }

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
    setLeft(seconds);
    if (!running) return;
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

function Intro({ icon: Icon, onStart, children }: { icon: LucideIcon; onStart: () => void; children: ReactNode }) {
  return (
    <Body>
      <Icon aria-hidden="true" className="h-16 w-16 text-[#2443A8]" strokeWidth={1.5} />
      <p className="mb-8 mt-6 max-w-md text-xl leading-relaxed text-[#56617F]">{children}</p>
      <button type="button" onClick={onStart} className="g-button">O'yinni boshlash</button>
    </Body>
  );
}

function Result({ value, unit, record, children, onAgain }: { value: number; unit: string; record: boolean; children?: ReactNode; onAgain: () => void }) {
  const [shown, setShown] = useState(0);
  // Tez bosayotgan odam natijani ko'rmay qayta boshlab yubormasin
  const [ready, setReady] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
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
  }, [value]);

  return (
    <Body>
      <div className="relative flex h-52 w-52 items-center justify-center text-[#101B3F]">
        <span aria-hidden="true" className="g-big-star g-spin-in absolute inset-0" />
        <span className="relative" aria-hidden="true">
          <span className="block text-6xl font-extrabold leading-none tracking-tight tabular-nums">{shown}</span>
          <span className="mt-1 block font-semibold">{unit}</span>
        </span>
        <span className="sr-only">{value} {unit}</span>
      </div>
      <h3 ref={titleRef} tabIndex={-1} className="mt-6 text-3xl font-extrabold tracking-tight outline-none">{record ? 'Yangi rekord!' : "O'yin tugadi"}</h3>
      {children && <p className="mt-2 max-w-md text-lg text-[#56617F]">{children}</p>}
      <button type="button" disabled={!ready} onClick={onAgain} className="g-button mt-7">Yana o'ynash</button>
    </Body>
  );
}

/** Javoblar yo'li: har bir savol bitta yulduzcha */
function Trail({ total, results }: { total: number; results: boolean[] }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="img" aria-label={`${total} ta savoldan ${results.length} tasi o'tdi, ${results.filter(Boolean).length} ta to'g'ri`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={`${i}-${i < results.length}`} className={`h-5 w-5 ${i < results.length ? 'g-pop' : ''}`} style={{ clipPath: STAR, background: i >= results.length ? '#CBD6EA' : results[i] ? '#17A3A0' : '#D6453D' }} />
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

function TypingTest({ save }: PlayProps) {
  const [phase, setPhase] = useState<'intro' | 'play' | 'done'>('intro');
  const [text, setText] = useState(() => pickOther(TYPING_TEXTS));
  const [typed, setTyped] = useState('');
  const [result, setResult] = useState({ wpm: 0, accuracy: 0, record: false });
  const startedAt = useRef(0);
  const running = phase === 'play' && typed.length > 0;

  const finish = (value: string) => {
    const minutes = Math.max(1, performance.now() - startedAt.current) / 60000;
    const target = text.split(' ');
    const words = value.trim().split(/\s+/).filter((word, i) => word === target[i]).length;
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
      <Hud time={{ left, total: 30, running }}>{running ? '' : 'Yozishni boshlang'}</Hud>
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
  const index = results.length;
  const score = results.filter(Boolean).length * 10;

  const next = (correct: boolean) => {
    const all = [...results, correct];
    setResults(all);
    setAnswer('');
    if (all.length === sums.length) {
      setRecord(save(all.filter(Boolean).length * 10));
      setPhase('done');
    }
  };
  const left = useCountdown(15, phase === 'play', () => next(false), index);
  const start = () => { setSums(makeSums()); setResults([]); setAnswer(''); setPhase('play'); };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (answer.trim()) next(Number(answer) === sums[index].answer);
  };

  if (phase === 'intro') return <Intro icon={Calculator} onStart={start}>Javobni yozib, Enter tugmasini bosing. Vaqt tugasa, keyingi savolga o'tiladi.</Intro>;
  if (phase === 'done') {
    const grade = score >= 80 ? "A'lo natija" : score >= 60 ? 'Yaxshi natija' : score >= 40 ? 'Qoniqarli natija' : "Mashq qilsangiz, tezlashasiz";
    return <Result value={score} unit="ball" record={record} onAgain={start}>{grade}: 10 ta savoldan {score / 10} tasi to'g'ri.</Result>;
  }
  return (
    <>
      <Hud time={{ left, total: 15, running: true, round: index }}><Trail total={10} results={results} /></Hud>
      <Body>
        <p key={index} className="g-rise text-[clamp(3.5rem,9vw,7rem)] font-extrabold leading-none tracking-tight tabular-nums" aria-live="polite">{sums[index].text}</p>
        <form onSubmit={submit} className="mt-10 flex gap-3">
          <input autoFocus inputMode="numeric" autoComplete="off" aria-label="Javob" value={answer} onChange={(e) => setAnswer(e.target.value.replace(/\D/g, '').slice(0, 4))} className="g-input w-32" />
          <button type="submit" disabled={!answer} className="g-button">Javob berish</button>
        </form>
        <button type="button" onClick={() => next(false)} className="g-link mt-3">O'tkazib yuborish</button>
      </Body>
    </>
  );
}

// ---------- 3. Xotira ----------

const MEMORY_ITEMS: { name: string; icon: LucideIcon; bg: string }[] = [
  { name: 'Raketa', icon: Rocket, bg: '#FCE5B2' },
  { name: 'Atom', icon: Atom, bg: '#C9EDEB' },
  { name: 'Kitob', icon: BookOpen, bg: '#D3E0FB' },
  { name: 'Kod', icon: Code, bg: '#E4DAF8' },
  { name: 'Globus', icon: Globe, bg: '#D2EBCB' },
  { name: 'Lampochka', icon: Lightbulb, bg: '#FFF0A8' },
  { name: 'Nota', icon: Music, bg: '#FBD5E3' },
  { name: 'Kubok', icon: Trophy, bg: '#FFD9BF' },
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
      after(850, () => setOpen([]));
      return;
    }
    const all = [...matched, deck[i]];
    setMatched(all);
    setOpen([]);
    if (all.length === MEMORY_ITEMS.length) after(900, () => setDone({ record: save(total) }));
  };

  if (done) return <Result value={moves} unit="harakat" record={done.record} onAgain={start}>Barcha 8 ta juftlikni topdingiz.</Result>;
  return (
    <>
      <Hud>{matched.length} / 8 juftlik, {moves} ta harakat</Hud>
      <Body>
        <div key={round} className="grid w-full max-w-[380px] grid-cols-4 gap-2.5 sm:gap-3">
          {deck.map((id, i) => {
            const item = MEMORY_ITEMS[id];
            const found = matched.includes(id);
            const shown = found || open.includes(i);
            return (
              <button key={i} type="button" onClick={() => flip(i)} aria-label={shown ? `${item.name}${found ? ', topildi' : ''}` : `${i + 1}-karta, yopiq`} className={`g-card g-rise aspect-square rounded-[14px] ${shown ? 'is-open' : ''}`} style={{ animationDelay: `${0.35 + i * 0.025}s` }}>
                <span className="g-card-inner">
                  <span className="g-face bg-[#14235C]" style={{ backgroundImage: tiles('#2443A8', '#14235C'), backgroundSize: '100% 100%' }} />
                  <span className="g-face is-front" style={{ background: item.bg }}>
                    <item.icon className={`h-9 w-9 text-[#14235C] sm:h-11 sm:w-11 ${found ? 'g-pop' : ''}`} strokeWidth={1.75} />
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
      setResult({ ms, record: save(ms) });
      setPhase('done');
    } else if (phase === 'waiting') {
      clear();
      setPhase('early');
    } else start();
  };

  if (phase === 'done') return <Result value={result.ms} unit="millisekund" record={result.record} onAgain={start} />;
  const look = {
    idle: ['bg-[#E3EAF6] text-[#101B3F]', 'Boshlash uchun bosing', "Keyin maydon yashil bo'lishini kuting"],
    waiting: ['bg-[#F4B942] text-[#101B3F]', 'Kuting', "Yashil bo'lishi bilan bosing"],
    ready: ['bg-[#0B7F55] text-white', 'Bosing!', ''],
    early: ['bg-[#FBDAD7] text-[#7D1610]', 'Shoshildingiz', "Yashil rangni kutish kerak edi. Qayta urinish uchun bosing"],
  }[phase];
  return (
    <button
      type="button"
      onPointerDown={(e) => { if (e.button === 0) press(); }}
      onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); press(); } }}
      className={`g-pad flex w-full flex-1 flex-col items-center justify-center rounded-2xl px-6 ${look[0]}`}
    >
      <span aria-live="assertive">
        <span key={phase} className={`block text-[clamp(2.25rem,6vw,4.5rem)] font-extrabold leading-tight tracking-tight ${phase === 'early' ? 'g-shake' : ''}`}>{look[1]}</span>
        <span className="mt-2 block text-lg">{look[2]}</span>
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
  const low = Math.max(1, ...guesses.filter((g) => g < secret).map((g) => g + 1));
  const high = Math.min(100, ...guesses.filter((g) => g > secret).map((g) => g - 1));
  const last = guesses[guesses.length - 1];

  const start = () => { setSecret(random(100) + 1); setGuesses([]); setValue(''); setError(''); setDone(null); };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const guess = Number(value);
    if (!value || guess < 1 || guess > 100) { setError('1 dan 100 gacha son yozing.'); return; }
    const all = [...guesses, guess];
    setGuesses(all);
    setValue('');
    setError('');
    if (guess === secret) setDone({ record: save(all.length) });
  };

  if (done) return <Result value={guesses.length} unit="urinish" record={done.record} onAgain={start}>Yashiringan son {secret} edi.</Result>;
  return (
    <>
      <Hud>{guesses.length} ta urinish</Hud>
      <Body>
        <p key={guesses.length} className="g-pop text-[clamp(2.25rem,5vw,3.75rem)] font-extrabold leading-tight tracking-tight" aria-live="polite">
          {last === undefined ? 'Son yashirildi' : last < secret ? `${last} dan katta` : `${last} dan kichik`}
        </p>
        <div className="mt-10 w-full max-w-xl" aria-hidden="true">
          <div className="relative h-5 overflow-hidden rounded-full bg-[#E3EAF6]">
            <span className="absolute inset-y-0 left-0 w-full origin-left bg-[#17A3A0]" style={{ transform: `translateX(${low - 1}%) scaleX(${(high - low + 1) / 100})`, transition: `transform .8s ${EASE}` }} />
          </div>
        </div>
        <p className="mt-3 text-lg text-[#56617F]">Son {low} va {high} oralig'ida</p>
        <form onSubmit={submit} noValidate className="mt-8 flex gap-3">
          <input autoFocus inputMode="numeric" autoComplete="off" aria-label="Taxminingiz" aria-invalid={!!error} aria-describedby="guess-error" value={value} onChange={(e) => setValue(e.target.value.replace(/\D/g, '').slice(0, 3))} className="g-input w-28" />
          <button type="submit" className="g-button">Tekshirish</button>
        </form>
        <p id="guess-error" role="alert" className="mt-3 min-h-6 font-semibold text-[#B3261E]">{error}</p>
      </Body>
    </>
  );
}

// ---------- 6. So'z topish ----------

const WORDS = ['DASTURLASH', 'REAKSIYA', 'KOMPYUTER', 'PROTSESSOR', 'MONITOR', 'KLAVIATURA', 'INTERNET', 'TEXNOLOGIYA'];
const newWord = (previous?: string) => {
  const word = pickOther(WORDS, previous);
  let letters = shuffle([...word]);
  while (letters.join('') === word) letters = shuffle([...word]);
  return { word, letters };
};

function WordScramble({ save }: PlayProps) {
  const [{ word, letters }, setRound] = useState(newWord);
  const [guess, setGuess] = useState('');
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState<'' | 'right' | 'wrong'>('');
  const { after } = useTimers();

  // Yozilgan harflarga mos plitkalar "ishlatilgan" bo'lib ko'rinadi
  const remaining = [...guess];
  const used = letters.map((letter) => {
    const at = remaining.indexOf(letter);
    if (at < 0) return false;
    remaining.splice(at, 1);
    return true;
  });
  const change = (value: string) => { if (status !== 'right') { setGuess(value); setStatus(''); } };
  const nextWord = () => { setRound(newWord(word)); setGuess(''); setStatus(''); };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!guess || status === 'right') return;
    if (guess !== word) { setStatus('wrong'); return; }
    setStatus('right');
    setScore(score + 10);
    save(score + 10);
    after(1100, nextWord);
  };

  return (
    <>
      <Hud>{score} ball</Hud>
      <Body>
        <div key={word} className="flex max-w-2xl flex-wrap justify-center gap-2" role="group" aria-label="Aralashgan harflar">
          {letters.map((letter, i) => (
            <button key={i} type="button" disabled={used[i] || status === 'right'} onClick={() => change(guess + letter)} className="g-rise h-14 w-12 rounded-xl text-2xl font-extrabold transition-colors duration-300 sm:h-16 sm:w-14" style={{ animationDelay: `${i * 0.04}s`, background: status === 'right' ? '#17A3A0' : used[i] ? '#E3EAF6' : '#14235C', color: status === 'right' ? '#0A1236' : used[i] ? '#6B7591' : '#fff' }}>
              {letter}
            </button>
          ))}
        </div>
        <form onSubmit={submit} className="mt-8 flex w-full max-w-lg flex-col gap-3 sm:flex-row">
          <input autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-label="Topgan so'zingiz" placeholder="So'zni yig'ing" value={guess} onChange={(e) => change(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 14))} className={`g-input min-w-0 shrink-0 placeholder:font-medium placeholder:text-[#6B7591] sm:flex-1 ${status === 'wrong' ? 'g-shake border-[#D6453D]!' : ''}`} />
          <button type="submit" disabled={!guess || status === 'right'} className="g-button">Tekshirish</button>
        </form>
        <p aria-live="polite" className={`mt-4 min-h-7 text-lg font-bold ${status === 'wrong' ? 'text-[#B3261E]' : 'text-[#0B6B68]'}`}>
          {status === 'right' ? "To'g'ri, 10 ball qo'shildi" : status === 'wrong' ? "Bu so'z emas, yana urinib ko'ring" : ''}
        </p>
        <div className="flex gap-6">
          <button type="button" onClick={() => change(guess.slice(0, -1))} disabled={!guess || status === 'right'} className="g-link disabled:opacity-50">Harfni o'chirish</button>
          <button type="button" onClick={nextWord} disabled={status === 'right'} className="g-link disabled:opacity-50">Boshqa so'z</button>
        </div>
      </Body>
    </>
  );
}

// ---------- 7. Mantiq ----------

const STATEMENTS = [
  { text: "Dasturlash tillari kompyuterga tushunarli tilda buyruq berish imkonini beradi.", answer: true },
  { text: 'JavaScript faqat frontend uchun ishlatiladi.', answer: false },
  { text: 'Python dasturlash tili 1991 yilda yaratilgan.', answer: true },
  { text: 'HTML dasturlash tili hisoblanadi.', answer: false },
  { text: 'React.js Facebook tomonidan yaratilgan.', answer: true },
  { text: "CSS yordamida ma'lumotlar bazasi boshqariladi.", answer: false },
];

function TrueFalseQuiz({ save }: PlayProps) {
  const [questions, setQuestions] = useState(() => shuffle(STATEMENTS));
  const [results, setResults] = useState<boolean[]>([]);
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState<{ record: boolean } | null>(null);
  const { after } = useTimers();
  const answered = results.length > index;
  const right = results.filter(Boolean).length;

  const start = () => { setQuestions(shuffle(STATEMENTS)); setResults([]); setIndex(0); setDone(null); };
  const answer = (value: boolean) => {
    if (answered) return;
    const all = [...results, value === questions[index].answer];
    setResults(all);
    after(1300, () => {
      if (all.length < questions.length) setIndex(all.length);
      else setDone({ record: save(all.filter(Boolean).length * 10) });
    });
  };

  if (done) return <Result value={right * 10} unit="ball" record={done.record} onAgain={start}>{questions.length} ta savoldan {right} tasi to'g'ri.</Result>;
  const { text, answer: truth } = questions[index];
  return (
    <>
      <Hud><Trail total={questions.length} results={results} /></Hud>
      <Body>
        <p key={index} className="g-rise flex min-h-[4.2em] max-w-2xl items-center text-[clamp(1.6rem,3.4vw,2.6rem)] font-bold leading-snug tracking-tight" aria-live="polite">{text}</p>
        <p aria-live="assertive" className={`mt-3 min-h-8 text-xl font-bold ${results[index] ? 'text-[#0B6B68]' : 'text-[#B3261E]'}`}>
          {answered && (results[index] ? 'Topdingiz' : `Aslida bu ${truth ? "to'g'ri" : "noto'g'ri"}`)}
        </p>
        <div className="mt-5 grid w-full max-w-xl grid-cols-2 gap-3">
          {[true, false].map((value) => (
            <button key={String(value)} type="button" aria-disabled={answered} onClick={() => answer(value)} className="g-pad h-20 rounded-2xl text-xl font-extrabold" style={{ background: answered && value === truth ? '#17A3A0' : '#E3EAF6', color: answered && value === truth ? '#0A1236' : '#101B3F' }}>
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
        className="g-pad relative mt-4 flex min-h-[300px] w-full flex-1 flex-col items-center justify-center overflow-hidden rounded-2xl bg-[#2443A8] text-white"
      >
        {sparks.map((s) => <span key={s.id} aria-hidden="true" className="g-spark g-big-star absolute h-16 w-16" style={{ left: s.x, top: s.y }} />)}
        <span className="relative text-[clamp(6rem,15vw,11rem)] font-extrabold leading-none tracking-tighter tabular-nums">{clicks}</span>
        <span className="relative text-xl font-semibold">Bosing!</span>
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
          {score} ball
        </span>
      </Hud>
      <Body>
        <div key={turn} className={wrong ? 'g-shake' : 'g-pop'}>
          <p className="text-[clamp(3.5rem,10vw,8rem)] font-extrabold leading-none tracking-tight" style={{ color: round.ink.hex }}>{round.word}</p>
        </div>
        <div className="mt-10 flex w-full max-w-2xl flex-wrap justify-center gap-3">
          {round.options.map((o) => (
            <button key={o.name} type="button" onClick={() => answer(o.name)} className="g-pad h-16 min-w-[30%] flex-1 rounded-2xl bg-[#E3EAF6] px-3 text-lg font-bold hover:bg-[#CBD6EA]">{o.name}</button>
          ))}
        </div>
      </Body>
    </>
  );
}

// ---------- 10. Ketma-ketlik ----------

const PADS = [
  { name: 'Qizil', dim: '#8E2F33', lit: '#FF6B5E', corner: '50% 14px 14px 14px' },
  { name: 'Zafar', dim: '#8F6A1D', lit: '#FFD15C', corner: '14px 50% 14px 14px' },
  { name: 'Feruza', dim: '#0F6361', lit: '#43E6E0', corner: '14px 14px 14px 50%' },
  { name: "Ko'k", dim: '#2443A8', lit: '#8FB0FF', corner: '14px 14px 50% 14px' },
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
      after(800 + i * 700, () => setLit(pad));
      after(1200 + i * 700, () => setLit(null));
    });
    after(1200 + (list.length - 1) * 700, () => setPhase('input'));
  };
  const start = () => show([random(4)]);
  const press = (pad: number) => {
    if (phase !== 'input') return;
    if (pad !== sequence[step]) {
      setRecord(save(sequence.length - 1));
      setPhase('done');
      return;
    }
    clear();
    setLit(pad);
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
      <Hud>{sequence.length}-daraja</Hud>
      <Body>
        <p aria-live="polite" className="mb-6 text-2xl font-bold">{phase === 'showing' ? 'Kuzating' : 'Endi siz takrorlang'}</p>
        <div className="grid aspect-square w-full max-w-[340px] grid-cols-2 gap-3">
          {PADS.map((pad, i) => (
            <button key={pad.name} type="button" aria-label={pad.name} aria-disabled={phase !== 'input'} onClick={() => press(i)} className="g-pad" style={{ borderRadius: pad.corner, background: lit === i ? pad.lit : pad.dim, transform: lit === i ? 'scale(1.05)' : undefined }} />
          ))}
        </div>
      </Body>
    </>
  );
}

// ---------- Sahifa ----------

interface Game {
  id: string;
  name: string;
  icon: LucideIcon;
  rule: string;
  storageKey: string;
  unit: string;
  /** Kichik natija yaxshiroq (vaqt, urinishlar) */
  lower?: boolean;
  Play: (props: PlayProps) => ReactNode;
}

const GAMES: Game[] = [
  { id: 'typing', name: 'Tez yozish', icon: Keyboard, rule: 'Berilgan matnni 30 soniyada tez va xatosiz yozing.', storageKey: 'bestWpm', unit: "so'z/daqiqa", Play: TypingTest },
  { id: 'math', name: 'Matematika', icon: Calculator, rule: "10 ta misol, har biriga 15 soniya. To'g'ri javob 10 ball.", storageKey: 'bestMathScore', unit: 'ball', Play: MathQuiz },
  { id: 'memory', name: 'Xotira', icon: LayoutGrid, rule: "Bir xil rasmli kartalarni juft qilib toping. Harakat qancha kam bo'lsa, shuncha yaxshi.", storageKey: 'bestMemoryMoves', unit: 'harakat', lower: true, Play: MemoryGame },
  { id: 'reaction', name: 'Reaksiya', icon: Zap, rule: "Maydon yashil bo'lgan zahoti bosing.", storageKey: 'bestReactionTime', unit: 'ms', lower: true, Play: ReactionGame },
  { id: 'guess', name: 'Son topish', icon: Target, rule: '1 dan 100 gacha yashiringan sonni eng kam urinishda toping.', storageKey: 'bestGuessAttempts', unit: 'urinish', lower: true, Play: GuessGame },
  { id: 'scramble', name: "So'z topish", icon: Shuffle, rule: "Aralashib ketgan harflardan so'z yig'ing. Harflarni bosing yoki klaviaturada yozing.", storageKey: 'bestScrambleScore', unit: 'ball', Play: WordScramble },
  { id: 'quiz', name: 'Mantiq', icon: Brain, rule: "Gapni o'qing va u to'g'ri yoki noto'g'ri ekanini ayting.", storageKey: 'bestQuizScore', unit: 'ball', Play: TrueFalseQuiz },
  { id: 'clicker', name: 'Klik tezligi', icon: MousePointerClick, rule: '10 soniyada necha marta bosa olasiz?', storageKey: 'bestClickCount', unit: 'marta', Play: ClickCounter },
  { id: 'stroop', name: "Rang va so'z", icon: Palette, rule: "Harflarning rangini tanlang. 45 soniya va 3 ta jon bor.", storageKey: 'bestStroopScore', unit: 'ball', Play: StroopTest },
  { id: 'sequence', name: 'Ketma-ketlik', icon: ListOrdered, rule: 'Ranglar yonish tartibini eslab qoling va takrorlang.', storageKey: 'bestSequenceLevel', unit: 'daraja', Play: SequenceMemory },
];

const readRecords = () => {
  const records: Record<string, number> = {};
  try {
    GAMES.forEach((g) => { records[g.id] = Number(localStorage.getItem(g.storageKey)) || 0; });
  } catch { /* brauzer xotirasi yopiq bo'lsa, rekordlarsiz ishlayveradi */ }
  return records;
};

export function Games() {
  const [activeId, setActiveId] = useState('typing');
  const [records, setRecords] = useState(readRecords);
  const game = GAMES.find((g) => g.id === activeId)!;
  const best = records[game.id] ?? 0;

  const save: Save = (score) => {
    const isRecord = score > 0 && (!best || (game.lower ? score < best : score > best));
    if (isRecord) {
      setRecords((all) => ({ ...all, [game.id]: score }));
      try { localStorage.setItem(game.storageKey, String(score)); } catch { /* saqlab bo'lmadi, shu sahifada ko'rinadi */ }
    }
    return isRecord;
  };

  const leaf: CSSProperties = { backgroundColor: '#14235C', backgroundImage: tiles('#2443A8', '#14235C') };

  return (
    <div className="premium">
      <style>{gameStyles}</style>
      <Header />
      <main className="min-h-[calc(100vh-4rem)] overflow-clip bg-[#101B4D] text-white">
        <div className="mx-auto max-w-[1360px] px-5 pb-16 pt-10 sm:px-10 lg:pt-12">
          <div className="flex flex-col gap-x-16 gap-y-3 lg:flex-row lg:items-end lg:justify-between">
            <h1 className="g-rise text-[clamp(2.75rem,6vw,5.5rem)] font-extrabold leading-none tracking-[-0.04em]">Aqliy o'yinlar</h1>
            <p className="g-rise max-w-sm text-lg text-[#C9D5F2]" style={{ animationDelay: '.1s' }}>Darslar orasida miyangizni mashq qildiring. Rekordlaringiz shu brauzerda saqlanadi.</p>
          </div>

          <div role="group" aria-label="O'yin tanlash" className="mt-9 grid grid-cols-5 gap-x-1 gap-y-4 lg:grid-cols-10">
            {GAMES.map((g, i) => {
              const active = g.id === activeId;
              return (
                <button key={g.id} type="button" aria-pressed={active} onClick={() => setActiveId(g.id)} className="g-pick flex flex-col items-center rounded-xl pb-1 pt-1.5">
                  <span className="g-star-in relative flex h-[60px] w-[60px] items-center justify-center sm:h-20 sm:w-20 lg:h-[92px] lg:w-[92px]" style={{ animationDelay: `${0.15 + i * 0.05}s` }}>
                    <span className="g-star absolute inset-0" />
                    <g.icon aria-hidden="true" className={`relative h-6 w-6 transition-colors duration-300 sm:h-8 sm:w-8 ${active ? 'text-[#101B3F]' : 'text-white'}`} strokeWidth={1.9} />
                  </span>
                  <span className={`mt-2.5 text-xs font-semibold leading-tight transition-colors duration-300 sm:text-sm xl:text-[15px] ${active ? 'text-[#F4B942]' : 'text-[#D5DFF7]'}`}>{g.name}</span>
                </button>
              );
            })}
          </div>

          <section aria-label={game.name} className="mt-8 grid overflow-clip rounded-3xl lg:grid-cols-[320px_1fr]">
            <div className="flex flex-col justify-between gap-5 bg-[#2443A8] p-6 sm:p-9">
              <div key={game.id} className="g-rise">
                <h2 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{game.name}</h2>
                <p className="mt-3 text-lg leading-relaxed text-[#E3EAF6]">{game.rule}</p>
              </div>
              <p className="flex items-baseline gap-2 lg:block">
                <span className="text-[#E3EAF6] lg:block">Rekordingiz</span>
                {best > 0
                  ? <span key={`${game.id}-${best}`} className="g-pop inline-block font-semibold text-[#F4B942]"><span className="text-3xl font-extrabold tabular-nums lg:text-5xl">{best}</span> {game.unit}</span>
                  : <span className="text-xl font-bold">hali yo'q</span>}
              </p>
            </div>
            <div key={game.id} className="relative flex min-h-[420px] min-w-0 flex-col items-center overflow-clip lg:min-h-[500px] bg-white p-5 text-[#101B3F] sm:p-9">
              <game.Play save={save} />
              <span aria-hidden="true" className="g-leaf is-left left-0" style={{ ...leaf, backgroundPosition: 'right center' }} />
              <span aria-hidden="true" className="g-leaf is-right right-0" style={{ ...leaf, backgroundPosition: 'left center' }} />
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
