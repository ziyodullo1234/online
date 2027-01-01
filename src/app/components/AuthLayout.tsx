import { CSSProperties, InputHTMLAttributes, ReactNode, useMemo, useState } from 'react';
import { AlertCircle, Check, Eye, EyeOff } from 'lucide-react';
import { CourseRosette } from './CourseRosette';
import { Header } from './Header';
import { makeLayers, paint, paintInk, starShape } from './rosette';
import '../styles/premium.css';

const EASE = 'cubic-bezier(.16, 1, .3, 1)';
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Muvaffaqiyatdan keyin naqsh yonib, yulduz ekranni to'ldirguncha kutiladigan vaqt */
export const welcomeDelay = () => (prefersReducedMotion() ? 0 : 1900);
export const isEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value);

const starPoints = (r: number, c: number) =>
  Array.from({ length: 16 }, (_, i) => {
    const radius = i % 2 ? r * 0.7654 : r;
    return [c + radius * Math.cos((i * Math.PI) / 8), c + radius * Math.sin((i * Math.PI) / 8)].map((n) => n.toFixed(2));
  });
const STAR = `polygon(${starPoints(50, 50).map(([x, y]) => `${x}% ${y}%`).join(',')})`;
const CORE = starShape(8, 50, 0.7654);

/** Uchli ravoq: eni foizda, balandligi --crown bilan, shuning uchun eshik har qanday uzunlikda buzilmaydi */
const ARCH = (() => {
  const half = Array.from({ length: 25 }, (_, i) => {
    const t = i / 24;
    const at = (a: number, b: number, c: number, d: number) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;
    return [at(0, 1, 27, 50), at(1, 0.42, 0.22, 0)];
  });
  const points = [...half, ...half.slice(0, -1).reverse().map(([x, y]) => [100 - x, y])];
  return `polygon(0 100%, ${points.map(([x, y]) => `${x.toFixed(2)}% calc(var(--crown) * ${y.toFixed(4)})`).join(', ')}, 100% 100%)`;
})();

/* Devor koshinlari. Ranglar o'rtadagi eshikka nisbatan simmetrik, qatorlari ravoq kabi burchak hosil qiladi. */
const COLUMNS = 21;
const ROWS = 15;
const GLAZES = [
  { rest: '#1C3A94', gem: '#17A3A0', lit: '#17A3A0', ink: '#F4F7FB' },
  { rest: '#14235C', gem: '#3158CC', lit: '#3158CC', ink: '#F4B942' },
  { rest: '#2443A8', gem: '#F4F7FB', lit: '#F4F7FB', ink: '#2443A8' },
  { rest: '#14235C', gem: '#F4B942', lit: '#F4B942', ink: '#14235C' },
];
const TILES = Array.from({ length: COLUMNS * ROWS }, (_, i) => {
  const side = Math.abs((i % COLUMNS) - (COLUMNS - 1) / 2);
  const row = Math.floor(i / COLUMNS);
  return { glaze: GLAZES[(side + row) % GLAZES.length], far: Math.hypot(side, row - 2) };
});

/** Koshin devor: lit oshgani sari eshikdan boshlab yonadi, kursor tekkan koshin buriladi */
function Wall({ lit }: { lit: number }) {
  return (
    <div aria-hidden="true" className="a-wall fixed inset-0 overflow-hidden">
      <div className="a-tiles">
        {TILES.map(({ glaze, far }, i) => {
          const on = lit > 0 && far <= 2 + lit * 1.1;
          return <span key={i} className="a-tile" style={{ '--a': on ? glaze.lit : glaze.rest, '--b': on ? glaze.ink : glaze.gem, '--wait': `${(far * 0.05).toFixed(2)}s` } as CSSProperties} />;
        })}
      </div>
    </div>
  );
}

const authStyles = `
.a-star { clip-path: ${STAR}; }
.a-layer { transform-box: view-box; transform-origin: 200px 200px; transition: transform 1.1s ${EASE}; }
.a-layer path { transition: d .8s ${EASE}, fill .5s ease; }
.a-grow { transform-box: view-box; transform-origin: 200px 200px; }

.a-tiles { --size: max(66px, 5vw); position: absolute; top: 0; left: 50%; display: grid; grid-template-columns: repeat(${COLUMNS}, var(--size)); transform: translateX(-50%); }
@media (min-width: 640px) { .a-tiles { --size: max(104px, 5vw); } }
.a-tile { position: relative; aspect-ratio: 1; clip-path: ${STAR}; background: var(--a); scale: .95; transition: background-color .7s ease, rotate 1.4s ${EASE}; }
.a-tile::after { content: ''; position: absolute; inset: 27%; clip-path: ${STAR}; background: var(--b); rotate: 22.5deg; transition: background-color .7s ease; }
.a-tile:hover { rotate: 90deg; transition-duration: .7s, .25s; }

.a-door { --crown: 176px; --gem: 150px; }
@media (min-width: 640px) { .a-door { /* past ekranda naqsh kichrayadi, tugma ko'rinib turadi */ --gem: clamp(104px, 32svh - 142px, 196px); --crown: calc(var(--gem) + 40px); } }
.a-shape { clip-path: ${ARCH}; }
.a-leaf { position: absolute; top: 0; bottom: 0; width: 50%; overflow: hidden; background: #2443A8; color: #fff; }
.a-leaf > svg { position: absolute; top: 50%; width: 176%; aspect-ratio: 1; margin-top: -88%; }
@media (min-width: 640px) and (max-height: 760px) { .a-door { --gem: 76px; margin-top: -18px; } }

.a-input { transition: border-color .25s ease, box-shadow .25s ease, background-color .25s ease; }
.premium .a-input:focus-visible { outline: none; border-color: #2443A8; background: #fff; box-shadow: 0 0 0 4px #C9D7F7; }
.premium .a-input[aria-invalid='true']:focus-visible { border-color: #C2342B; box-shadow: 0 0 0 4px #F9D9D5; }
.a-input:-webkit-autofill { -webkit-text-fill-color: #101B3F; box-shadow: 0 0 0 60px #fff inset; }
.a-tick { transform: scale(0) rotate(-180deg); transition: transform .6s ${EASE}; }
.a-tick.is-on { transform: none; }
.a-dot { transition: background-color .3s ease, transform .5s ${EASE}; }
.a-dot.is-on { background: #17A3A0; transform: rotate(45deg) scale(1.15); }

@media (prefers-reduced-motion: no-preference) {
  .a-tile { animation: a-tile .9s ${EASE} var(--wait) backwards; }
  .a-door { animation: a-rise 1s ${EASE} backwards; }
  .a-doors { animation: a-show .2s ease backwards; }
  .a-left { animation: a-left 1.1s cubic-bezier(.6, 0, .2, 1) both; }
  .a-right { animation: a-right 1.1s cubic-bezier(.6, 0, .2, 1) both; }
  .a-grow { animation: a-grow 1.4s ${EASE} backwards; }
  .a-step { animation: a-step .7s ${EASE} backwards; }
  .a-letter { animation: a-letter .6s ${EASE}; }
  .a-shake { animation: a-shake .5s ease; }
  .a-load { animation: a-spin 1.1s linear infinite; }
  .a-burst { animation: a-burst 1.3s cubic-bezier(.7, 0, .2, 1) .6s both; }
  .a-hello { animation: a-rise .8s ${EASE} 1s both; }
}
@media (prefers-reduced-motion: reduce) {
  .a-layer, .a-layer path, .a-tick, .a-dot, .a-input, .a-tile, .a-tile::after, .a-tile:hover { transition: none; }
  .a-leaf { display: none; }
}
@keyframes a-rise { from { opacity: 0; transform: translateY(28px); } }
@keyframes a-tile { from { opacity: 0; transform: scale(.2) rotate(-90deg); } }
@keyframes a-show { from { opacity: 0; } }
@keyframes a-left { to { transform: perspective(1400px) rotateY(-96deg); } }
@keyframes a-right { to { transform: perspective(1400px) rotateY(96deg); } }
@keyframes a-grow { from { opacity: 0; transform: scale(0) rotate(-140deg); } }
@keyframes a-step { from { opacity: 0; transform: translateX(48px); } }
@keyframes a-spin { to { transform: rotate(360deg); } }
@keyframes a-letter { from { opacity: 0; transform: scale(.4) rotate(-40deg); } }
@keyframes a-shake { 20%, 60% { transform: translateX(-7px); } 40%, 80% { transform: translateX(7px); } }
@keyframes a-burst { from { transform: scale(0) rotate(-120deg); } to { transform: scale(2.3); } }
`;

interface LayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  /** Naqsh shu matndan chiqadi: ism yoki email */
  seed?: string;
  /** Formada yozilgan jami harflar soni: har bir harf naqshni biroz buraydi */
  typed?: number;
  /** Nechta qatlam bo'yalgani, 0 dan 10 gacha, o'rtadan tashqariga */
  lit?: number;
  /** Sarlavha tepasida, masalan qadamlar */
  above?: ReactNode;
  /** Berilsa, naqsh to'liq yonadi va shu gap butun ekranda chiqadi */
  welcome?: string;
}

function LiveRosette({ seed, typed, lit }: { seed: string; typed: number; lit: number }) {
  const text = seed.trim();
  const layers = useMemo(() => makeLayers(text || 'erkinov'), [text]);
  const initials = text.split(/\s+/).map((word) => word[0] ?? '').slice(0, 2).join('').toUpperCase() || 'E';
  return (
    <svg viewBox="0 0 400 400" aria-hidden="true" className="block h-full w-full overflow-visible">
      {layers.map((l, i) => {
        // O'rtadagi uch qatlam boshidanoq rangli
        const on = layers.length - i <= 3 + lit;
        return (
          <g key={i} className="a-grow" style={{ animationDelay: `${0.1 + (layers.length - i) * 0.06}s` }}>
            <g className="a-layer" style={{ transform: `rotate(${(l.base + (typed * 5 + lit * 9) * l.turn).toFixed(1)}deg)` }}>
              <path d={l.path} fill={on ? paint(l.game) : l.tone} style={{ d: `path("${l.path}")` } as CSSProperties} />
              <path d={l.marks} fill={on ? paintInk(l.game) : '#3452BE'} />
            </g>
          </g>
        );
      })}
      <g className="a-grow">
        <path d={CORE} fill="#F4B942" />
        <text key={initials} x="200" y="211" textAnchor="middle" fontSize="31" fontWeight="800" letterSpacing="-1" fill="#101B3F">{initials}</text>
      </g>
    </svg>
  );
}

export function AuthLayout({ title, subtitle, children, seed = '', typed = 0, lit = 0, above, welcome }: LayoutProps) {
  return (
    <div className="premium min-h-screen" style={{ background: '#0B1338' }}>
      <style>{authStyles}</style>
      <Wall lit={welcome ? 10 : lit} />
      <div className="relative z-20"><Header /></div>

      {/* Devor koshinlari kursorni sezishi uchun bo'sh joy bosilmaydigan qilingan */}
      <main className="pointer-events-none relative z-10 flex justify-center pt-6 sm:px-6 sm:pt-8">
        <div className="a-door pointer-events-auto relative w-full max-w-[620px] px-2 pt-3 sm:px-5 sm:pt-6">
          <span aria-hidden="true" className="a-shape absolute inset-0 bg-[#0B1338]" />
          <span aria-hidden="true" className="a-shape absolute inset-x-1 bottom-0 top-1.5 bg-[#F4B942] sm:inset-x-2.5 sm:top-3" />
          <div className="a-shape relative flex min-h-[calc(100svh-6.25rem)] flex-col bg-white text-[#101B3F] sm:min-h-[calc(100svh-7.5rem)]">
            <div className="mx-auto mt-11 h-[var(--gem)] w-[var(--gem)] shrink-0 sm:mt-[clamp(30px,6svh,56px)]">
              <LiveRosette seed={seed} typed={typed} lit={welcome ? 10 : lit} />
            </div>
            <div className="mx-auto w-full max-w-[490px] px-5 pb-8 pt-4 sm:px-6">
              {above}
              <h1 className="text-center text-[clamp(2.2rem,4vw,3.1rem)] font-extrabold leading-[1.05] tracking-[-0.04em] [overflow-wrap:anywhere]">{title}</h1>
              <p className="mx-auto mb-5 mt-2 max-w-[24em] text-center text-lg leading-snug text-[#56617F] [overflow-wrap:anywhere]">{subtitle}</p>
              {children}
            </div>
            {welcome && (
              <div aria-hidden="true" className="a-doors absolute inset-0 bg-[#F4B942]">
                <span className="a-leaf a-left left-0 origin-left"><CourseRosette name={seed || 'erkinov'} className="-right-[88%]" /><span className="absolute right-4 top-1/2 h-16 w-2.5 -translate-y-1/2 rounded-full bg-[#F4B942]" /></span>
                <span className="a-leaf a-right right-0 origin-right"><CourseRosette name={seed || 'erkinov'} className="-left-[88%]" /><span className="absolute left-4 top-1/2 h-16 w-2.5 -translate-y-1/2 rounded-full bg-[#F4B942]" /></span>
              </div>
            )}
          </div>
        </div>
      </main>

      {welcome && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden" role="status">
          <span aria-hidden="true" className="absolute left-1/2 top-1/2 h-[100vmax] w-[100vmax] -translate-x-1/2 -translate-y-1/2"><span className="a-star a-burst block h-full w-full bg-[#F4B942]" /></span>
          <p className="a-hello relative px-6 text-center text-[clamp(2.75rem,8vw,7rem)] font-extrabold leading-[1.02] tracking-[-0.04em] text-[#101B3F] [overflow-wrap:anywhere]">{welcome}</p>
        </div>
      )}
    </div>
  );
}

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  id: string;
  label: string;
  onChange: (value: string) => void;
  hint?: string;
  error?: string;
  aside?: ReactNode;
  /** To'g'ri to'ldirilgan bo'lsa, yashil yulduz chiqadi */
  valid?: boolean;
  /** Parolning eng kam uzunligi: har bir belgi uchun bitta yulduzcha yonadi */
  minStars?: number;
  /** Yolg'iz turadigan katta maydon */
  big?: boolean;
}

export function Field({ id, label, onChange, hint, error, aside, valid = false, minStars, big = false, type = 'text', ...rest }: FieldProps) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';
  const note = error || hint;
  const length = String(rest.value ?? '').length;

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <label htmlFor={id} className="font-semibold">{label}</label>
        {aside}
      </div>
      <div className="relative">
        <input
          id={id}
          type={isPassword && visible ? 'text' : type}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error}
          aria-describedby={note ? `${id}-note` : undefined}
          className={`a-input w-full rounded-2xl border-2 bg-[#F4F7FB] pl-5 ${big ? 'h-20 text-2xl font-bold sm:text-3xl' : 'h-[60px] text-lg'} placeholder:text-[#6B7591] ${isPassword ? 'pr-24' : 'pr-14'} ${error ? 'border-[#C2342B]' : 'border-[#A9B6D3] hover:border-[#6F80AB]'}`}
          {...rest}
        />
        <span aria-hidden="true" className={`pointer-events-none absolute top-1/2 -mt-3.5 h-7 w-7 ${isPassword ? 'right-14' : 'right-4'}`}>
          <span className={`a-tick a-star flex h-full w-full items-center justify-center bg-[#17A3A0] text-[#0A1236] ${valid && !error ? 'is-on' : ''}`}>
            <Check className="h-3.5 w-3.5" strokeWidth={3.5} />
          </span>
        </span>
        {isPassword && (
          <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Parolni yashirish' : "Parolni ko'rsatish"} className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-xl text-[#56617F] transition-colors hover:bg-[#E3EAF6] hover:text-[#101B3F]">
            {visible ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        )}
      </div>
      {(note || minStars) && (
        <div className="mt-2 flex items-center justify-between gap-4 text-[15px]">
          <p id={`${id}-note`} className={error ? 'font-medium text-[#B02A22]' : 'text-[#56617F]'}>{note}</p>
          {minStars && (
            <span aria-hidden="true" className="flex shrink-0 gap-1">
              {Array.from({ length: minStars }, (_, i) => <span key={i} className={`a-star a-dot h-3.5 w-3.5 bg-[#C3CEE6] ${i < length ? 'is-on' : ''}`} />)}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/** Qadamlar: o'tilgani belgilangan, hozirgisi sariq yulduz */
export function StepStars({ step, names }: { step: number; names: string[] }) {
  return (
    <div className="mb-4 flex items-center justify-center">
      <p className="sr-only">Ro'yxatdan o'tish, {step + 1}-qadam, jami {names.length} ta: {names[step]}</p>
      {names.map((name, i) => (
        <span key={name} aria-hidden="true" className="flex items-center">
          {i > 0 && <span className={`h-1 w-8 transition-colors duration-500 sm:w-12 ${i <= step ? 'bg-[#2443A8]' : 'bg-[#D5DFF0]'}`} />}
          <span className={`a-star flex h-11 w-11 items-center justify-center text-base font-extrabold transition-[background-color,rotate] duration-700 ${i < step ? 'rotate-45 bg-[#2443A8] text-white' : i === step ? 'bg-[#F4B942]' : 'bg-[#D5DFF0] text-[#56617F]'}`}>
            {i < step ? <Check className="h-4 w-4 -rotate-45" strokeWidth={4} /> : i + 1}
          </span>
        </span>
      ))}
    </div>
  );
}

/** Forma ustidagi xato xabari. Har yangi xatoda silkinishi uchun key bering. */
export function FormError({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="a-shake flex gap-3 rounded-2xl bg-[#FBE4E1] px-5 py-4 font-medium text-[#8F1F18]">
      <AlertCircle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

export function SubmitButton({ loading, loadingText, children }: { loading: boolean; loadingText: string; children: ReactNode }) {
  return (
    <button type="submit" disabled={loading} className="flex h-16 w-full items-center justify-center gap-3 rounded-full bg-[#2443A8] text-lg font-bold text-white transition-colors duration-300 hover:bg-[#14235C] disabled:bg-[#14235C]">
      {loading && <span aria-hidden="true" className="a-star a-load h-6 w-6 bg-[#F4B942]" />}
      {loading ? loadingText : children}
    </button>
  );
}
