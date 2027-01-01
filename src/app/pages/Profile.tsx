import { CSSProperties, FormEvent, InputHTMLAttributes, ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { ArrowRight, Award, Check, Download, LogOut, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { CourseRosette } from '../components/CourseRosette';
import { Header } from '../components/Header';
import { Waiting } from '../components/Waiting';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { formatSerial } from '../components/certificateImage';
import { Direction, DIRECTIONS, Logo } from './Courses';
import { Game, GAMES } from './Games';
import { Enrollment } from '../lib/supabase';
import { MIN_PASSWORD, passwordProblem } from '../lib/password';
import { CENTER, Layer, makeLayers, paint, paintInk, starShape } from '../components/rosette';
import '../styles/premium.css';

const EASE = 'cubic-bezier(.16, 1, .3, 1)';

const starPoints = (r: number, c: number) =>
  Array.from({ length: 16 }, (_, i) => {
    const radius = i % 2 ? r * 0.7654 : r;
    const angle = (i * Math.PI) / 8 - Math.PI / 2;
    return [(c + radius * Math.cos(angle)).toFixed(2), (c + radius * Math.sin(angle)).toFixed(2)];
  });
const STAR = `polygon(${starPoints(50, 50).map(([x, y]) => `${x}% ${y}%`).join(',')})`;
const tiles = (fill: string, hole: string) => {
  const star = (r: number, color: string) => `<polygon points='${starPoints(r, 48).map((p) => p.join(',')).join(' ')}' fill='${color}'/>`;
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96'>${star(46, fill)}${star(18, hole)}</svg>`)}")`;
};
const LEAF = tiles('#2443A8', '#1A2A6B');
const NIGHT = tiles('#14215A', '#101B4D');
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const profileStyles = `
.p-star { clip-path: ${STAR}; transition: transform .7s ${EASE}, background-color .3s ease; }
.p-step .p-star { background: var(--off); }
.p-step.is-done .p-star { background: var(--ink); }
.p-step.is-next .p-star { background: #F4B942; }
.p-step.is-next::before { content: ''; position: absolute; inset: 0; clip-path: ${STAR}; background: #F4B942; }
.p-step:hover .p-star { transform: rotate(45deg) scale(1.12); }
.p-step:focus-visible, .p-go:focus-visible { outline: 3px solid currentColor !important; outline-offset: 4px; border-radius: 12px; }
.p-back { position: absolute; }
.p-input { width: 100%; height: 60px; border-radius: 16px; border: 2px solid #8C99B8; background: #fff; padding: 0 18px; font-size: 18px; font-weight: 600; color: #101B3F; }
.p-input[aria-invalid=true] { border-color: #D6453D; }

/* Sertifikat qog'ozi kursorga qarab og'adi, ustidan yaltirash o'tadi */
.p-cert { perspective: 1200px; }
.p-paper { position: relative; display: grid; grid-template-columns: 1.25fr 1fr; aspect-ratio: 1.5; overflow: hidden; border-radius: 1rem; background: #fff; color: #101B3F; transform: rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)); transition: transform .7s ${EASE}; box-shadow: 0 24px 48px -28px #101B4D; container-type: inline-size; }
.p-paper::after { content: ''; position: absolute; inset: 0; background: linear-gradient(105deg, transparent 42%, rgb(255 255 255 / .55) 50%, transparent 58%); transform: translateX(-100%); }
.p-cert:hover .p-paper::after { transform: translateX(100%); transition: transform 1s ease; }
.p-cert:hover .p-seal { transform: rotate(90deg); }
.p-seal { transform-box: view-box; transform-origin: 200px 200px; transition: transform 1.4s ${EASE}; }

.p-layer { transform-box: view-box; transform-origin: 200px 200px; transform: rotate(calc(var(--base) + var(--twist, 0deg) * var(--turn))); cursor: grab; }
.p-layer path { transition: fill .7s ease var(--wet, 0s); }
.p-rosette { touch-action: pan-y; user-select: none; }
.p-rosette.is-held, .p-rosette.is-held .p-layer { cursor: grabbing; }
.p-heart { position: absolute; left: 50%; top: 50%; width: 25%; aspect-ratio: 1; translate: -50% -50%; clip-path: ${STAR}; cursor: pointer; }
.p-heart:focus-visible { outline: none; background: rgb(255 255 255 / .45); }
.p-spark { position: absolute; left: 50%; top: 50%; width: var(--s); height: var(--s); margin: calc(var(--s) / -2); clip-path: ${STAR}; background: var(--c); opacity: 0; pointer-events: none; }
.p-rosette.has-active .p-layer:not(.is-active) { opacity: .38; }
.p-layer { transition: opacity .3s ease; }
.p-grow { transform-box: view-box; transform-origin: 200px 200px; }
.p-button { transition: transform .5s ${EASE}, background-color .3s ease, color .3s ease; }
.p-button:hover { transform: scale(1.04); }

/* Rekordlar: yonma-yon turgan yulduz koshinlar devori */
.p-tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
@media (min-width: 700px) { .p-tiles { grid-template-columns: repeat(5, minmax(0, 1fr)); } }
.p-record { position: relative; display: flex; aspect-ratio: 1; align-items: center; justify-content: center; text-align: center; container-type: inline-size; }
.p-record .p-face { position: absolute; inset: 1%; clip-path: ${STAR}; transition: transform .9s ${EASE}; }
.p-record .p-face.is-in { inset: 4.5%; opacity: .1; background: currentColor; }
.p-record:hover .p-face { transform: rotate(45deg); }
.p-record:hover .p-face.is-in { transform: rotate(-45deg); }
.p-record:focus-visible { outline: 3px solid #F4B942 !important; outline-offset: -4px; border-radius: 24px; }
.p-score { font-size: min(var(--max), 26cqw, 4.25rem); }

/* Kurslarim: eshik arizaning holatini bildiradi. Yopiq, qiya yoki ochiq */
.p-place { position: relative; display: grid; grid-template-columns: minmax(0, 9fr) minmax(0, 11fr); height: 100%; overflow: hidden; background: #14235C; color: #fff; }
.p-place:focus-visible { outline: 3px solid #F4B942 !important; outline-offset: 4px; }
.p-porch { position: relative; display: block; padding: 9% 8% 0; background-color: #1A2A6B; background-size: 44px; background-position: center top; }
.p-frame { display: block; height: 100%; min-height: 250px; padding: 7px 7px 0; background: #F4B942; clip-path: url(#p-arch-shape); transition: background-color .4s ease; }
.p-place:hover .p-frame { background: #fff; }
.p-room { position: relative; display: flex; height: 100%; align-items: center; justify-content: center; overflow: hidden; clip-path: url(#p-arch-shape); perspective: 700px; background: var(--room); color: var(--ink); }
.p-place .p-leaf { background-size: 48px 48px; transition-delay: var(--late, 0s); }
.p-places.is-in .is-open .p-leaf.is-left { transform: rotateY(-82deg); }
.p-places.is-in .is-open .p-leaf.is-right { transform: rotateY(82deg); }
.p-places.is-in .is-ajar .p-leaf.is-left { transform: rotateY(-34deg); }
.p-places.is-in .is-ajar .p-leaf.is-right { transform: rotateY(34deg); }
.p-ring { transform: rotate(-90deg); stroke-dashoffset: 100; transition: stroke-dashoffset 1.8s ${EASE} calc(var(--late, 0s) + .5s); }
.p-places.is-in .p-ring { stroke-dashoffset: var(--left); }
.p-knob { position: absolute; left: 50%; top: 56%; width: 46%; max-width: 110px; aspect-ratio: 1; translate: -50% -50%; display: flex; align-items: center; justify-content: center; transition: transform .8s ${EASE}; }
.p-place:hover .p-knob { transform: rotate(45deg); }
.p-place:hover .p-knob > svg { transform: rotate(-45deg); }
.p-knob > svg { transition: transform .8s ${EASE}; }

.p-gate-room { clip-path: url(#p-arch-shape); perspective: 1000px; }
.p-leaf { position: absolute; top: 0; bottom: 0; width: 50.3%; background-color: #1A2A6B; background-size: 72px 72px; backface-visibility: hidden; transition: transform 1.6s ${EASE}; }
.p-leaf.is-left { left: 0; transform-origin: left; box-shadow: inset -2px 0 0 #101B4D; background-position: right center; }
.p-leaf.is-right { right: 0; transform-origin: right; box-shadow: inset 2px 0 0 #101B4D; background-position: left center; }
.p-gate.is-in .p-leaf.is-left { transform: rotateY(-58deg); }
.p-gate.is-in .p-leaf.is-right { transform: rotateY(58deg); }
.p-gate.is-in:hover .p-leaf.is-left { transform: rotateY(-80deg); }
.p-gate.is-in:hover .p-leaf.is-right { transform: rotateY(80deg); }

@media (prefers-reduced-motion: no-preference) {
  .p-word { display: inline-block; overflow: hidden; vertical-align: top; max-width: 100%; padding-bottom: .16em; margin-bottom: -.16em; }
  .p-word > span { display: inline-block; animation: p-word 1.1s ${EASE} backwards; }
  .p-fade { animation: p-fade 1s ${EASE} .35s backwards; }
  .p-grow { animation: p-grow 1.5s ${EASE} backwards; }
  .p-games:not(.is-in) .p-game { opacity: 0; }
  .p-games.is-in .p-game { animation: p-tile 1.1s ${EASE} backwards; }
  .p-steps > li { animation: p-pop .8s ${EASE} backwards; animation-delay: calc(.5s + var(--n) * .05s); }
  .p-step.is-next::before { animation: p-wave 2.2s ease-out infinite; }
  .p-turning { animation: p-turn 120s linear infinite; }
  .p-rosette.is-burst .p-layer { animation: p-pulse .9s ${EASE} var(--ripple); }
  .p-spark { animation: p-spark 1.4s cubic-bezier(.2, .7, .3, 1) forwards; }
  .p-reveal { opacity: 0; transform: translateY(40px); transition: opacity .9s ${EASE}, transform .9s ${EASE}; }
  .p-reveal.is-in { opacity: 1; transform: none; }
}
@media (prefers-reduced-motion: reduce) {
  .p-star, .p-leaf, .p-button, .p-face, .p-ring, .p-knob, .p-knob > svg, .p-seal, .p-paper, .p-paper::after, .p-layer, .p-layer path { transition: none !important; }
}
@keyframes p-word { from { transform: translateY(110%) rotate(4deg); } }
@keyframes p-fade { from { opacity: 0; transform: translateY(24px); } }
@keyframes p-tile { from { opacity: 0; transform: scale(.2) rotate(-120deg); } }
@keyframes p-pop { from { opacity: 0; transform: scale(0) rotate(-90deg); } }
@keyframes p-wave { from { transform: none; opacity: .7; } 70%, to { transform: scale(1.75) rotate(45deg); opacity: 0; } }
@keyframes p-turn { to { transform: rotate(360deg); } }
@keyframes p-pulse { 35% { scale: 1.1; } }
@keyframes p-spark { 0% { opacity: 1; transform: none; } 60% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--x), var(--y)) rotate(260deg) scale(.55); } }
@keyframes p-grow { from { opacity: 0; transform: scale(0) rotate(-140deg); } }
`;

/** Element ekranga kirganda bir marta true bo'ladi */
function useInView<T extends HTMLElement>() {
  // Element sahifadan keyinroq chiqishi mumkin (avval hisob yuklanadi), shuning uchun ref o'rniga holat
  const [element, ref] = useState<T | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setInView(true);
      observer.disconnect();
    }, { threshold: 0.12 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return { ref, inView };
}

/** Sonni 0 dan sanab chiqadi */
function CountUp({ value, run = true, delay = 0 }: { value: number; run?: boolean; delay?: number }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!run) return;
    if (prefersReducedMotion()) {
      setShown(value);
      return;
    }
    let frame = 0;
    let start = 0;
    const tick = (now: number) => {
      start ||= now;
      const t = Math.min(1, Math.max(0, (now - start - delay) / 1500));
      setShown(Math.round(value * (1 - (1 - t) ** 4)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, run, delay]);
  return <>{shown}</>;
}

/* ---------- Shaxsiy naqsh: shakli ismdan chiqadi, ranglarini o'yin rekordlari ochadi ---------- */

const downloadRosette = (layers: Layer[], records: Record<string, number>, name: string, initials: string) => {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = '#101B4D';
  ctx.fillRect(0, 0, 1080, 1350);
  const scale = 2.45;
  const spin = (degrees: number) => {
    ctx.setTransform(scale, 0, 0, scale, 540, 560);
    ctx.rotate((degrees * Math.PI) / 180);
    ctx.translate(-CENTER, -CENTER);
  };
  layers.forEach((l) => {
    const lit = records[l.game.id] > 0;
    spin(l.base);
    ctx.fillStyle = lit ? paint(l.game) : l.tone;
    ctx.fill(new Path2D(l.path));
    ctx.fillStyle = lit ? paintInk(l.game) : '#3452BE';
    ctx.fill(new Path2D(l.marks));
  });
  spin(0);
  ctx.fillStyle = '#F4B942';
  ctx.fill(new Path2D(starShape(8, 50, 0.7654)));
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#101B3F';
  ctx.font = '800 76px Onest, Inter, sans-serif';
  ctx.fillText(initials, 540, 587);
  ctx.fillStyle = '#FFFFFF';
  let size = 84;
  do ctx.font = `800 ${size}px Onest, Inter, sans-serif`; while (ctx.measureText(name).width > 960 && (size -= 4) > 24);
  ctx.fillText(name, 540, 1195);
  ctx.fillStyle = '#C9D5F2';
  ctx.font = '600 36px Onest, Inter, sans-serif';
  ctx.fillText("Erkinov O'quv markazi", 540, 1262);
  canvas.toBlob((blob) => {
    if (!blob) return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'mening-naqshim.png';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
};

const DRAG_START = 6; // barmoq shuncha surilsa, bu bosish emas, aylantirish

interface Spark { id: number; x: number; y: number; size: number; color: string }

function Rosette({ layers, records, initials }: { layers: Layer[]; records: Record<string, number>; initials: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const push = useRef<(speed: number) => void>(() => undefined);
  const dragged = useRef(false);
  const navigate = useNavigate();
  const [active, setActive] = useState<Game | null>(null);
  const [painted, setPainted] = useState(prefersReducedMotion); // avval bo'yoqsiz yig'iladi, keyin o'rtadan chetga bo'yaladi
  const [turned, setTurned] = useState(false);
  const [burst, setBurst] = useState(0);
  const [sparks, setSparks] = useState<Spark[]>([]);
  const lit = layers.filter((l) => records[l.game.id] > 0).length;

  useEffect(() => {
    const timer = window.setTimeout(() => setPainted(true), 1100);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!burst) return;
    const timer = window.setTimeout(() => { setBurst(0); setSparks([]); }, 1500);
    return () => window.clearTimeout(timer);
  }, [burst]);

  // Kaleydoskop: qo'l bilan aylantiriladi va o'z kuchi bilan aylanib to'xtaydi. Sichqoncha va skrollga ham ozgina buriladi.
  useEffect(() => {
    const svg = ref.current!;
    const calm = prefersReducedMotion();
    let frame = 0;
    let last = 0;
    let goal = 0; // sichqoncha yoki skroll tomonga og'ish
    let lean = 0;
    let hand = 0; // qo'l bilan aylantirilgani
    let speed = 0; // gradus / soniya
    let held: { id: number; angle: number; x: number; y: number; time: number } | null = null;
    const draw = () => svg.style.setProperty('--twist', `${(lean + hand).toFixed(2)}deg`);
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      lean += (goal - lean) * 0.07;
      if (!held) {
        hand += speed * dt;
        speed *= Math.exp(-1.7 * dt);
      }
      draw();
      const moving = Math.abs(goal - lean) > 0.02 || (!held && Math.abs(speed) > 1);
      frame = moving ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    push.current = (kick) => { if (!calm) { speed += kick; wake(); } };

    const angleAt = (e: PointerEvent) => {
      const box = svg.getBoundingClientRect();
      return (Math.atan2(e.clientY - box.top - box.height / 2, e.clientX - box.left - box.width / 2) * 180) / Math.PI;
    };
    const onDown = (e: PointerEvent) => {
      if (e.button) return;
      dragged.current = false;
      held = { id: e.pointerId, angle: angleAt(e), x: e.clientX, y: e.clientY, time: e.timeStamp };
      speed = 0;
    };
    const onDrag = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return;
      if (!dragged.current) {
        if (Math.hypot(e.clientX - held.x, e.clientY - held.y) < DRAG_START) return;
        dragged.current = true;
        svg.setPointerCapture(e.pointerId);
        svg.classList.add('is-held');
        setActive(null);
        setTurned(true);
      }
      const angle = angleAt(e);
      const step = ((angle - held.angle + 540) % 360) - 180;
      const passed = Math.max(8, e.timeStamp - held.time) / 1000;
      hand += step;
      speed = Math.max(-900, Math.min(900, speed * 0.6 + (step / passed) * 0.4));
      held.angle = angle;
      held.time = e.timeStamp;
      draw();
    };
    const onUp = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return;
      // Barmoq to'xtab turib ko'tarilsa, aylanib ketmaydi
      if (calm || e.timeStamp - held.time > 90) speed = 0;
      held = null;
      svg.classList.remove('is-held');
      wake();
    };
    const onMove = (e: PointerEvent) => {
      if (held || e.pointerType !== 'mouse' || window.scrollY > window.innerHeight) return;
      goal = (e.clientX / window.innerWidth - 0.5) * 44;
      wake();
    };
    const onScroll = () => {
      if (window.scrollY > window.innerHeight * 1.3) return;
      goal = window.scrollY * 0.07;
      wake();
    };
    svg.addEventListener('pointerdown', onDown);
    svg.addEventListener('pointermove', onDrag);
    svg.addEventListener('pointerup', onUp);
    svg.addEventListener('pointercancel', onUp);
    if (!calm) {
      window.addEventListener('pointermove', onMove);
      window.addEventListener('scroll', onScroll, { passive: true });
    }
    return () => {
      cancelAnimationFrame(frame);
      svg.removeEventListener('pointerdown', onDown);
      svg.removeEventListener('pointermove', onDrag);
      svg.removeEventListener('pointerup', onUp);
      svg.removeEventListener('pointercancel', onUp);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const celebrate = () => {
    if (burst || prefersReducedMotion()) return;
    const colors = layers.filter((l) => records[l.game.id] > 0).map((l) => paint(l.game)).concat('#F4B942', '#FFFFFF');
    setTurned(true);
    setBurst(1);
    push.current(520);
    const reach = (ref.current?.clientWidth ?? 400) * 0.62;
    setSparks(Array.from({ length: 26 }, (_, i) => {
      const angle = (i / 26) * Math.PI * 2 + Math.random() * 0.2;
      const far = reach * (0.65 + Math.random() * 0.45);
      return { id: i, x: Math.cos(angle) * far, y: Math.sin(angle) * far, size: 14 + Math.random() * 26, color: colors[i % colors.length] };
    }));
  };

  return (
    <figure className="mx-auto w-full max-w-[460px] lg:-mr-[5vw] lg:w-[min(52vw,82svh)] lg:max-w-none">
      <div className="relative">
        <svg ref={ref} viewBox="0 0 400 400" role="img" aria-label={`Shaxsiy naqshingiz, 10 ta qatlamdan ${lit} tasi bo'yalgan`} className={`p-rosette relative block w-full overflow-visible ${active ? 'has-active' : ''} ${burst ? 'is-burst' : ''}`} onPointerLeave={() => setActive(null)}>
          {layers.map((l, i) => {
            const on = painted && records[l.game.id] > 0;
            const fromHeart = layers.length - i;
            return (
              <g key={l.game.id} className="p-grow" style={{ animationDelay: `${0.1 + fromHeart * 0.07}s`, '--wet': `${(fromHeart * 0.11).toFixed(2)}s`, '--ripple': `${(fromHeart * 0.045).toFixed(3)}s` } as CSSProperties}>
                <g
                  className={`p-layer ${active === l.game ? 'is-active' : ''}`}
                  style={{ '--base': `${l.base}deg`, '--turn': l.turn } as CSSProperties}
                  onPointerEnter={(e) => { if (e.pointerType === 'mouse' && !e.buttons) setActive(l.game); }}
                  onClick={() => {
                    if (dragged.current) return;
                    if (active === l.game) navigate(`/games?oyin=${l.game.id}`);
                    else setActive(l.game);
                  }}
                >
                  <path d={l.path} fill={on ? paint(l.game) : l.tone} />
                  <path d={l.marks} fill={on ? paintInk(l.game) : '#3452BE'} />
                </g>
              </g>
            );
          })}
          <g className="p-grow pointer-events-none">
            <path d={starShape(8, 50, 0.7654)} fill="#F4B942" />
            <text x="200" y="211" textAnchor="middle" fontSize="31" fontWeight="800" letterSpacing="-1" fill="#101B3F">{initials}</text>
          </g>
        </svg>
        {sparks.map((k) => <span key={k.id} aria-hidden="true" className="p-spark" style={{ '--x': `${k.x.toFixed(0)}px`, '--y': `${k.y.toFixed(0)}px`, '--s': `${k.size.toFixed(0)}px`, '--c': k.color } as CSSProperties} />)}
        <button type="button" onClick={celebrate} aria-label="Naqshni jonlantirish" className="p-heart" />
      </div>
      <figcaption className="mt-5 min-h-14 text-center text-lg leading-snug text-[#D5DFF7]" aria-hidden="true">
        {active
          ? <><strong className="text-white">{active.name}</strong>: {records[active.id] > 0 ? `${records[active.id]} ${active.unit}` : "bu qatlam hali bo'yalmagan"}</>
          : turned ? (lit === layers.length ? "Barcha qatlamlari bo'yalgan." : `10 ta qatlamdan ${lit} tasi bo'yalgan. Qolganini o'yin rekordlari bo'yaydi.`)
            : "Bu naqsh ismingizdan chiqqan. Aylantirib ko'ring yoki o'rtasidagi yulduzni bosing."}
      </figcaption>
    </figure>
  );
}

/** Naqsh matnga teskari rangda: ustidagi yozuv xiralashmaydi */
const patternColor = (ink: string, room: string) => (ink.toUpperCase() === '#FFFFFF' ? '#0A1236' : room.toUpperCase() === '#F4F7FB' ? '#3158CC' : '#FFFFFF');

/* ---------- Hozirgi qadam: davom etadigan dars, arizaning holati yoki birinchi kurs ---------- */

function NextStep({ room, ink, seed, title, text, children }: { room: string; ink: string; seed: string; title: string; text: string; children: ReactNode }) {
  return (
    <section aria-label="Hozirgi qadam" className="relative z-10 mx-auto -mt-16 max-w-[1360px] px-3 sm:px-10 lg:-mt-20 2xl:max-w-[1600px]">
      <div className="p-fade relative overflow-hidden rounded-[2rem] px-6 py-9 sm:px-12 sm:py-12 lg:rounded-[2.5rem]" style={{ background: room, color: ink, '--ink': ink, '--off': `color-mix(in srgb, ${ink} 24%, ${room})` } as CSSProperties}>
        <span aria-hidden="true" className="p-turning absolute -right-32 -top-40 h-[34rem] w-[34rem]" style={{ color: patternColor(ink, room) }}><CourseRosette name={seed} className="h-full w-full" depth={6} /></span>
        <div className="relative">
          <h2 className="max-w-3xl text-[clamp(1.9rem,4.4vw,3.75rem)] font-extrabold leading-[1.05] tracking-[-0.035em]">{title}</h2>
          <p className="mt-3 max-w-xl text-lg font-medium leading-relaxed md:text-xl">{text}</p>
          {children}
        </div>
      </div>
    </section>
  );
}

const STAGES = ['Ariza yuborildi', 'Tasdiqlanadi', 'Darslar ochiladi'];

const initialsOf = (name: string) => name.trim().split(/\s+/).map((word) => word[0]).slice(0, 2).join('').toUpperCase();

/* ---------- Sertifikat qog'ozi ---------- */

/** Sertifikatdagi muhr: ismdan chiqqan naqsh, to'liq bo'yalgan */
function Seal({ name, initials }: { name: string; initials: string }) {
  const layers = useMemo(() => makeLayers(name), [name]);
  return (
    <svg viewBox="0 0 400 400" className="h-full w-full">
      <path d={starShape(8, 199, 0.9)} fill="#fff" />
      <g transform="translate(200 200) scale(.88) translate(-200 -200)">
        <g className="p-seal">{layers.map((l) => <g key={l.game.id} transform={`rotate(${l.base} 200 200)`}><path d={l.path} fill={paint(l.game)} /><path d={l.marks} fill={paintInk(l.game)} /></g>)}</g>
        <path d={starShape(8, 50, 0.7654)} fill="#F4B942" />
        <text x="200" y="211" textAnchor="middle" fontSize="31" fontWeight="800" letterSpacing="-1" fill="#101B3F">{initials}</text>
      </g>
    </svg>
  );
}

const tiltPaper = (e: React.PointerEvent<HTMLElement>) => {
  if (e.pointerType !== 'mouse' || prefersReducedMotion()) return;
  const box = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--ry', `${(((e.clientX - box.left) / box.width - 0.5) * 16).toFixed(1)}deg`);
  e.currentTarget.style.setProperty('--rx', `${((0.5 - (e.clientY - box.top) / box.height) * 12).toFixed(1)}deg`);
};
const levelPaper = (e: React.PointerEvent<HTMLElement>) => {
  e.currentTarget.style.setProperty('--ry', '0deg');
  e.currentTarget.style.setProperty('--rx', '0deg');
};

/* ---------- Kurslarim: har kurs bitta eshik ---------- */

interface Place extends Direction { enrollment: Enrollment; done: number; total: number; open: boolean }

function CourseDoor({ place: d, order, seen }: { place: Place; order: number; seen: boolean }) {
  const { status, order_no } = d.enrollment;
  const soon = status === 'active' && !d.open;
  const share = d.total ? d.done / d.total : 0;
  return (
    <Link to={d.open ? `/course/${d.id}` : `/payment/${d.id}`} className={`p-place ${d.open ? 'is-open' : soon ? 'is-ajar' : ''}`} style={{ '--room': d.room, '--ink': d.ink, '--late': `${(order * 0.14).toFixed(2)}s` } as CSSProperties}>
      <span aria-hidden="true" className="p-porch" style={{ backgroundImage: tiles('#3158CC', '#17A3A0') }}>
        <span className="p-frame">
          <span className="p-room">
            <span className="p-turning absolute left-1/2 top-1/2 -ml-[9rem] -mt-[9rem] h-72 w-72 opacity-60"><CourseRosette name={d.name} className="h-full w-full" depth={5} /></span>
            <span className="relative mt-5 flex w-[72%] max-w-[150px] items-center justify-center">
              <svg viewBox="0 0 100 100" className="w-full overflow-visible" fill="none" stroke="currentColor" strokeWidth="8">
                <circle cx="50" cy="50" r="44" opacity=".22" />
                {share > 0 && <circle cx="50" cy="50" r="44" pathLength={100} strokeDasharray="100" strokeLinecap="round" className="p-ring origin-center" style={{ '--left': 100 - share * 100 } as CSSProperties} />}
              </svg>
              <Logo direction={d} className="absolute h-[42%] w-[42%]" />
            </span>
            <span className="p-leaf is-left" style={{ backgroundImage: LEAF }} />
            <span className="p-leaf is-right" style={{ backgroundImage: LEAF }} />
            {!d.open && !soon && <span className="p-knob" style={{ color: d.front }}><span className="absolute inset-0 bg-[#0C1540]" style={{ clipPath: STAR }} /><Logo direction={d} className="relative h-[42%] w-[42%]" /></span>}
          </span>
        </span>
      </span>
      <span className="flex min-w-0 flex-col justify-center px-5 py-7 sm:px-7">
        <span className="text-[clamp(1.6rem,2.3vw,2.4rem)] font-extrabold leading-none tracking-[-0.04em] [overflow-wrap:anywhere]">{d.name}</span>
        {d.open
          ? <>
            <span aria-hidden="true" className="mt-5 text-4xl font-extrabold leading-none tracking-[-0.04em] text-[#F4B942] min-[380px]:text-5xl md:max-lg:text-4xl tabular-nums"><CountUp value={Math.round(share * 100)} run={seen} delay={order * 140 + 500} />%</span>
            <span className="mt-2 text-lg font-medium leading-snug text-[#D5DFF7]">{d.total} ta darsdan {d.done} tasi tugadi</span>
          </>
          : <span className="mt-4 text-lg font-medium leading-snug text-[#D5DFF7]">{status === 'rejected' ? 'Arizangiz tasdiqlanmadi' : soon ? "Joyingiz band, darslar qo'shilmoqda" : 'Admin tasdiqlashi kutilmoqda'}<span className="mt-1 block">{order_no}-ariza</span></span>}
        <span className="mt-5 flex items-center gap-2 text-lg font-bold">{d.open ? 'Darslar' : status === 'rejected' ? 'Qayta yuborish' : 'Arizam'} <ArrowRight aria-hidden="true" className="h-5 w-5" strokeWidth={2.5} /></span>
      </span>
    </Link>
  );
}

/* ---------- Ma'lumotlar va parol ---------- */

function TextField({ id, label, error, ...input }: { id: string; label: string; error?: string | null } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-lg font-semibold">{label}</label>
      <input id={id} className="p-input" aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} {...input} />
      {error && <p id={`${id}-error`} role="alert" className="mt-2 font-medium text-[#B02A22]">{error}</p>}
    </div>
  );
}

const saveButton = 'p-button h-14 rounded-full bg-[#2443A8] px-8 text-lg font-bold text-white hover:bg-[#14235C] disabled:opacity-50';

function Details() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const nameError = name.trim().length < 2 ? 'Ismingizni yozing' : null;
  const digits = phone.replace(/\D/g, '').length;
  const phoneError = digits < 9 || digits > 15 ? "Telefon raqamini to'liq yozing" : null;
  const same = name.trim() === user?.name && phone.trim() === user?.phone;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (nameError || phoneError || saving) return;
    setSaving(true);
    const ok = await updateProfile(name.trim(), phone.trim());
    setSaving(false);
    if (ok) toast.success("Ma'lumotlaringiz saqlandi");
    else toast.error("Saqlanmadi. Internetni tekshirib, qayta urinib ko'ring");
  };
  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="space-y-5">
      <h3 className="text-2xl font-extrabold tracking-tight">Ism va telefon</h3>
      <TextField id="profile-name" label="Ism va familiya" autoComplete="name" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} error={tried ? nameError : null} />
      <TextField id="profile-phone" label="Telefon" type="tel" autoComplete="tel" maxLength={40} value={phone} onChange={(e) => setPhone(e.target.value)} error={tried ? phoneError : null} />
      <p className="text-[#56617F]">Yangi sertifikatlarga shu ism yoziladi.</p>
      <button type="submit" disabled={saving || same} className={saveButton}>{saving ? 'Saqlanmoqda...' : 'Saqlash'}</button>
    </form>
  );
}

function PasswordForm() {
  const { user, changePassword, weakPassword } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [error, setError] = useState<{ field: 'current' | 'next'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const problem = passwordProblem(next, user?.email);
    if (!current) return setError({ field: 'current', text: 'Hozirgi parolingizni yozing' });
    if (problem) return setError({ field: 'next', text: problem });
    if (next === current) return setError({ field: 'next', text: 'Yangi parol eskisidan boshqa bo\'lsin' });
    setError(null);
    setSaving(true);
    const result = await changePassword(current, next);
    setSaving(false);
    if (result === 'wrong') setError({ field: 'current', text: "Hozirgi parol noto'g'ri" });
    else if (result === 'failed') toast.error("Parol almashmadi. Birozdan keyin qayta urinib ko'ring");
    else {
      setCurrent('');
      setNext('');
      toast.success('Parol almashdi. Boshqa qurilmalardagi hisobingiz yopildi');
    }
  };
  return (
    <form id="parol" onSubmit={(e) => void submit(e)} noValidate className="scroll-mt-24 space-y-5">
      <h3 className="text-2xl font-extrabold tracking-tight">Parol</h3>
      {weakPassword && (
        <p className="flex gap-3 rounded-2xl bg-[#FDE9BF] px-5 py-4 font-semibold leading-snug"><ShieldAlert aria-hidden="true" className="h-6 w-6 shrink-0" /> Hozirgi parolingizni topish oson. Shu yerda almashtiring.</p>
      )}
      <input type="text" hidden readOnly autoComplete="username" value={user?.email ?? ''} />
      <TextField id="current-password" label="Hozirgi parol" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} error={error?.field === 'current' ? error.text : null} />
      <TextField id="next-password" label="Yangi parol" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} error={error?.field === 'next' ? error.text : null} />
      <p className="text-[#56617F]">Kamida {MIN_PASSWORD} ta belgi, harf ham bo'lsin.</p>
      <button type="submit" disabled={saving || !current || !next} className={saveButton}>{saving ? 'Almashtirilmoqda...' : 'Parolni almashtirish'}</button>
    </form>
  );
}

export function Profile() {
  const { user, ready, logout, weakPassword } = useAuth();
  const { lessons, isOpen } = useCatalog();
  const gamesView = useInView<HTMLElement>();
  const gateView = useInView<HTMLDivElement>();
  const placesView = useInView<HTMLUListElement>();
  const name = user?.name?.trim() || "O'quvchi";
  const { hash } = useLocation();
  const loaded = Boolean(user);
  // Parolni almashtirishga chaqirgan havola shu joyga olib keladi
  useEffect(() => { if (loaded && hash === '#parol') document.getElementById('parol')?.scrollIntoView(); }, [loaded, hash]);
  const layers = useMemo(() => makeLayers(name), [name]);

  if (!ready) return <Waiting />;
  if (!user) return <Navigate to="/login" replace />;
  const { records } = user;

  const places = user.enrollments.flatMap((e) => {
    const d = DIRECTIONS.find((x) => x.id === e.course_id);
    if (!d) return [];
    const list = lessons(d.id);
    const done = list.filter((l) => user.completed.includes(l.id)).length;
    const open = e.status === 'active' && isOpen(d.id);
    return [{ ...d, enrollment: e, list, done, total: list.length, open }];
  })
    // Ochiq kurslar oldinda turadi
    .sort((a, b) => Number(b.open) - Number(a.open));
  const opened = places.filter((c) => c.open);
  const current = opened.find((c) => c.done < c.total);
  const nextLesson = current?.list.find((l) => !user.completed.includes(l.id));
  const waiting = places.find((c) => c.enrollment.status === 'pending') ?? places.find((c) => c.enrollment.status === 'active' && !c.total);
  const certificates = user.certificates.flatMap((c) => {
    const d = DIRECTIONS.find((x) => x.id === c.course_id);
    return d ? [{ ...d, serial: c.serial, holder: c.name }] : [];
  });
  const initials = initialsOf(name);
  // Uzun ism satr o'rtasidan bo'linmasligi uchun harf o'lchami eng uzun so'zga moslanadi
  const longest = Math.max(...name.split(/\s+/).map((word) => word.length));
  const played = GAMES.filter((g) => records[g.id] > 0).length;
  const shelf = [...GAMES].sort((a, b) => Number(records[b.id] > 0) - Number(records[a.id] > 0));
  const phone = user.phone;

  return (
    <div className="premium min-h-screen">
      <style>{profileStyles}</style>
      <Header />

      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <clipPath id="p-arch-shape" clipPathUnits="objectBoundingBox">
          <path d="M0 1V.4C0 .24 .26 .15 .5 0C.74 .15 1 .24 1 .4V1Z" />
        </clipPath>
      </svg>

      <section className="relative overflow-hidden bg-[#101B4D] text-white" style={{ backgroundImage: NIGHT, backgroundSize: '120px', backgroundPosition: 'center top' }}>
        <div className="mx-auto grid max-w-[1360px] items-center gap-x-12 gap-y-8 px-5 pb-28 pt-10 sm:px-10 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[1fr_auto] lg:pb-32 lg:pt-10 2xl:max-w-[1600px]">
          <div className="min-w-0" style={{ containerType: 'inline-size' }}>
            <h1 className="font-extrabold leading-[1] tracking-[-0.045em] [overflow-wrap:anywhere]" style={{ fontSize: `clamp(1.5rem, min(8vw + 1rem, 100cqw / ${(longest * 0.62).toFixed(2)}), 8.5rem)` }}>
              {name.split(/\s+/).map((word, i) => (
                <span key={i}><span className="p-word"><span style={{ animationDelay: `${0.08 + i * 0.1}s` }}>{word}</span></span>{' '}</span>
              ))}
            </h1>
            <div className="p-fade">
              <p className="mt-4 text-lg text-[#C9D5F2] [overflow-wrap:anywhere]">
                {user.email}{phone && <span className="block">{phone}</span>}
              </p>
              {weakPassword && (
                <a href="#parol" className="mt-6 flex max-w-lg gap-3 rounded-2xl bg-[#F4B942] px-5 py-4 text-lg font-bold leading-snug text-[#101B3F]"><ShieldAlert aria-hidden="true" className="mt-0.5 h-6 w-6 shrink-0" /> Parolingizni topish oson. Uni hoziroq almashtiring</a>
              )}
              <div className="mt-8 flex flex-wrap gap-3">
                <button type="button" onClick={() => downloadRosette(layers, records, name, initials)} className="p-button flex h-16 items-center gap-2.5 rounded-full bg-[#23388F] px-7 text-lg font-bold hover:bg-white hover:text-[#101B3F]">
                  <Download aria-hidden="true" className="h-5 w-5" /> Naqshni saqlash
                </button>
              </div>
              <button type="button" onClick={() => void logout()} className="mt-4 flex h-12 items-center gap-2.5 text-lg font-semibold text-[#C9D5F2] underline-offset-4 hover:text-white hover:underline">
                <LogOut aria-hidden="true" className="h-5 w-5" /> Hisobdan chiqish
              </button>
            </div>
          </div>
          <Rosette layers={layers} records={records} initials={initials} />
        </div>
      </section>

      <main className="bg-[#E9EFFA]">
        {current && nextLesson ? (
          <NextStep room={current.room} ink={current.ink} seed={current.name} title={nextLesson.title} text={`${current.name} kursida keyingi darsingiz. ${current.total} ta darsdan ${current.done} tasi tugadi.`}>
            <ol className="p-steps mt-8 flex flex-wrap gap-2 sm:gap-3">
              {current.list.slice(0, 24).map((l, i) => {
                const done = user.completed.includes(l.id);
                return (
                  <li key={l.id} style={{ '--n': i } as CSSProperties}>
                    <Link to={`/course/${current.id}?dars=${l.id}`} title={l.title} aria-label={`${i + 1}-dars, ${l.title}${done ? ', tugagan' : ''}`} className={`p-step relative flex h-12 w-12 items-center justify-center text-lg font-extrabold sm:h-16 sm:w-16 ${done ? 'is-done' : l.id === nextLesson.id ? 'is-next' : ''}`}>
                      <span aria-hidden="true" className="p-star absolute inset-0" />
                      <span className="relative" style={{ color: done ? current.room : l.id === nextLesson.id ? '#101B3F' : undefined }}>{done ? <Check aria-hidden="true" className="h-5 w-5" strokeWidth={3.5} /> : i + 1}</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
            <Link to={`/course/${current.id}?dars=${nextLesson.id}`} className="p-button mt-9 inline-flex h-16 items-center gap-3 rounded-full px-9 text-lg font-bold" style={{ background: current.ink, color: current.room }}>Davom ettirish <ArrowRight aria-hidden="true" className="h-5 w-5" /></Link>
          </NextStep>
        ) : waiting ? (
          <NextStep room={waiting.room} ink={waiting.ink} seed={waiting.name} title={`${waiting.name}: ${waiting.enrollment.status === 'pending' ? "arizangiz ko'rib chiqilmoqda" : 'joyingiz band'}`} text={waiting.enrollment.status === 'pending' ? "Tasdiqlanishi bilan darslar shu yerda o'zi chiqadi, sahifani yangilash shart emas." : "Darslar qo'shilishi bilan shu yerda chiqadi."}>
            <ol className="mt-8 flex flex-col gap-4 sm:flex-row sm:gap-10">
              {STAGES.map((stage, i) => {
                const passed = i <= (waiting.enrollment.status === 'pending' ? 0 : 1);
                return (
                  <li key={stage} className={`p-step flex items-center gap-4 text-lg font-bold ${passed ? 'is-done' : ''}`}>
                    <span className="relative flex h-12 w-12 items-center justify-center"><span aria-hidden="true" className="p-star absolute inset-0" /><span className="relative" style={{ color: passed ? waiting.room : undefined }}>{passed ? <Check aria-hidden="true" className="h-5 w-5" strokeWidth={3.5} /> : i + 1}</span></span>
                    {stage}{passed && <span className="sr-only">, bajarildi</span>}
                  </li>
                );
              })}
            </ol>
          </NextStep>
        ) : opened.length ? (
          <NextStep room="#F4B942" ink="#101B3F" seed={name} title="Ochiq darslarning hammasini tugatdingiz" text="Sertifikatni tekshiring yoki yangi kurs tanlang.">
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={`/certificate/${opened[0].id}`} className="p-button inline-flex h-16 items-center rounded-full bg-[#101B4D] px-9 text-lg font-bold text-white">Sertifikatni ochish</Link>
              <Link to="/courses" className="p-button inline-flex h-16 items-center rounded-full bg-white px-9 text-lg font-bold">Kurs tanlash</Link>
            </div>
          </NextStep>
        ) : (
          <NextStep room="#F4B942" ink="#101B3F" seed={name} title="Birinchi kursingizni tanlang" text="Joyingizni oldindan band qilsangiz, ariza va darslaringiz shu yerda turadi.">
            <Link to="/courses" className="p-button mt-8 inline-flex h-16 items-center gap-3 rounded-full bg-[#101B4D] px-9 text-lg font-bold text-white">Kurs tanlash <ArrowRight aria-hidden="true" className="h-5 w-5" /></Link>
          </NextStep>
        )}

        {places.length > 0 && (
          <section aria-labelledby="my-courses" className="mx-auto max-w-[1360px] px-4 pt-20 sm:px-10 lg:pt-28 2xl:max-w-[1600px]">
            <h2 id="my-courses" className="px-1 text-4xl font-extrabold tracking-[-0.03em] md:text-6xl">Kurslarim</h2>
            <ul ref={placesView.ref} className={`p-places mt-10 grid gap-4 md:grid-cols-2 lg:gap-5 ${places.length > 2 ? 'xl:grid-cols-3' : ''} ${placesView.inView ? 'is-in' : ''}`}>
              {places.map((d, i) => <li key={d.id}><CourseDoor place={d} order={i} seen={placesView.inView} /></li>)}
            </ul>
          </section>
        )}

        <section ref={gamesView.ref} aria-labelledby="my-records" className={`p-games mt-20 overflow-clip bg-[#101B4D] text-white lg:mt-28 ${gamesView.inView ? 'is-in' : ''}`}>
          <div className="mx-auto max-w-[1360px] px-4 py-20 sm:px-10 lg:py-28 2xl:max-w-[1600px]">
            <h2 id="my-records" className="px-1 text-4xl font-extrabold tracking-[-0.03em] md:text-6xl">O'yin rekordlarim</h2>
            <p className="mt-4 max-w-xl px-1 text-lg leading-relaxed text-[#D5DFF7] md:text-xl">
              {played === GAMES.length ? "Naqshingiz to'liq bo'yaldi. Endi rekordlaringizni yangilang." : played ? `${GAMES.length} ta o'yindan ${played} tasida rekordingiz bor. Har biri naqshingizning bitta qatlamini bo'yaydi.` : "Hali rekordingiz yo'q. Har bir rekord naqshingizning bitta qatlamini bo'yaydi."}
            </p>
            <ul className="p-tiles mt-10 lg:mt-12">
              {shelf.map((g, i) => {
                const value = records[g.id] ?? 0;
                const score = Math.max(2, String(value).length);
                return (
                  <li key={g.id} className="p-game" style={{ animationDelay: `${i * 0.07}s` }}>
                    <Link to={`/games?oyin=${g.id}`} className="p-record" style={{ color: value ? paintInk(g) : '#D5DFF7' }}>
                      <span aria-hidden="true" className="p-face" style={{ background: value ? paint(g) : '#1A2A6B' }} />
                      <span aria-hidden="true" className="p-face is-in" />
                      <span className="relative flex w-[70%] flex-col items-center">
                        <g.icon aria-hidden="true" className="h-[11.5cqw] w-[11.5cqw]" strokeWidth={2} />
                        {value > 0 && <span className="p-score mt-[2cqw] font-extrabold leading-none tracking-[-0.04em] tabular-nums" style={{ '--max': `${(56 / (score * 0.62)).toFixed(1)}cqw` } as CSSProperties}><CountUp value={value} run={gamesView.inView} delay={i * 70 + 350} /></span>}
                        {value > 0 && <span className="text-[clamp(.875rem,7.5cqw,1.125rem)] font-semibold leading-tight">{g.unit}</span>}
                        <span className="mt-[1.5cqw] whitespace-nowrap text-[clamp(.8125rem,8cqw,1.25rem)] font-extrabold leading-tight tracking-tight">{g.name}</span>
                        {!value && <span className="text-[clamp(.875rem,7.5cqw,1.125rem)] font-semibold leading-tight">O'ynash</span>}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section aria-labelledby="my-certificates" className="overflow-clip">
          {certificates.length > 0 ? (
            <div className={`mx-auto max-w-[1360px] px-5 py-20 sm:px-10 lg:py-28 2xl:max-w-[1600px] ${certificates.length === 1 ? 'grid items-center gap-10 lg:grid-cols-[1fr_1.25fr] lg:gap-16' : ''}`}>
              <div>
                <h2 id="my-certificates" className="text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] md:text-6xl">{certificates.length === 1 ? 'Sertifikatim' : 'Sertifikatlarim'}</h2>
                <p className="mt-5 max-w-lg text-lg leading-relaxed text-[#56617F] md:text-xl">Ochib, PDF yoki rasm qilib yuklab olishingiz mumkin.</p>
              </div>
              <div className={certificates.length === 1 ? '' : 'mt-10 grid gap-6 md:grid-cols-2 lg:gap-10'}>
                {certificates.map((course) => (
                  <Link key={course.id} to={`/certificate/${course.id}`} onPointerMove={tiltPaper} onPointerLeave={levelPaper} className="p-cert block rounded-2xl">
                    <span className="p-paper">
                      <span className="flex min-w-0 flex-col p-[7cqw] pr-[2cqw]">
                        <span className="text-[9cqw] font-extrabold leading-none tracking-[-0.04em]">Sertifikat</span>
                        <span className="mt-[4cqw] text-[5cqw] font-extrabold leading-tight tracking-tight text-[#2443A8] [overflow-wrap:anywhere]">{course.holder}</span>
                        <span className="mt-[1.5cqw] text-[max(.875rem,3.4cqw)] font-semibold leading-snug">{course.name} kursi</span>
                        <span className="mt-auto text-[max(.875rem,3cqw)] text-[#56617F]">{formatSerial(course.serial)}</span>
                      </span>
                      <span aria-hidden="true" className="relative bg-[#14235C]" style={{ backgroundImage: LEAF, backgroundSize: '15cqw' }}>
                        <span className="absolute left-1/2 top-1/2 -ml-[21cqw] -mt-[21cqw] h-[42cqw] w-[42cqw]"><Seal name={course.holder} initials={initialsOf(course.holder)} /></span>
                      </span>
                    </span>
                    <span className="mt-4 flex items-center gap-2 text-xl font-bold">Sertifikatni ochish <ArrowRight aria-hidden="true" className="h-5 w-5" strokeWidth={2.5} /></span>
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto grid max-w-[1360px] items-end gap-12 px-5 pt-20 sm:px-10 lg:grid-cols-2 lg:pt-28">
              <div className="lg:self-center lg:pb-28">
                <h2 id="my-certificates" className="text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] md:text-6xl">Sertifikatingiz shu eshik ortida</h2>
                <p className="mt-5 max-w-lg text-lg leading-relaxed text-[#56617F] md:text-xl">Kursdagi hamma darsni tugatsangiz, eshik ochiladi va ismingiz yozilgan sertifikat shu yerda turadi.</p>
              </div>
              <div ref={gateView.ref} aria-hidden="true" className={`p-gate mx-auto w-full max-w-[460px] ${gateView.inView ? 'is-in' : ''}`}>
                <div className="p-gate-room h-[440px] bg-[#3158CC] px-3 pt-4 sm:h-[560px] sm:px-4 sm:pt-5">
                  <div className="p-gate-room relative h-full overflow-hidden bg-[#F4B942] text-[#101B3F]">
                    <div className="absolute inset-0 flex flex-col items-center justify-center px-[24%] pt-16 text-center">
                      <Award className="h-20 w-20 sm:h-24 sm:w-24" strokeWidth={1.5} />
                      <span className="mt-4 font-extrabold leading-tight tracking-tight [overflow-wrap:anywhere]" style={{ fontSize: `clamp(.875rem, min(436px, 100vw - 64px) * .5 / ${(longest * 0.62).toFixed(2)}, 1.9rem)` }}>{name}</span>
                      <span className="mt-2 font-semibold">Sertifikat</span>
                    </div>
                    <span className="p-leaf is-left" style={{ backgroundImage: LEAF }} />
                    <span className="p-leaf is-right" style={{ backgroundImage: LEAF }} />
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        <section aria-labelledby="my-details" className="bg-white">
          <div className="mx-auto max-w-[1360px] px-5 py-20 sm:px-10 lg:py-28 2xl:max-w-[1600px]">
            <h2 id="my-details" className="text-4xl font-extrabold tracking-[-0.03em] md:text-6xl">Ma'lumotlarim</h2>
            <div className="mt-10 grid gap-14 lg:grid-cols-2 lg:gap-24">
              <Details key={user.id} />
              <PasswordForm />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
