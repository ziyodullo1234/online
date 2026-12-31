import { CSSProperties, InputHTMLAttributes, ReactNode, RefObject, useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Eye, EyeOff } from 'lucide-react';
import { Header } from './Header';
import '../styles/premium.css';

const EASE = 'cubic-bezier(.16, 1, .3, 1)';
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Muvaffaqiyatdan keyin eshik ochilib, yulduz ekranni to'ldirguncha kutiladigan vaqt */
export const welcomeDelay = () => (prefersReducedMotion() ? 0 : 1900);
export const isEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value);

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
const WALL = tiles('#14225C', '#101B4D');
const WALL_LIT = tiles('#2646B0', '#101B4D');
const LEAF = tiles('#2443A8', '#1A2A6B');

const authStyles = `
.a-star { clip-path: ${STAR}; }
.a-wall { position: absolute; inset: 0; background-size: 96px 96px; background-position: center bottom; }
.a-light {
  -webkit-mask-image: radial-gradient(360px circle at var(--lx, 60%) var(--ly, 40%), #000, transparent);
  mask-image: radial-gradient(360px circle at var(--lx, 60%) var(--ly, 40%), #000, transparent);
}
.a-glow { position: absolute; inset: -14% -30% 0; background: radial-gradient(closest-side, #F4B942, transparent); opacity: calc(var(--open) * .5); transition: opacity 1s ease; }
.a-arch { clip-path: url(#a-arch-shape); }
.a-room { perspective: 1100px; }
.a-leaf { position: absolute; top: 0; bottom: 0; width: 50.3%; background-color: #1A2A6B; background-size: 72px 72px; backface-visibility: hidden; transition: transform 1.1s ${EASE}; }
.a-leaf.is-left { left: 0; transform-origin: left; box-shadow: inset -2px 0 0 #101B4D; background-position: right center; transform: rotateY(calc(var(--open) * -84deg)); }
.a-leaf.is-right { right: 0; transform-origin: right; box-shadow: inset 2px 0 0 #101B4D; background-position: left center; transform: rotateY(calc(var(--open) * 84deg)); }
.a-knob { position: absolute; top: 56%; width: 22px; height: 22px; background: #F4B942; clip-path: ${STAR}; }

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
  .a-gate-in { animation: a-gate 1.3s ${EASE} backwards; }
  .a-spin { animation: a-spin 50s linear infinite; }
  .a-letter { animation: a-letter .6s ${EASE}; }
  .a-shake { animation: a-shake .5s ease; }
  .a-load { animation: a-spin 1.1s linear infinite; }
  .a-burst { animation: a-burst 1.3s cubic-bezier(.7, 0, .2, 1) .45s both; }
  .a-hello { animation: a-rise .8s ${EASE} 1s both; }
}
@media (prefers-reduced-motion: reduce) {
  .a-leaf, .a-glow, .a-tick, .a-dot, .a-input { transition: none; }
}
@keyframes a-rise { from { opacity: 0; transform: translateY(28px); } }
@keyframes a-gate { from { opacity: 0; transform: translateY(30%); } }
@keyframes a-spin { to { transform: rotate(360deg); } }
@keyframes a-letter { from { opacity: 0; transform: scale(.4) rotate(-40deg); } }
@keyframes a-shake { 20%, 60% { transform: translateX(-7px); } 40%, 80% { transform: translateX(7px); } }
@keyframes a-burst { from { transform: scale(0) rotate(-120deg); } to { transform: scale(2.3); } }
`;

/** Koshin ustidagi yorug'lik: sichqonchaga ergashadi, u bo'lmasa o'zi sekin kezadi */
function useTileLight(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    let frame = 0;
    let mouse: { x: number; y: number } | null = null;
    let x = 60;
    let y = 40;
    const tick = (time: number) => {
      const goal = mouse ?? { x: 50 + 36 * Math.sin(time / 3400), y: 42 + 30 * Math.cos(time / 2600) };
      x += (goal.x - x) * 0.07;
      y += (goal.y - y) * 0.07;
      el.style.setProperty('--lx', `${x.toFixed(2)}%`);
      el.style.setProperty('--ly', `${y.toFixed(2)}%`);
      frame = requestAnimationFrame(tick);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const box = el.getBoundingClientRect();
      mouse = { x: ((e.clientX - box.left) / box.width) * 100, y: ((e.clientY - box.top) / box.height) * 100 };
    };
    const onLeave = () => { mouse = null; };
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) frame = requestAnimationFrame(tick);
    });
    observer.observe(el);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, [ref]);
}

interface LayoutProps {
  title: string;
  subtitle: string;
  panelTitle: string;
  panelText: string;
  children: ReactNode;
  /** Formaning qancha qismi to'ldirilgani, 0 dan 1 gacha. Eshik shunga qarab ochiladi, 1.7 dan yuqorisi to'liq ochadi. */
  progress?: number;
  /** Eshik ichidagi yulduzda turadigan harf */
  initial?: string;
  /** Berilsa, eshik to'liq ochiladi va shu gap butun ekranda chiqadi */
  welcome?: string;
}

export function AuthLayout({ title, subtitle, panelTitle, panelText, children, progress = 0, initial, welcome }: LayoutProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  useTileLight(panelRef);
  const letter = (initial?.trim()[0] ?? 'E').toUpperCase();
  const open = welcome ? 1 : Math.min(1, 0.12 + progress * 0.52);

  return (
    <div className="premium min-h-screen">
      <style>{authStyles}</style>
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <clipPath id="a-arch-shape" clipPathUnits="objectBoundingBox">
          <path d="M0 1V.36C0 .2 .27 .13 .5 0C.73 .13 1 .2 1 .36V1Z" />
        </clipPath>
      </svg>
      <Header />

      <main className="grid lg:min-h-[calc(100vh-4rem)] lg:grid-cols-[1.1fr_1fr]">
        <div className="bg-[#101B4D]">
          <div ref={panelRef} className="relative flex h-52 flex-col overflow-hidden text-white sm:h-64 lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:min-h-[560px]">
            <div aria-hidden="true" className="a-wall" style={{ backgroundImage: WALL }} />
            <div aria-hidden="true" className="a-wall a-light" style={{ backgroundImage: WALL_LIT }} />
            <div className="relative hidden px-10 pt-12 text-center lg:block xl:pt-14">
              <p className="a-rise mx-auto max-w-2xl text-[clamp(2.5rem,3.9vw,4rem)] font-extrabold leading-[1.05] tracking-[-0.035em]">{panelTitle}</p>
              <p className="a-rise mx-auto mt-4 max-w-md text-lg leading-relaxed text-[#D5DFF7]" style={{ animationDelay: '.1s' }}>{panelText}</p>
            </div>
            <div aria-hidden="true" className="relative mx-auto mt-6 min-h-0 w-[190px] flex-1 sm:w-[230px] lg:mt-10 lg:w-[min(400px,46vh)]" style={{ '--open': open } as CSSProperties}>
              <div className="a-gate-in relative h-full">
                <div className="a-glow" />
                <div className="a-arch relative h-full bg-[#3158CC] px-2 pt-2.5 lg:px-3.5 lg:pt-4">
                  <div className="a-arch a-room relative h-full overflow-hidden bg-[#F4B942]">
                    <div className="absolute inset-0 flex items-center justify-center pt-8 text-[#101B3F]">
                      <div className="relative flex h-24 w-24 items-center justify-center lg:h-48 lg:w-48">
                        <span className="a-star a-spin absolute inset-0 bg-[#FCE5B2]" />
                        <span key={letter} className="a-letter relative text-5xl font-extrabold lg:text-8xl">{letter}</span>
                      </div>
                    </div>
                    <span className="a-leaf is-left" style={{ backgroundImage: LEAF }}><span className="a-knob right-2.5" /></span>
                    <span className="a-leaf is-right" style={{ backgroundImage: LEAF }}><span className="a-knob left-2.5" /></span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center px-5 py-12 sm:px-10 lg:py-16">
          <div className="a-rise w-full max-w-[460px]">
            <h1 className="text-[clamp(2.5rem,4vw,3.5rem)] font-extrabold leading-[1.05] tracking-[-0.035em]">{title}</h1>
            <p className="mb-9 mt-3 text-lg text-[#56617F]">{subtitle}</p>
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
}

export function Field({ id, label, onChange, hint, error, aside, valid = false, minStars, type = 'text', ...rest }: FieldProps) {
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
          className={`a-input h-14 w-full rounded-2xl border-2 bg-white pl-5 text-lg placeholder:text-[#6B7591] ${isPassword ? 'pr-24' : 'pr-14'} ${error ? 'border-[#C2342B]' : 'border-[#A9B6D3] hover:border-[#6F80AB]'}`}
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
