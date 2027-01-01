import { CSSProperties, ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import {
  ArrowLeft, Atom, BookOpen, Calculator, Check, Code, Delete, Globe, Keyboard, LayoutGrid, Lightbulb, ListOrdered,
  LucideIcon, Music, Rocket, Shuffle, Trophy, Volume2, VolumeX,
} from 'lucide-react';
import { CourseRosette } from '../components/CourseRosette';
import { Header } from '../components/Header';
import {
  Body, Current, EASE, gameStyles, Hud, Intro, isSoundOn, keepFocus, normalize, pickOther, play, PlayProps, random, Result, Save, setSoundOn,
  shuffle, sound, STAR, tiles, Trail, useCountdown, useKeys, useTimers,
} from '../games/kit';
import { LampGame, LOGIC_ICONS, logicStyles, MergeGame, RobotGame, SeriesGame, SudokuGame } from '../games/logic';
import { useAuth } from '../context/AuthContext';
import { readGuestRecords, saveGuestRecord } from '../lib/records';
import '../styles/premium.css';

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

// ---------- 4. So'z topish ----------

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

// ---------- 5. Ketma-ketlik ----------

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
.k-letters { display: flex; gap: 1.4cqw; }
.k-letters span { display: flex; align-items: center; justify-content: center; width: min(13cqw, 34cqh); aspect-ratio: .86; border-radius: 18%; background: #F4F7FB; color: #101B3F; font-size: min(8.5cqw, 22cqh); letter-spacing: 0; transform: translate(calc(var(--to) * (100% + 1.4cqw)), var(--lift)) rotate(var(--tilt)); }
.k-star { clip-path: ${STAR}; }
.k-robot { display: grid; grid-template-columns: repeat(5, 1fr); gap: 1.6cqw; width: min(78cqw, 150cqh); position: relative; }
.k-robot span { aspect-ratio: 1; border-radius: 18%; background: rgba(255,255,255,.18); }
.k-robot .is-goal { background: #F4B942; clip-path: ${STAR}; }
.k-robot .is-bot { position: absolute; left: 0; top: 0; width: calc((100% - 6.4cqw) / 5); display: flex; align-items: center; justify-content: center; background: #fff; color: #7A35DB; clip-path: ${STAR}; border-radius: 0; }
.k-robot svg { width: 62%; height: 62%; }
.k-merge { position: relative; width: min(76cqw, 120cqh); height: min(34cqw, 54cqh); font-size: min(17cqw, 27cqh); }
.k-merge span { position: absolute; top: 0; width: min(34cqw, 54cqh); height: 100%; display: flex; align-items: center; justify-content: center; border-radius: 18%; background: #2443A8; color: #fff; }
.k-merge span:nth-child(1) { left: 0; }
.k-merge span:nth-child(2) { right: 0; }
.k-merge span:nth-child(3) { right: 0; background: #F4B942; color: #101B3F; opacity: 0; }
.k-sudoku { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2.4cqw; width: min(80cqw, 60cqh); font-size: min(15cqw, 11cqh); }
.k-sudoku span { display: flex; align-items: center; justify-content: center; aspect-ratio: 1; border-radius: 20%; background: #fff; color: #101B3F; }
.k-sudoku .is-blank { background: #101B4D; color: #fff; }
.k-lights { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3cqmin; width: min(84cqh, 72cqw); }
.k-lights span { aspect-ratio: 1; clip-path: ${STAR}; background: #0A3F33; }
.k-lights .is-lit { background: #F4B942; }
.k-series { display: flex; align-items: center; gap: 4.5cqw; font-size: min(32cqh, 11.5cqw); }
.k-series span:last-child { position: relative; display: flex; align-items: center; justify-content: center; width: 2em; aspect-ratio: 1; color: #101B3F; }
.k-series i { position: absolute; inset: 0; clip-path: ${STAR}; background: #F4B942; }
.k-series b { position: relative; font-weight: inherit; }
.k-series b + b { position: absolute; opacity: 0; }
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
  .is-live .k-letters span { animation: k-sort 2.8s ${EASE}; }
  .is-live .k-robot .is-bot { animation: k-walk 2.8s ${EASE}; }
  .is-live .k-merge span:nth-child(1) { animation: k-slide 2.8s ${EASE}; }
  .is-live .k-merge span:nth-child(3) { animation: k-four 2.8s ${EASE}; }
  .is-live .k-sudoku .is-blank b { animation: k-digit 2.8s ${EASE}; }
  .is-live .k-lights .is-late { animation: k-light 2.8s ease; }
  .is-live .k-series b:nth-of-type(1) { animation: k-hide 2.8s ease; }
  .is-live .k-series b + b { animation: k-show 2.8s ease; }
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
@keyframes k-sort { 30%, 80% { transform: none; } }
@keyframes k-walk { 0%, 8% { transform: none; } 22%, 30% { transform: translateX(calc(100% + 1.6cqw)); } 44%, 52% { transform: translateX(calc(200% + 3.2cqw)); } 66%, 74% { transform: translateX(calc(300% + 4.8cqw)); } 88%, 96% { transform: translateX(calc(400% + 6.4cqw)) scale(1.15); } }
@keyframes k-slide { 0%, 15% { transform: none; } 40%, 85% { transform: translateX(min(42cqw, 66cqh)); } 100% { transform: none; } }
@keyframes k-four { 0%, 34% { opacity: 0; transform: scale(.7); } 46% { opacity: 1; transform: scale(1.14); } 54%, 85% { opacity: 1; transform: none; } 95%, 100% { opacity: 0; } }
@keyframes k-digit { 0% { opacity: 1; } 8%, 35% { opacity: 0; transform: scale(0); } 55%, 100% { opacity: 1; transform: none; } }
@keyframes k-light { 0%, 30% { background: #0A3F33; } 40%, 85% { background: #F4B942; transform: rotate(45deg); } 100% { background: #0A3F33; transform: none; } }
@keyframes k-hide { 0%, 35% { opacity: 1; } 42%, 88% { opacity: 0; } 96% { opacity: 1; } }
@keyframes k-show { 0%, 35% { opacity: 0; } 42%, 88% { opacity: 1; } 96% { opacity: 0; } }
@keyframes k-pad { 0%, 24%, 100% { background: var(--dim); transform: none; } 6%, 16% { background: var(--lit); transform: scale(1.07); } }
`;

const order = (n: number) => ({ '--n': n }) as CSSProperties;
// So'z aralash turadi: har bir harf o'z o'rnidan necha katak surilgani
const LETTERS: [string, number, string, string][] = [['K', 3, '-9%', '-8deg'], ['O', 1, '12%', '6deg'], ['D', -2, '-4%', '9deg'], ['L', 2, '9%', '-5deg'], ['A', -3, '-11%', '7deg'], ['R', -1, '5%', '-9deg']];
const CARD_BACK = tiles('#2443A8', '#14235C');

const DEMOS: Record<string, ReactNode> = {
  robot: <div className="k-robot">{[0, 1, 2, 3].map((n) => <span key={n} />)}<span className="is-goal" /><span className="is-bot"><ArrowLeft className="rotate-180" strokeWidth={3.4} /></span></div>,
  merge: <div className="k-merge"><span>2</span><span>2</span><span>4</span></div>,
  sudoku: <div className="k-sudoku">{[5, 1, 3, 4, 6, 2, 1, 3, 5, 2, 4, 6].map((n, i) => <span key={i} className={i === 4 ? 'is-blank' : ''}><b>{n}</b></span>)}</div>,
  lights: <div className="k-lights">{[1, 0, 1, 0, 0, 0, 1, 0, 1].map((on, i) => <span key={i} className={on ? 'is-lit' : 'is-late'} />)}</div>,
  series: <p className="k-series"><span>2</span><span>4</span><span>8</span><span>16</span><span><i /><b>?</b><b>32</b></span></p>,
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
  scramble: <div className="k-letters">{LETTERS.map(([c, to, lift, tilt]) => <span key={c} style={{ '--to': to, '--lift': lift, '--tilt': tilt } as CSSProperties}>{c}</span>)}</div>,
  sequence: <div className="k-pads">{PADS.map((p, i) => <span key={p.name} style={{ '--n': [0, 2, 3, 1][i], '--dim': p.dim, '--lit': p.lit, background: p.dim, borderRadius: p.corner } as CSSProperties} />)}</div>,
};

// ---------- Sahifa ----------

export interface Game {
  id: string;
  name: string;
  icon: LucideIcon;
  rule: string;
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
  { id: 'robot', name: "Robot yo'li", icon: LOGIC_ICONS.robot, room: '#7A35DB', ink: '#FFFFFF', size: 'wide', rule: "Robotga buyruqlar yozib, uni yulduzga olib boring. 10 ta bosqich bor.", unit: 'bosqich', Play: RobotGame },
  { id: 'merge', name: '2048', icon: LOGIC_ICONS.merge, room: '#C9D8FA', ink: '#101B3F', rule: "Bir xil sonlarni qo'shib, 2048 ni yig'ing.", unit: 'ochko', Play: MergeGame },
  { id: 'sudoku', name: 'Sudoku', icon: LOGIC_ICONS.sudoku, room: '#FF8F6B', ink: '#101B3F', size: 'tall', rule: '6 ga 6 maydonni takrorsiz sonlar bilan tez to\'ldiring.', unit: 'soniya', lower: true, Play: SudokuGame },
  { id: 'lights', name: 'Chiroqlar', icon: LOGIC_ICONS.lights, room: '#0B7F55', ink: '#FFFFFF', rule: "Yulduzni bossangiz, u va yonidagilari yonadi yoki o'chadi. Hammasini yoqing.", unit: 'bosqich', Play: LampGame },
  { id: 'series', name: 'Sonlar qatori', icon: LOGIC_ICONS.series, room: '#F4F7FB', ink: '#101B3F', size: 'wide', rule: 'Qatorning qoidasini toping va keyingi sonni tanlang.', unit: 'ball', Play: SeriesGame },
  { id: 'typing', name: 'Tez yozish', icon: Keyboard, room: '#2F55C8', ink: '#FFFFFF', size: 'wide', rule: 'Berilgan matnni 30 soniyada tez va xatosiz yozing.', unit: "so'z/daqiqa", Play: TypingTest },
  { id: 'math', name: 'Matematika', icon: Calculator, room: '#F4B942', ink: '#101B3F', rule: "10 ta misol, har biriga 15 soniya. To'g'ri javob 10 ball.", unit: 'ball', Play: MathQuiz },
  { id: 'memory', name: 'Xotira', icon: LayoutGrid, room: '#1FB5B1', ink: '#0A1236', size: 'tall', rule: "Bir xil rasmli kartalarni juft qilib toping. Harakat qancha kam bo'lsa, shuncha yaxshi.", unit: 'harakat', lower: true, Play: MemoryGame },
  { id: 'scramble', name: "So'z topish", icon: Shuffle, room: '#C73E1A', ink: '#FFFFFF', size: 'wide', rule: "Aralashib ketgan harflardan so'z yig'ing. Harflarni bosing yoki klaviaturada yozing.", unit: 'ball', Play: WordScramble },
  { id: 'sequence', name: 'Ketma-ketlik', icon: ListOrdered, room: '#22337F', ink: '#FFFFFF', rule: 'Ranglar yonish tartibini eslab qoling va takrorlang.', unit: 'daraja', Play: SequenceMemory },
];
const SIZES = { wide: 'col-span-2', tall: 'row-span-2' };
// Oq matnli xonalarda tugma xona rangida, och xonalarda to'q ko'k bo'ladi
const colors = (g: Game) => ({ '--room': g.room, '--ink': g.ink, '--deep': g.ink === '#FFFFFF' ? g.room : '#101B4D', '--pattern': g.id === 'series' ? '#3158CC' : g.ink === '#FFFFFF' ? '#0A1236' : '#FFFFFF', '--on-deep': g.ink === '#FFFFFF' ? '#FFFFFF' : g.room }) as CSSProperties;
const HEADER = 64;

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

function Lobby({ records, guest, onOpen }: { records: Record<string, number>; guest: boolean; onOpen: (id: string, from: Element) => void }) {
  const isLive = useDemoTour();
  const [hovered, setHovered] = useState('');
  const done = GAMES.filter((g) => records[g.id] > 0).length;

  return (
    <div className="mx-auto max-w-[1360px] px-4 pb-16 pt-9 sm:px-10 lg:pt-12 2xl:max-w-[1600px]">
      <div className="flex flex-col gap-x-16 gap-y-6 px-1 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="g-rise text-[clamp(2.9rem,8.2vw,8.5rem)] font-extrabold leading-[.95] tracking-[-0.05em]">Aqliy o'yinlar</h1>
          <p className="g-rise mt-4 max-w-xl lg:mt-7 text-lg leading-relaxed text-[#D5DFF7] lg:text-xl" style={{ animationDelay: '.1s' }}>
            {done > 0 ? `${GAMES.length} ta o'yindan ${done} tasida rekordingiz bor.` : "Bittasini tanlang va birinchi rekordingizni qo'ying."} {guest ? "Hisobga kirsangiz, rekordlaringiz o'zingizda saqlanadi." : 'Rekordlar hisobingizda saqlanadi.'}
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
  const [loud, setLoud] = useState(isSoundOn);
  const toggleSound = () => {
    setSoundOn(!loud);
    setLoud(!loud);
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
  const { user, ready, saveRecord } = useAuth();
  // Har hisobning rekordi o'ziniki. Kirmagan odamniki shu brauzerda alohida turadi.
  const [guest, setGuest] = useState(readGuestRecords);
  const records: Record<string, number> = user ? user.records : ready ? guest : {};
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
    if (isRecord && user) void saveRecord(game.id, score);
    else if (isRecord) setGuest(saveGuestRecord(game.id, score));
    return isRecord;
  };

  return (
    <div className="premium" style={{ background: '#101B4D' }}>
      <style>{gameStyles}{logicStyles}{demoStyles}</style>
      <Header />
      <main className="min-h-[calc(100svh-4rem)] overflow-clip bg-[#101B4D] text-white">
        {game
          ? <Room key={game.id} game={game} best={records[game.id] ?? 0} origin={origin} save={save} onBack={back} onNext={(id, from) => open(id, from, true)} />
          : <Lobby records={records} guest={ready && !user} onOpen={open} />}
      </main>
    </div>
  );
}
