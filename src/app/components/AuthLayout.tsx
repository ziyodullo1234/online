import { CSSProperties, InputHTMLAttributes, ReactNode, useMemo, useState } from 'react';
import { AlertCircle, Check, Eye, EyeOff } from 'lucide-react';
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

const authStyles = `
.a-star { clip-path: ${STAR}; }
.a-layer { transform-box: view-box; transform-origin: 200px 200px; transition: transform 1.1s ${EASE}; }
.a-layer path { transition: d .8s ${EASE}, fill .5s ease; }
.a-grow { transform-box: view-box; transform-origin: 200px 200px; }

.a-input { transition: border-color .25s ease, box-shadow .25s ease; }
.premium .a-input:focus-visible { outline: none; border-color: #2443A8; box-shadow: 0 0 0 4px #C9D7F7; }
.premium .a-input[aria-invalid='true']:focus-visible { border-color: #C2342B; box-shadow: 0 0 0 4px #F9D9D5; }
.a-input:-webkit-autofill { -webkit-text-fill-color: #101B3F; box-shadow: 0 0 0 60px #fff inset; }
.a-tick { transform: scale(0) rotate(-180deg); transition: transform .6s ${EASE}; }
.a-tick.is-on { transform: none; }
.a-dot { transition: background-color .3s ease, transform .5s ${EASE}; }
.a-dot.is-on { background: #17A3A0; transform: rotate(45deg) scale(1.15); }

@media (prefers-reduced-motion: no-preference) {
  .a-rise { animation: a-rise .9s ${EASE} backwards; }
  .a-grow { animation: a-grow 1.4s ${EASE} backwards; }
  .a-step { animation: a-step .7s ${EASE} backwards; }
  .a-letter { animation: a-letter .6s ${EASE}; }
  .a-shake { animation: a-shake .5s ease; }
  .a-load { animation: a-spin 1.1s linear infinite; }
  .a-burst { animation: a-burst 1.3s cubic-bezier(.7, 0, .2, 1) .45s both; }
  .a-hello { animation: a-rise .8s ${EASE} 1s both; }
}
@media (prefers-reduced-motion: reduce) {
  .a-layer, .a-layer path, .a-tick, .a-dot, .a-input { transition: none; }
}
@keyframes a-rise { from { opacity: 0; transform: translateY(28px); } }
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
  panelTitle: string;
  panelText: string;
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
        const on = layers.length - i <= lit;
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

export function AuthLayout({ title, subtitle, panelTitle, panelText, children, seed = '', typed = 0, lit = 0, above, welcome }: LayoutProps) {
  return (
    <div className="premium min-h-screen" style={{ background: '#101B4D' }}>
      <style>{authStyles}</style>
      <Header />

      <main className="mx-auto grid max-w-[1360px] overflow-x-clip lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[1.12fr_1fr] lg:gap-8 lg:px-10 lg:py-8 2xl:max-w-[1600px]">
        {/* Telefonda naqshning pastki qismi menyu ostidan chiqib turadi */}
        <div className="relative h-[222px] text-white sm:h-[340px] lg:sticky lg:top-16 lg:flex lg:h-[calc(100svh-8rem)] lg:min-h-[600px] lg:flex-col lg:self-start">
          <div className="hidden lg:block">
            <p className="a-rise max-w-[14em] text-[clamp(2.5rem,4.1vw,4.5rem)] font-extrabold leading-[1.02] tracking-[-0.04em]">{panelTitle}</p>
            <p className="a-rise mt-4 max-w-lg text-lg leading-relaxed text-[#D5DFF7] xl:text-xl" style={{ animationDelay: '.1s' }}>{panelText}</p>
          </div>
          <div className="absolute -top-[132px] left-1/2 h-[340px] w-[340px] -translate-x-1/2 sm:-top-[195px] sm:h-[520px] sm:w-[520px] lg:static lg:mx-auto lg:mt-7 lg:h-auto lg:min-h-0 lg:w-full lg:flex-1 lg:translate-x-0">
            <LiveRosette seed={seed} typed={typed} lit={welcome ? 10 : lit} />
          </div>
        </div>

        <div className="relative flex min-h-[calc(100svh-286px)] sm:min-h-[calc(100svh-404px)] justify-center rounded-t-[1.75rem] bg-white px-5 pb-12 pt-9 text-[#101B3F] sm:px-10 sm:pt-12 lg:min-h-0 lg:items-center lg:rounded-[1.75rem] lg:py-12">
          <div className="w-full max-w-[480px]">
            {above}
            <h1 className="text-[clamp(2.4rem,4vw,3.75rem)] font-extrabold leading-[1.03] tracking-[-0.04em] [overflow-wrap:anywhere]">{title}</h1>
            <p className="mb-8 mt-3 text-lg leading-relaxed text-[#56617F] [overflow-wrap:anywhere]">{subtitle}</p>
            {children}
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
          className={`a-input w-full rounded-2xl border-2 bg-white pl-5 ${big ? 'h-20 text-2xl font-bold sm:text-3xl' : 'h-14 text-lg'} placeholder:text-[#6B7591] ${isPassword ? 'pr-24' : 'pr-14'} ${error ? 'border-[#C2342B]' : 'border-[#A9B6D3] hover:border-[#6F80AB]'}`}
          {...rest}
        />
        <span aria-hidden="true" className={`pointer-events-none absolute top-1/2 -mt-3.5 h-7 w-7 ${isPassword ? 'right-14' : 'right-4'}`}>
          <span className={`a-tick a-star flex h-full w-full items-center justify-center bg-[#17A3A0] text-[#0A1236] ${valid && !error ? 'is-on' : ''}`}>
            <Check className="h-3.5 w-3.5" strokeWidth={3.5} />
          </span>
        </span>
        {isPassword && (
          <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Parolni yashirish' : "Parolni ko'rsatish"} className="absolute right-1.5 top-1.5 flex h-11 w-11 items-center justify-center rounded-xl text-[#56617F] transition-colors hover:bg-[#E3EAF6] hover:text-[#101B3F]">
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
