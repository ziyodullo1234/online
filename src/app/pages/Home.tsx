import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import {
  Brain, Calculator, Keyboard, LayoutGrid, ListOrdered, MousePointerClick, Palette, Shuffle, Target, Zap,
} from 'lucide-react';
import { Header } from '../components/Header';
import { useAuth } from '../context/AuthContext';
import { CourseDoors, DIRECTIONS, Logo, PHONE } from './Courses';
import '../styles/premium.css';

const EASE = 'cubic-bezier(.16, 1, .3, 1)';
const TEL = `tel:${PHONE.replace(/\s/g, '')}`;
const WRAP = 'mx-auto w-full max-w-[1360px] px-5 sm:px-10 2xl:max-w-[1600px]';
// Bosh sahifada ko'rinadigan eshiklar. Nomlar Courses.tsx dagi ro'yxatdan olinadi.
const HOME_DOORS = ['React', 'Django', 'Flutter', 'Python', 'Excel', 'Ingliz tili'];
const doors = DIRECTIONS.filter((d) => HOME_DOORS.includes(d.name));
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
const LEAF = tiles('#2443A8', '#1A2A6B');
const GAME_WALL = tiles('#1BADA9', '#17A3A0');

const homeStyles = `
.h-star { clip-path: ${STAR}; }
.h-hero { height: 280vh; height: 280svh; margin-top: -4rem; }
.h-stage { height: 100vh; height: 100svh; }
/* Past ekran (yonboshlagan telefon) va kamaytirilgan harakat: sahna qotib turmaydi, eshik joyida ochiq turadi */
.h-hero.is-flat { height: auto; }
.h-hero.is-flat .h-stage { position: relative; top: 0; height: auto; min-height: max(700px, 100svh); }
.h-layer { position: absolute; inset: 0; }
.h-leaves { position: absolute; left: 0; top: 0; transform-origin: 0 0; perspective: 1100px; }
.h-leaf { position: absolute; top: 0; bottom: 0; width: 50.3%; background-color: #1A2A6B; background-image: ${LEAF}; background-size: 72px 72px; backface-visibility: hidden; }
.h-leaf.is-left { left: 0; transform-origin: left; background-position: right center; box-shadow: inset -2px 0 0 #101B4D; transform: rotateY(calc(var(--open, 0) * -88deg)); }
.h-leaf.is-right { right: 0; transform-origin: right; background-position: left center; box-shadow: inset 2px 0 0 #101B4D; transform: rotateY(calc(var(--open, 0) * 88deg)); }
.h-knob { position: absolute; top: 58%; width: 24px; height: 24px; background: #F4B942; clip-path: ${STAR}; }
.h-orbit { position: absolute; left: 0; top: 0; width: 88px; height: 88px; margin: -44px 0 0 -44px; will-change: transform; }

.h-word { display: inline-block; overflow: hidden; vertical-align: top; padding-bottom: .16em; margin-bottom: -.16em; }
.h-word > span { display: inline-block; }
.h-cta { position: relative; overflow: hidden; }
.h-cta::after {
  content: ''; position: absolute; inset: 0; transform: translateX(-120%) skewX(-20deg);
  background: linear-gradient(90deg, transparent, rgba(255,255,255,.55), transparent);
}
.h-cta:hover::after { transform: translateX(120%) skewX(-20deg); transition: transform .8s ${EASE}; }
/* Telefonda o'yinlar 3-4-3 bo'lib teriladi */
@media (max-width: 639px) {
  .h-games > li { width: 25%; }
  .h-games > li:nth-child(1), .h-games > li:nth-child(8) { margin-left: 12.5%; }
  .h-games > li:nth-child(3), .h-games > li:nth-child(10) { margin-right: 12.5%; }
}
.h-game .h-star { transition: transform .8s ${EASE}, background-color .35s ease; }
.h-game:hover .h-star, .h-game:focus-visible .h-star { transform: rotate(90deg) scale(1.08); background: #F4B942; }
.h-game svg { transition: color .35s ease; }
.h-game:hover svg, .h-game:focus-visible svg { color: #101B3F; }
.petal { transition: transform 1s ${EASE}, opacity .6s ease; }

@media (prefers-reduced-motion: no-preference) {
  .h-word > span { animation: h-word 1.1s ${EASE} backwards; }
  .h-fade { animation: h-fade 1s ${EASE} backwards; }
  .h-reveal { opacity: 0; transform: translateY(36px); }
  .h-reveal.is-in { opacity: 1; transform: none; transition: opacity .9s ${EASE}, transform .9s ${EASE}; }
  .h-games .h-game { opacity: 0; }
  .h-games.is-in .h-game { opacity: 1; animation: h-spin-in .9s ${EASE} backwards; }
  @supports (animation-timeline: view()) {
    .arch-grow { animation: arch-grow linear both; animation-timeline: view(); animation-range: entry 0% cover 45%; }
  }
}
@media (prefers-reduced-motion: reduce) {
  .petal, .h-game .h-star, .h-cta::after { transition: none !important; }
}
@keyframes h-word { from { transform: translateY(110%) rotate(4deg); } }
@keyframes h-fade { from { opacity: 0; transform: translateY(24px); } }
@keyframes h-spin-in { from { opacity: 0; transform: scale(.3) rotate(-120deg); } }
@keyframes arch-grow { from { transform: scaleX(.55) translateY(30%); } to { transform: none; } }
`;

/* ---------- Eshik sahnasi: skroll qilganda eshik ochilib, ekranni to'ldiradi ---------- */

const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (n: number) => n * n * (3 - 2 * n);
const TILE_DARK = [22, 38, 104];
const TILE_LIGHTS = [[49, 88, 204], [49, 88, 204], [23, 163, 160], [36, 67, 168], [244, 185, 66], [49, 88, 204], [36, 67, 168]];

interface Box { x: number; y: number; w: number; h: number }
const archPath = ({ x, y, w, h }: Box) => {
  const p = (px: number, py: number) => `${(x + px * w).toFixed(1)} ${(y + py * h).toFixed(1)}`;
  return `path("M${p(0, 1)}L${p(0, 0.36)}C${p(0, 0.2)} ${p(0.27, 0.13)} ${p(0.5, 0)}C${p(0.73, 0.13)} ${p(1, 0.2)} ${p(1, 0.36)}L${p(1, 1)}Z")`;
};

function useGateScene() {
  const heroRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const roomRef = useRef<HTMLDivElement>(null);
  const leavesRef = useRef<HTMLDivElement>(null);
  const coreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const hero = heroRef.current!;
    const stage = stageRef.current!;
    const canvas = canvasRef.current!;
    const copy = copyRef.current!;
    const slot = slotRef.current!;
    const frame = frameRef.current!;
    const room = roomRef.current!;
    const leaves = leavesRef.current!;
    const core = coreRef.current!;
    const orbits = Array.from(room.querySelectorAll<HTMLElement>('.h-orbit'));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const star = new Path2D();
    starPoints(1, 0).forEach(([x, y]) => star.lineTo(Number(x), Number(y)));
    star.closePath();

    const reduced = prefersReducedMotion();
    let flat = false;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let gate: Box = { x: 0, y: 0, w: 1, h: 1 };
    let raf = 0;
    let started = 0;
    let shown = -1; // skrollning silliqlangan holati
    const target = { x: 0, y: 0, power: 0 };
    const pointer = { x: 0, y: 0, power: 0 };

    const drawWall = (time: number) => {
      const t = time / 1000;
      const cell = width < 640 ? 72 : 104;
      const r = cell / 2 - 1.5;
      const cols = Math.ceil(width / cell);
      const left = (width - cols * cell) / 2;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      for (let row = 0; row * cell < height; row++) {
        for (let col = 0; col < cols; col++) {
          const x = left + col * cell + cell / 2;
          const y = row * cell + cell / 2;
          const wave = Math.max(0, Math.sin(x * 0.0042 + y * 0.0058 - t * 0.7)) ** 4 * 0.6;
          const near = Math.exp(-((x - pointer.x) ** 2 + (y - pointer.y) ** 2) / 26000) * pointer.power;
          // Sarlavha ortidagi yulduzlar xiraroq yonadi, shunda matn doim o'qiladi
          const side = Math.min(1, Math.abs(x - width / 2) / (width * 0.42));
          const calm = y < gate.y ? 0.16 + 0.5 * side ** 3 : 0.9;
          const glow = Math.min(1, wave + near) * calm;
          const size = r * (0.94 + glow * 0.06);
          const angle = near * (Math.PI / 4);
          const cos = Math.cos(angle) * dpr * size;
          const sin = Math.sin(angle) * dpr * size;
          ctx.setTransform(cos, sin, -sin, cos, x * dpr, y * dpr);
          ctx.fillStyle = mix(TILE_DARK, TILE_LIGHTS[(col * 3 + row * 5) % TILE_LIGHTS.length], glow);
          ctx.fill(star);
          const inner = r * (0.4 - glow * 0.12);
          const turn = -glow * (Math.PI / 2);
          const c2 = Math.cos(turn) * inner * dpr;
          const s2 = Math.sin(turn) * inner * dpr;
          ctx.setTransform(c2, s2, -s2, c2, x * dpr, y * dpr);
          ctx.fillStyle = '#101b4d';
          ctx.fill(star);
        }
      }
    };

    /** p: 0 eshik deyarli yopiq, 1 ichkaridamiz. intro: sahifa ochilgandagi ko'tarilish. */
    const place = (p: number, intro: number, time: number) => {
      const grow = smooth(clamp((p - 0.22) / 0.56));
      // Oxirida peshtoqning yelkasi ekrandan yuqorida qoladi va xona ekranni to'liq yopadi
      const full: Box = { x: -width * 0.08, y: -height * 0.68, w: width * 1.16, h: height * 1.72 };
      const box: Box = {
        x: lerp(gate.x, full.x, grow),
        y: lerp(gate.y, full.y, grow) + (1 - intro) * gate.h * 0.5,
        w: lerp(gate.w, full.w, grow),
        h: lerp(gate.h, full.h, grow),
      };
      const edge = Math.max(9, gate.w * 0.035);
      frame.style.clipPath = archPath({ x: box.x - edge, y: box.y - edge * 1.35, w: box.w + edge * 2, h: box.h + edge * 1.35 });
      room.style.clipPath = archPath(box);
      leaves.style.transform = `translate(${box.x.toFixed(1)}px, ${box.y.toFixed(1)}px) scale(${(box.w / gate.w).toFixed(4)}, ${(box.h / gate.h).toFixed(4)})`;
      const breathe = reduced ? 0 : Math.sin(time / 1400) * 0.02;
      const open = flat ? 0.62 : lerp(0.48 * intro + breathe, 1, smooth(clamp(p / 0.34)));
      leaves.style.setProperty('--open', Math.max(0, open).toFixed(3));
      leaves.style.visibility = grow > 0.6 ? 'hidden' : 'visible';

      const cx = lerp(gate.x + gate.w / 2, width / 2, grow);
      const cy = lerp(gate.y + gate.h * 0.62 + (1 - intro) * gate.h * 0.5, height / 2, grow);
      const small = gate.w * 0.33;
      const big = Math.min(width * 0.37, height * 0.37, 430);
      const radius = lerp(small, big, grow);
      const tall = lerp(1, clamp((height * 0.36 / big - 1) / 0.5) * 0.5 + 1, grow);
      const spin = reduced ? 0 : time / 9000;
      orbits.forEach((el, i) => {
        const a = (i / orbits.length) * Math.PI * 2 + spin + grow * 1.2;
        const size = lerp(small * 0.42, Math.min(big * 0.44, 118), grow) / 88;
        el.style.transform = `translate(${(cx + radius * Math.cos(a)).toFixed(1)}px, ${(cy + radius * tall * Math.sin(a)).toFixed(1)}px) scale(${size.toFixed(3)})`;
      });
      core.style.transform = `translate(${cx.toFixed(1)}px, ${cy.toFixed(1)}px) translate(-50%, -50%) scale(${((lerp(small, big, grow) * 1.3) / 400).toFixed(4)})`;

      const fade = flat ? 0 : clamp((p - 0.04) / 0.2);
      copy.style.opacity = String(1 - fade);
      copy.style.transform = `translateY(${(-fade * 70).toFixed(1)}px)`;
      copy.style.visibility = fade === 1 ? 'hidden' : 'visible';
    };

    const progress = () => {
      if (flat) return 0;
      const travel = hero.offsetHeight - stage.offsetHeight;
      return clamp((stage.getBoundingClientRect().top - hero.getBoundingClientRect().top) / travel);
    };

    const tick = (time: number) => {
      started ||= time;
      const goal = progress();
      // Sahifa pastdan ochilsa yoki sakrab o'tilsa, birdan to'g'ri holatda turadi
      shown = shown < 0 ? goal : shown + (goal - shown) * 0.16;
      if (Math.abs(goal - shown) < 0.0005) shown = goal;
      pointer.x += (target.x - pointer.x) * 0.09;
      pointer.y += (target.y - pointer.y) * 0.09;
      pointer.power += (target.power - pointer.power) * 0.06;
      place(shown, 1 - (1 - clamp((time - started) / 1500)) ** 4, time);
      if (shown < 0.8) drawWall(time);
      raf = requestAnimationFrame(tick);
    };

    const measure = () => {
      flat = reduced || window.innerHeight < 640;
      hero.classList.toggle('is-flat', flat);
      width = stage.clientWidth;
      height = stage.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      // copy skrollda surilgani uchun o'rinni offset bilan o'lchaymiz
      const h = slot.offsetHeight;
      const w = Math.min(h * 0.78, width * 0.8, 520);
      gate = { x: (width - w) / 2, y: height - h, w, h: h + 2 };
      leaves.style.width = `${gate.w}px`;
      leaves.style.height = `${gate.h}px`;
      drawWall(reduced ? 2600 : performance.now());
      if (reduced) place(0, 1, 0);
    };
    const resize = new ResizeObserver(measure);
    resize.observe(stage);
    resize.observe(slot);

    let visible = false;
    const run = () => {
      cancelAnimationFrame(raf);
      if (visible && !document.hidden && !reduced) raf = requestAnimationFrame(tick);
    };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); });
    observer.observe(hero);
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const rect = stage.getBoundingClientRect();
      target.x = e.clientX - rect.left;
      target.y = e.clientY - rect.top;
      if (pointer.power < 0.05) { pointer.x = target.x; pointer.y = target.y; }
      target.power = 1;
    };
    const onLeave = () => { target.power = 0; };
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerleave', onLeave);
    document.addEventListener('visibilitychange', run);
    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      observer.disconnect();
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', run);
    };
  }, []);

  return { heroRef, stageRef, canvasRef, copyRef, slotRef, frameRef, roomRef, leavesRef, coreRef };
}

function Hero({ onShowCourses }: { onShowCourses: () => void }) {
  const { user } = useAuth();
  const scene = useGateScene();

  return (
    <section ref={scene.heroRef} className="h-hero relative bg-[#101B4D]">
      <div ref={scene.stageRef} className="h-stage sticky top-0 flex flex-col overflow-hidden text-white">
        <canvas ref={scene.canvasRef} aria-hidden="true" className="h-layer h-full w-full" />
        <div ref={scene.frameRef} aria-hidden="true" className="h-layer bg-[#3158CC]" style={{ clipPath: 'inset(100%)' }} />
        <div ref={scene.roomRef} aria-hidden="true" className="h-layer bg-[#F4F7FB] text-[#101B3F]" style={{ clipPath: 'inset(100%)' }}>
          {DIRECTIONS.map((d) => (
            <span key={d.id} className="h-orbit">
              <span className="h-star flex h-full w-full items-center justify-center" style={{ background: d.room, color: d.ink }}><Logo direction={d} className="h-9 w-9" /></span>
            </span>
          ))}
          <div ref={scene.coreRef} className="absolute left-0 top-0 flex h-[400px] w-[400px] flex-col items-center justify-center">
            <span className="h-star absolute inset-0 bg-[#F4B942]" />
            <span className="relative text-[150px] font-extrabold leading-none tracking-[-0.05em]">{DIRECTIONS.length}</span>
            <span className="relative text-[40px] font-bold leading-tight">ta yangi kurs</span>
          </div>
          <div ref={scene.leavesRef} className="h-leaves">
            <span className="h-leaf is-left"><span className="h-knob right-3" /></span>
            <span className="h-leaf is-right"><span className="h-knob left-3" /></span>
          </div>
        </div>

        <div ref={scene.copyRef} className={`${WRAP} relative shrink-0 pt-24 text-center sm:pt-28 lg:pt-[7.25rem]`}>
          <h1 className="text-[clamp(2.7rem,6.1vw,7rem)] font-extrabold leading-[1.02] tracking-[-0.045em]">
            {['Kelajagingizni', 'biz', 'bilan', 'quring'].map((word, i) => (
              <span key={word}><span className="h-word"><span style={{ animationDelay: `${0.1 + i * 0.09}s` }}>{word}</span></span>{' '}</span>
            ))}
          </h1>
          <p className="h-fade mx-auto mt-4 max-w-xl text-balance text-lg leading-relaxed text-[#D5DFF7] md:text-xl" style={{ animationDelay: '.5s' }}>
            Dasturlash, dizayn, Excel va ingliz tili o'zbek tilida. Kurslar tez orada ochiladi.
          </p>
          <div className="h-fade mt-6 flex justify-center gap-2.5 sm:gap-3" style={{ animationDelay: '.65s' }}>
            <button type="button" onClick={onShowCourses} className="h-cta flex h-14 items-center rounded-full bg-[#F4B942] whitespace-nowrap px-[3vw] text-[clamp(13px,4vw,17px)] font-bold text-[#101B3F] sm:px-8 sm:text-lg">Kurslarni ko'rish</button>
            <Link to={user ? '/profile' : '/register'} className="flex h-14 items-center rounded-full border border-[#8FA5E6] bg-[#101B4D] whitespace-nowrap px-[3vw] text-[clamp(13px,4vw,17px)] font-bold transition-colors duration-300 hover:border-white hover:bg-white hover:text-[#101B3F] sm:px-8 sm:text-lg">{user ? 'Profilim' : "Ro'yxatdan o'tish"}</Link>
          </div>
        </div>
        {/* Eshikning o'rni: qolgan balandlikni egallaydi */}
        <div ref={scene.slotRef} aria-hidden="true" className="pointer-events-none mt-10 min-h-[250px] flex-1 sm:mt-12" />
      </div>
    </section>
  );
}

/** Element ekranga kirganda bir marta true bo'ladi. */
function useInView<T extends Element>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setInView(true);
        observer.disconnect();
      }
    }, { threshold: 0.12 });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return [ref, inView] as const;
}

/* ---------- Hozir ochiq turgan o'yinlar ---------- */

const GAMES = [
  ['typing', 'Tez yozish', Keyboard], ['math', 'Matematika', Calculator], ['memory', 'Xotira', LayoutGrid], ['reaction', 'Reaksiya', Zap], ['guess', 'Son topish', Target],
  ['scramble', "So'z topish", Shuffle], ['quiz', 'Mantiq', Brain], ['clicker', 'Klik tezligi', MousePointerClick], ['stroop', "Rang va so'z", Palette], ['sequence', 'Ketma-ketlik', ListOrdered],
] as const;

function GamesBand() {
  const [ref, inView] = useInView<HTMLUListElement>();
  return (
    <section aria-labelledby="games-title" className="relative overflow-hidden bg-[#17A3A0] text-[#0A1236]">
      <div aria-hidden="true" className="h-layer" style={{ backgroundImage: GAME_WALL, backgroundSize: '96px 96px', backgroundPosition: 'center' }} />
      <div className={`${WRAP} relative grid items-center gap-12 py-20 lg:grid-cols-[1fr_1.35fr] lg:gap-16 lg:py-28`}>
        <div>
          <h2 id="games-title" className="max-w-xl text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] md:text-6xl 2xl:text-7xl">Kurslargacha miyangizni qizdiring</h2>
          <p className="mt-5 max-w-md text-lg font-medium leading-relaxed md:text-xl">{GAMES.length} ta aqliy o'yin hozir ochiq va bepul. Rekord qo'ying, keyin uni yangilang.</p>
          <Link to="/games" className="mt-8 inline-flex h-16 items-center rounded-full bg-[#101B4D] px-9 text-lg font-bold text-white transition-colors duration-300 hover:bg-white hover:text-[#101B3F]">O'yinlarni ochish</Link>
        </div>
        <ul ref={ref} className={`h-games flex flex-wrap gap-y-6 sm:grid sm:grid-cols-5 sm:gap-x-4 sm:gap-y-8 ${inView ? 'is-in' : ''}`}>
          {GAMES.map(([id, name, Icon], i) => (
            <li key={id}>
              <Link to={`/games?oyin=${id}`} className="h-game flex flex-col items-center rounded-xl text-center" style={{ animationDelay: `${i * 0.06}s` }}>
                <span className="relative flex aspect-square w-full max-w-[72px] items-center sm:max-w-[128px] justify-center">
                  <span aria-hidden="true" className="h-star absolute inset-0 bg-[#101B4D]" />
                  <Icon aria-hidden="true" className="relative h-[38%] w-[38%] text-white" strokeWidth={1.8} />
                </span>
                <span className="mt-2.5 text-[13px] font-bold leading-tight sm:text-base">{name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------- Skroll bilan yig'iladigan yulduz ---------- */

const STEPS = [
  { title: "O'z vaqtingizda o'qing", text: 'Darslar istalgan vaqtda, telefon yoki kompyuterdan ochiladi.' },
  { title: 'Mentordan yordam oling', text: "Tushunmagan joyingizni so'raysiz va jonli javob olasiz." },
  { title: 'Amalda mustahkamlang', text: 'Har bir mavzuni amaliy loyiha bilan yakunlaysiz.' },
  { title: "Sertifikatni qo'lga kiriting", text: 'Kurs tugagach, bilimingizni tasdiqlovchi hujjat beriladi.' },
];
const PETAL_COLORS = ['#F4B942', '#3158CC', '#17A3A0', '#5E82EA'];

const PETALS = Array.from({ length: 8 }, (_, k) => {
  const point = (deg: number, r: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return `${(r * Math.cos(a)).toFixed(2)},${(r * Math.sin(a)).toFixed(2)}`;
  };
  const angle = k * 45 + 22.5;
  const rad = ((angle - 90) * Math.PI) / 180;
  return {
    points: [point(angle, 7), point(angle - 22.5, 76.54), point(angle, 100), point(angle + 22.5, 76.54)].join(' '),
    out: `translate(${(Math.cos(rad) * 34).toFixed(1)}px, ${(Math.sin(rad) * 34).toFixed(1)}px) scale(.82)`,
  };
});

function ProgressStar({ step, className }: { step: number; className: string }) {
  const filled = (step + 1) * 2;
  return (
    <svg viewBox="-140 -140 280 280" className={className} aria-hidden="true">
      {PETALS.map((petal, k) => {
        const on = k < filled;
        return (
          <polygon
            key={k}
            points={petal.points}
            className="petal"
            fill={PETAL_COLORS[Math.floor(k / 2)]}
            style={{ transform: on ? 'none' : petal.out, opacity: on ? 1 : 0.16, transitionDelay: on ? `${(k % 2) * 90}ms` : '0ms' }}
          />
        );
      })}
    </svg>
  );
}

function LearningPath() {
  const [active, setActive] = useState(0);
  const itemsRef = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => { if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.step)); }),
      { rootMargin: '-50% 0px -50% 0px' },
    );
    itemsRef.current.forEach((item) => item && observer.observe(item));
    return () => observer.disconnect();
  }, []);

  return (
    <section className="bg-[#101B4D] text-white">
      <div className="mx-auto grid max-w-[1360px] 2xl:max-w-[1600px] px-5 pt-24 sm:px-10 lg:grid-cols-2 lg:gap-20 lg:pt-0">
        <div className="lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:justify-center">
          <h2 className="max-w-lg text-4xl font-extrabold leading-[1.08] tracking-[-0.03em] md:text-6xl 2xl:text-7xl">Har bir qadam yulduzingizni to'ldiradi</h2>
          <ProgressStar step={active} className="-ml-8 mt-4 hidden max-h-[58vh] w-full max-w-[480px] lg:block" />
        </div>
        <ol className="pb-24 pt-12 lg:py-[22vh]">
          {STEPS.map((step, i) => (
            <li key={step.title} data-step={i} ref={(el) => { itemsRef.current[i] = el; }} className="flex items-center gap-5 py-7 lg:min-h-[56vh] lg:py-0">
              <ProgressStar step={i} className="w-24 shrink-0 lg:hidden" />
              <div>
                <h3 className={`text-2xl font-bold tracking-tight transition-colors duration-700 md:text-4xl lg:text-5xl lg:font-extrabold ${active === i ? 'lg:text-white' : 'lg:text-[#8094D8]'}`}>{step.title}</h3>
                <p className={`mt-2 max-w-md text-lg leading-relaxed text-[#C9D5F2] transition-colors duration-700 lg:mt-4 lg:text-xl ${active === i ? '' : 'lg:text-[#8094D8]'}`}>{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------- Sahifa ---------- */

const FOOTER_LINKS = [['/courses', 'Kurslar'], ['/games', "O'yinlar"], ['/terms', 'Foydalanish shartlari'], ['/privacy', 'Maxfiylik']];

export function Home() {
  const coursesRef = useRef<HTMLElement>(null);
  const [headRef, headIn] = useInView<HTMLDivElement>();
  const [doorsRef, doorsIn] = useInView<HTMLDivElement>();

  const showCourses = () => coursesRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });

  return (
    <div className="premium min-h-screen">
      <style>{homeStyles}</style>
      <Header />

      <main>
        <Hero onShowCourses={showCourses} />

        <section ref={coursesRef} aria-labelledby="courses-title" className="relative scroll-mt-16 overflow-hidden bg-[#F4F7FB]">
          <div className={`${WRAP} py-20 lg:py-28`}>
            <div ref={headRef} className={`h-reveal flex flex-wrap items-end justify-between gap-x-8 gap-y-3 ${headIn ? 'is-in' : ''}`}>
              <h2 id="courses-title" className="text-4xl font-extrabold tracking-[-0.03em] md:text-6xl 2xl:text-7xl">Tez orada ochiladi</h2>
              <Link to="/courses" className="py-2 text-lg font-semibold text-[#2443A8] underline decoration-2 underline-offset-[6px] transition-all duration-300 hover:text-[#101B3F] hover:underline-offset-[10px]">Barcha {DIRECTIONS.length} ta kursni ko'rish</Link>
            </div>
            <div ref={doorsRef} className="mt-12 min-h-[380px]">{doorsIn && <CourseDoors items={doors} light />}</div>
          </div>
        </section>

        <GamesBand />

        <LearningPath />

        <section className="overflow-hidden bg-[#101B4D]">
          <div className="relative">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="arch-grow absolute inset-0 h-full w-full origin-bottom" aria-hidden="true">
              <path d="M0 101V42C0 27 26 15 50 0C74 15 100 27 100 42V101Z" fill="#F4B942" />
            </svg>
            <div className="relative mx-auto flex max-w-5xl flex-col items-center px-5 pb-20 pt-44 text-center md:pb-28 md:pt-72">
              <h2 className="text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] md:text-6xl">Kurslar qachon ochilishini so'rang</h2>
              <a href={TEL} className="mt-8 whitespace-nowrap text-[clamp(2rem,8vw,6.5rem)] font-extrabold leading-tight tracking-[-0.04em] tabular-nums">{PHONE}</a>
              <a href={TEL} className="mt-8 flex h-16 items-center rounded-full bg-[#101B4D] px-10 text-lg font-bold text-white transition-transform duration-500 hover:scale-105">Qo'ng'iroq qilish</a>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-[#F4B942]">
        <div className={`${WRAP} flex flex-col items-center justify-between gap-x-8 gap-y-3 border-t-2 border-[#101B3F]/15 py-6 text-[#101B3F] md:flex-row`}>
          <p className="font-bold">Erkinov O'quv markazi</p>
          <nav aria-label="Sahifa osti" className="flex flex-wrap justify-center gap-x-6">
            {FOOTER_LINKS.map(([to, label]) => <Link key={to} to={to} className="flex min-h-11 items-center font-medium underline-offset-4 hover:underline">{label}</Link>)}
          </nav>
        </div>
      </footer>
    </div>
  );
}
