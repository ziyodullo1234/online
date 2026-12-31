import { CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { Award, Check, Download, LogOut } from 'lucide-react';
import { Header } from '../components/Header';
import { CourseImage } from '../components/CourseImage';
import { Course, courses, getCategory, getLevelName } from '../components/courseMeta';
import { useAuth } from '../context/AuthContext';
import { DIRECTIONS, Logo } from './Courses';
import { Game, GAMES, readRecords } from './Games';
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
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const profileStyles = `
.p-star { clip-path: ${STAR}; transition: transform .7s ${EASE}, background-color .3s ease; }
.p-lesson:hover .p-star { transform: rotate(45deg) scale(1.12); }
.p-lesson:hover .p-star.is-todo { background: #2443A8; color: #fff; }
.p-course { transition: transform .6s ${EASE}, box-shadow .6s ${EASE}; }
.p-course:hover { transform: translateY(-6px); box-shadow: 0 28px 50px -26px rgba(20, 35, 92, .5); }
.p-course img { transition: transform 1.1s ${EASE}; }
.p-course:hover img { transform: scale(1.06); }
.p-bar { transform-origin: left; transition: transform 1.4s ${EASE} .2s; }
.p-arch { clip-path: url(#p-arch-shape); transition: transform .7s ${EASE}; }
.p-cert:hover .p-arch { transform: translateY(-10px); }
.p-cert .p-star { transition: transform 1s ${EASE}; }
.p-cert:hover .p-star { transform: rotate(180deg); }

.p-layer { transform-box: view-box; transform-origin: 200px 200px; transform: rotate(calc(var(--base) + var(--twist, 0deg) * var(--turn))); cursor: pointer; }
.p-layer path { transition: fill .6s ease; }
.p-rosette.has-active .p-layer:not(.is-active) { opacity: .38; }
.p-layer { transition: opacity .3s ease; }
.p-grow { transform-box: view-box; transform-origin: 200px 200px; }
.p-button { transition: transform .5s ${EASE}, background-color .3s ease, color .3s ease; }
.p-button:hover { transform: scale(1.04); }

.p-record { transition: transform .6s ${EASE}, background-color .3s ease; }
.p-record:hover { transform: translateY(-6px); }
.p-record .p-tile { clip-path: ${STAR}; transition: transform .8s ${EASE}; }
.p-record:hover .p-tile { transform: rotate(90deg) scale(1.12); }
.p-record:focus-visible, .p-place:focus-visible { outline: 3px solid #F4B942 !important; outline-offset: 4px; }
.p-place { transition: transform .6s ${EASE}; }
.p-place:hover { transform: translateY(-6px); }
.p-place .p-badge { clip-path: ${STAR}; transition: transform .9s ${EASE}; }
.p-place:hover .p-badge { transform: rotate(90deg) scale(1.08); }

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
  .p-games .p-game { opacity: 0; }
  .p-games.is-in .p-game { opacity: 1; animation: p-game .9s ${EASE} backwards; }
  .p-reveal { opacity: 0; transform: translateY(40px); transition: opacity .9s ${EASE}, transform .9s ${EASE}; }
  .p-reveal.is-in { opacity: 1; transform: none; }
  .p-reveal.is-in .p-lesson { animation: p-lesson .8s ${EASE} backwards; }
}
@media (prefers-reduced-motion: reduce) {
  .p-star, .p-course, .p-course img, .p-bar, .p-arch, .p-leaf, .p-tile, .p-badge, .p-button, .p-record, .p-place, .p-layer, .p-layer path { transition: none !important; }
}
@keyframes p-word { from { transform: translateY(110%) rotate(4deg); } }
@keyframes p-fade { from { opacity: 0; transform: translateY(24px); } }
@keyframes p-game { from { opacity: 0; transform: translateY(60px) scale(.92); } }
@keyframes p-grow { from { opacity: 0; transform: scale(0) rotate(-140deg); } }
@keyframes p-lesson { from { opacity: 0; transform: scale(.2) rotate(-120deg); } }
`;

interface Lesson { id: string; titleUz?: string; title?: string; test?: unknown }
interface Progress { completedLessons?: string[]; certificateIssued?: boolean }
interface ProfileUser {
  name?: string;
  email?: string;
  progress?: Record<string, Progress | undefined>;
  enrolledCourses?: string[];
}

/** Yozilish sahifasida band qilingan joylar */
const readPlaces = () => {
  let bookings: Record<string, unknown> = {};
  try {
    bookings = JSON.parse(localStorage.getItem('lms_bookings') ?? '{}') ?? {};
  } catch { /* yozuv buzilgan bo'lsa, ro'yxat bo'sh ko'rinadi */ }
  return DIRECTIONS.filter((d) => bookings[d.id]);
};

/** Element ekranga kirganda bir marta true bo'ladi */
function useInView<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setInView(true);
      observer.disconnect();
    }, { threshold: 0.12 });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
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

interface Layer { game: Game; path: string; marks: string; base: number; turn: number; tone: string }
const CENTER = 200;

/** Bir xil matn har doim bir xil sonlar ketma-ketligini beradi */
const seeded = (text: string) => {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822519) + 0x6d2b79f5;
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  };
};
const at = (radius: number, angle: number) => `${(CENTER + radius * Math.cos(angle)).toFixed(2)} ${(CENTER + radius * Math.sin(angle)).toFixed(2)}`;
const starShape = (points: number, radius: number, ratio: number) =>
  `M${Array.from({ length: points * 2 }, (_, i) => at(i % 2 ? radius * ratio : radius, (i * Math.PI) / points)).join('L')}Z`;

/** 10 ta o'yin = 10 ta qatlam, tashqaridan ichkariga */
const makeLayers = (name: string): Layer[] => {
  const next = seeded(name.toLowerCase());
  const games = [...GAMES];
  for (let i = games.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [games[i], games[j]] = [games[j], games[i]];
  }
  return games.map((game, i) => {
    const radius = 198 * 0.876 ** i;
    const points = next() < 0.5 ? 8 : 16;
    const ratio = points === 8 ? 0.77 + next() * 0.09 : 0.83 + next() * 0.08;
    // Har bir uchidagi mayda bezak: romb, uchburchak yoki bezaksiz
    const kind = Math.floor(next() * 3);
    const size = radius * 0.04;
    const marks = kind === 2 ? '' : Array.from({ length: points }, (_, n) => {
      const a = (n * 2 * Math.PI) / points;
      const side = size / (radius * 0.9);
      return kind === 0
        ? `M${at(radius * 0.9 + size, a)}L${at(radius * 0.9, a + side)}L${at(radius * 0.9 - size, a)}L${at(radius * 0.9, a - side)}Z`
        : `M${at(radius * 0.9 + size, a)}L${at(radius * 0.9 - size, a + side * 1.2)}L${at(radius * 0.9 - size, a - side * 1.2)}Z`;
    }).join('');
    return { game, path: starShape(points, radius, ratio), marks, base: Math.floor(next() * 4) * 11.25, turn: (i % 2 ? -1 : 1) * (0.6 + next()), tone: i % 2 ? '#1A2A6B' : '#23388F' };
  });
};
// Ketma-ketlik o'yinining to'q rangi ko'k devorda yo'qolib ketmasligi uchun naqshda ochroq
const paint = (game: Game) => (game.id === 'sequence' ? '#8FB0FF' : game.room);
const paintInk = (game: Game) => (game.id === 'sequence' ? '#101B4D' : game.ink);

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

function Rosette({ layers, records, initials }: { layers: Layer[]; records: Record<string, number>; initials: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const navigate = useNavigate();
  const [active, setActive] = useState<Game | null>(null);
  const lit = layers.filter((l) => records[l.game.id] > 0).length;

  // Qatlamlar kaleydoskopdek buraladi: sichqonchaga, telefonda skrollga qarab
  useEffect(() => {
    const svg = ref.current!;
    if (prefersReducedMotion()) return;
    let frame = 0;
    let goal = 0;
    let twist = 0;
    const tick = () => {
      twist += (goal - twist) * 0.07;
      svg.style.setProperty('--twist', `${twist.toFixed(3)}deg`);
      frame = Math.abs(goal - twist) > 0.02 ? requestAnimationFrame(tick) : 0;
    };
    const aim = (degrees: number) => {
      goal = degrees;
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const onMove = (e: PointerEvent) => { if (e.pointerType === 'mouse' && window.scrollY < window.innerHeight) aim((e.clientX / window.innerWidth - 0.5) * 44); };
    const onScroll = () => { if (window.scrollY < window.innerHeight * 1.3) aim(window.scrollY * 0.07); };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <figure className="mx-auto w-full max-w-[430px] lg:max-w-[min(620px,72svh)]">
      <svg ref={ref} viewBox="0 0 400 400" role="img" aria-label={`Shaxsiy naqshingiz, 10 ta qatlamdan ${lit} tasi bo'yalgan`} className={`p-rosette block w-full overflow-visible ${active ? 'has-active' : ''}`} onPointerLeave={() => setActive(null)}>
        {layers.map((l, i) => {
          const on = records[l.game.id] > 0;
          return (
            <g key={l.game.id} className="p-grow" style={{ animationDelay: `${0.1 + (layers.length - i) * 0.07}s` }}>
              <g
                className={`p-layer ${active === l.game ? 'is-active' : ''}`}
                style={{ '--base': `${l.base}deg`, '--turn': l.turn } as CSSProperties}
                onPointerEnter={(e) => { if (e.pointerType === 'mouse') setActive(l.game); }}
                onClick={() => (active === l.game ? navigate(`/games?oyin=${l.game.id}`) : setActive(l.game))}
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
      <figcaption className="mt-5 min-h-14 text-center text-lg leading-snug text-[#D5DFF7]" aria-hidden="true">
        {active
          ? <><strong className="text-white">{active.name}</strong>: {records[active.id] > 0 ? `${records[active.id]} ${active.unit}` : "bu qatlam hali bo'yalmagan"}</>
          : `Bu naqsh ismingizdan chiqqan. ${lit === layers.length ? "Barcha qatlamlari bo'yalgan." : `10 ta qatlamdan ${lit} tasi bo'yalgan.`}`}
      </figcaption>
    </figure>
  );
}

interface Enrolled { course: Course; lessons: Lesson[]; completed: string[]; percent: number; finished: boolean }

function CourseRow({ course, lessons, completed, percent, finished }: Enrolled) {
  const { ref, inView } = useInView<HTMLElement>();
  const next = lessons.find((l) => !completed.includes(l.id) && l.test);
  const button = 'flex h-14 items-center justify-center rounded-full px-7 text-lg font-bold transition-colors duration-300';

  return (
    <article ref={ref} className={`p-reveal ${inView ? 'is-in' : ''}`}>
      <div className="p-course grid overflow-hidden rounded-3xl bg-white md:grid-cols-[300px_1fr] lg:grid-cols-[380px_1fr]">
        <Link to={`/course/${course.id}`} tabIndex={-1} aria-hidden="true" className="block h-52 overflow-hidden md:h-full md:min-h-[300px]">
          <CourseImage course={course} className="h-full w-full" />
        </Link>
        <div className="flex min-w-0 flex-col p-6 sm:p-9">
          <p className="text-[#56617F]">{getCategory(course.category)?.name ?? course.category}, {getLevelName(course.level).toLowerCase()}</p>
          <div className="mt-1 flex items-start justify-between gap-6">
            <h3 className="min-w-0 text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
              <Link to={`/course/${course.id}`} className="transition-colors duration-300 hover:text-[#2443A8]">{course.titleUz}</Link>
            </h3>
            {lessons.length > 0 && <span className="text-2xl font-extrabold tabular-nums text-[#2443A8] sm:text-3xl">{percent}%</span>}
          </div>
          {lessons.length > 0 && <div className="mt-5 h-3 overflow-hidden rounded-full bg-[#E3EAF6]" role="progressbar" aria-label={`${course.titleUz} jarayoni`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
            <div className={`p-bar h-full rounded-full ${finished ? 'bg-[#17A3A0]' : 'bg-[#F4B942]'}`} style={{ transform: `scaleX(${inView ? percent / 100 : 0})` }} />
          </div>}

          {lessons.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-2" aria-label="Darslar">
              {lessons.map((lesson, i) => {
                const done = completed.includes(lesson.id);
                const title = `${i + 1}-dars: ${lesson.titleUz ?? lesson.title ?? ''}${done ? ', tugatilgan' : ''}`;
                const star = (
                  <span className={`p-star flex h-12 w-12 items-center justify-center font-bold ${done ? 'bg-[#17A3A0] text-[#0A1236]' : 'is-todo bg-[#DCE5F5] text-[#101B3F]'}`}>
                    {done ? <Check className="h-5 w-5" strokeWidth={3} /> : i + 1}
                  </span>
                );
                return (
                  <li key={lesson.id} className="p-lesson" style={{ animationDelay: `${0.25 + Math.min(i, 14) * 0.05}s` }}>
                    {lesson.test
                      ? <Link to={`/test/${course.id}/${lesson.id}`} title={title} aria-label={`${title}, testni ochish`} className="block rounded-lg">{star}</Link>
                      : <span title={title}><span className="sr-only">{title}</span><span aria-hidden="true">{star}</span></span>}
                  </li>
                );
              })}
            </ul>
          )}

          <div className="mt-auto flex flex-col gap-3 pt-7 sm:flex-row">
            {finished
              ? <Link to={`/certificate/${course.id}`} className={`${button} bg-[#F4B942] text-[#101B3F] hover:bg-[#14235C] hover:text-white`}>Sertifikatni olish</Link>
              : next && <Link to={`/test/${course.id}/${next.id}`} className={`${button} bg-[#2443A8] text-white hover:bg-[#14235C]`}>{lessons.indexOf(next) + 1}-dars testi</Link>}
            <Link to={`/course/${course.id}`} className={`${button} bg-[#E3EAF6] hover:bg-[#CBD6EA]`}>Kursni ochish</Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export function Profile() {
  const auth = useAuth();
  const user = auth.user as unknown as ProfileUser | null;
  const [records] = useState(readRecords);
  const [places] = useState(readPlaces);
  const gamesView = useInView<HTMLElement>();
  const gateView = useInView<HTMLDivElement>();
  const name = user?.name?.trim() || "O'quvchi";
  const layers = useMemo(() => makeLayers(name), [name]);

  if (!user) return <Navigate to="/login" replace />;

  const progress = user.progress ?? {};
  const enrolled: Enrolled[] = courses
    .filter((c) => progress[c.id] || user.enrolledCourses?.includes(c.id))
    .map((course) => {
      const lessons = (course as Course & { lessons?: Lesson[] }).lessons ?? [];
      const completed = lessons.map((l) => l.id).filter((id) => progress[course.id]?.completedLessons?.includes(id));
      return {
        course,
        lessons,
        completed,
        percent: lessons.length ? Math.round((completed.length / lessons.length) * 100) : 0,
        finished: lessons.length > 0 && completed.length === lessons.length,
      };
    })
    // Davom etayotgan kurslar oldinda turadi
    .sort((a, b) => Number(a.finished) - Number(b.finished) || b.percent - a.percent);

  const total = enrolled.reduce((sum, e) => sum + e.lessons.length, 0);
  const done = enrolled.reduce((sum, e) => sum + e.completed.length, 0);
  const finished = enrolled.filter((e) => e.finished);
  const initials = name.split(/\s+/).map((word) => word[0]).slice(0, 2).join('').toUpperCase();
  // Uzun ism satr o'rtasidan bo'linmasligi uchun harf o'lchami eng uzun so'zga moslanadi
  const longest = Math.max(...name.split(/\s+/).map((word) => word.length));
  const current = enrolled.find((e) => !e.finished);
  const played = GAMES.filter((g) => records[g.id] > 0).length;
  const mainButton = 'p-button flex h-16 items-center rounded-full bg-[#F4B942] px-8 text-lg font-bold text-[#101B3F] hover:bg-white';
  const phone = (user as { phone?: string }).phone;

  return (
    <div className="premium min-h-screen">
      <style>{profileStyles}</style>
      <Header />

      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <clipPath id="p-arch-shape" clipPathUnits="objectBoundingBox">
          <path d="M0 1V.4C0 .24 .26 .15 .5 0C.74 .15 1 .24 1 .4V1Z" />
        </clipPath>
      </svg>

      <section className="relative overflow-hidden bg-[#101B4D] text-white">
        <div className="mx-auto grid max-w-[1360px] items-center gap-x-12 gap-y-8 px-5 pb-14 pt-10 sm:px-10 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[1.15fr_1fr] lg:py-10 2xl:max-w-[1600px]">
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
              <p className="mt-6 max-w-lg text-xl leading-relaxed text-[#D5DFF7]">
                {total > 0 && done === total
                  ? `Barcha ${total} ta darsni tugatdingiz.`
                  : enrolled.length
                    ? `${enrolled.length} ta kursda o'qiyapsiz.${total > 0 ? ` ${total} ta darsdan ${done} tasini tugatdingiz.` : ''}`
                    : places.length
                      ? `${places.length} ta kursda joyingiz band. Ochilishi bilan boshlaysiz.`
                      : played === GAMES.length
                        ? "Kurslar tez orada ochiladi. Naqshingiz esa allaqachon to'liq bo'yalgan."
                        : "Kurslar tez orada ochiladi. Ungacha o'yin o'ynab, naqshingizni bo'yang."}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                {current
                  ? <Link to={`/course/${current.course.id}`} className={mainButton}>Davom ettirish</Link>
                  : <Link to="/games" className={mainButton}>{played ? "O'yinlarni ochish" : "Naqshni bo'yash"}</Link>}
                <button type="button" onClick={() => downloadRosette(layers, records, name, initials)} className="p-button flex h-16 items-center gap-2.5 rounded-full bg-[#23388F] px-7 text-lg font-bold hover:bg-white hover:text-[#101B3F]">
                  <Download aria-hidden="true" className="h-5 w-5" /> Naqshni saqlash
                </button>
              </div>
              <button type="button" onClick={() => auth.logout()} className="mt-4 flex h-12 items-center gap-2.5 text-lg font-semibold text-[#C9D5F2] underline-offset-4 hover:text-white hover:underline">
                <LogOut aria-hidden="true" className="h-5 w-5" /> Hisobdan chiqish
              </button>
            </div>
          </div>
          <Rosette layers={layers} records={records} initials={initials} />
        </div>
      </section>

      <main className="bg-[#E9EFFA]">
        <section aria-labelledby="my-courses" className="mx-auto max-w-[1360px] px-5 py-20 sm:px-10 lg:py-28 2xl:max-w-[1600px]">
          <h2 id="my-courses" className="text-4xl font-extrabold tracking-[-0.03em] md:text-6xl">Kurslarim</h2>
          {places.length > 0 && (
            <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
              {places.map((d) => (
                <li key={d.id}>
                  <Link to={`/payment/${d.id}`} className="p-place relative flex h-full min-h-[210px] flex-col justify-between overflow-hidden rounded-3xl p-6 sm:min-h-[270px] sm:p-8" style={{ background: d.room, color: d.ink }}>
                    <span aria-hidden="true" className="absolute right-5 top-5 flex h-28 w-28 items-center justify-center sm:right-6 sm:top-6 sm:h-36 sm:w-36" style={{ color: d.room }}>
                      <span className="p-badge absolute inset-0" style={{ background: d.ink }} />
                      <Logo direction={d} className="relative h-11 w-11 sm:h-14 sm:w-14" />
                    </span>
                    <span className="text-lg font-bold">Tez orada</span>
                    <span>
                      <span className="block text-4xl font-extrabold leading-none tracking-[-0.03em] sm:text-5xl">{d.name}</span>
                      <span className="mt-3 flex items-center gap-2 text-lg font-bold"><Check aria-hidden="true" className="h-5 w-5" strokeWidth={3} /> Joyingiz band</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {enrolled.length > 0 && (
            <div className="mt-10 grid gap-6 lg:gap-8">
              {enrolled.map((item) => <CourseRow key={item.course.id} {...item} />)}
            </div>
          )}
          {!places.length && !enrolled.length && (
            <div className="mt-5">
              <p className="max-w-xl text-lg leading-relaxed text-[#56617F] md:text-xl">Hali kurs tanlamadingiz. Joyingizni oldindan band qilsangiz, kurs shu yerda turadi.</p>
              <Link to="/courses" className="p-button mt-7 inline-flex h-16 items-center rounded-full bg-[#2443A8] px-9 text-lg font-bold text-white hover:bg-[#14235C]">Kurs tanlash</Link>
            </div>
          )}
        </section>

        <section ref={gamesView.ref} aria-labelledby="my-records" className={`p-games overflow-clip bg-[#101B4D] text-white ${gamesView.inView ? 'is-in' : ''}`}>
          <div className="mx-auto max-w-[1360px] px-4 py-20 sm:px-10 lg:py-28 2xl:max-w-[1600px]">
            <h2 id="my-records" className="px-1 text-4xl font-extrabold tracking-[-0.03em] md:text-6xl">O'yin rekordlarim</h2>
            <p className="mt-4 max-w-xl px-1 text-lg leading-relaxed text-[#D5DFF7] md:text-xl">
              {played === GAMES.length ? "Naqshingiz to'liq bo'yaldi. Endi rekordlaringizni yangilang." : "Har bir rekord naqshingizning bitta qatlamini bo'yaydi."}
            </p>
            <ul className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:mt-12 lg:grid-cols-5">
              {GAMES.map((g, i) => {
                const value = records[g.id];
                return (
                  <li key={g.id} className="p-game md:max-lg:last:col-start-2" style={{ animationDelay: `${i * 0.06}s` }}>
                    <Link to={`/games?oyin=${g.id}`} className={`p-record flex h-[168px] flex-col justify-between rounded-[1.75rem] p-4 sm:h-[230px] sm:p-6 ${value ? '' : 'bg-[#1A2A6B] hover:bg-[#23388F]'}`} style={value ? { background: g.room, color: g.ink } : undefined}>
                      <span className="flex items-start justify-between gap-2">
                        <span className="text-lg font-extrabold leading-tight tracking-tight sm:text-xl">{g.name}</span>
                        <span aria-hidden="true" className="relative flex h-11 w-11 shrink-0 items-center max-[359px]:hidden justify-center sm:h-14 sm:w-14" style={{ color: value ? g.room : '#C9D5F2' }}>
                          <span className="p-tile absolute inset-0" style={{ background: value ? g.ink : '#2F47A6' }} />
                          <g.icon className="relative h-[42%] w-[42%]" strokeWidth={2} />
                        </span>
                      </span>
                      {value > 0
                        ? <span><span className="block text-5xl font-extrabold leading-none tracking-[-0.04em] sm:text-7xl"><CountUp value={value} run={gamesView.inView} delay={i * 60 + 200} /></span><span className="mt-1 block font-semibold sm:text-lg">{g.unit}</span></span>
                        : <span className="text-lg font-semibold text-[#D5DFF7]">Hali rekord yo'q</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section aria-labelledby="my-certificates" className="overflow-clip">
          {finished.length > 0 ? (
            <div className="mx-auto max-w-[1360px] px-5 py-20 sm:px-10 lg:py-28">
              <h2 id="my-certificates" className="text-4xl font-extrabold tracking-[-0.03em] md:text-6xl">Sertifikatlarim</h2>
              <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
                {finished.map(({ course }) => (
                  <Link key={course.id} to={`/certificate/${course.id}`} className="p-cert block rounded-2xl pt-3">
                    <span className="p-arch flex h-[400px] flex-col items-center bg-[#14235C] px-8 pt-24 text-center text-white">
                      <span className="relative flex h-28 w-28 items-center justify-center text-[#101B3F]">
                        <span aria-hidden="true" className="p-star absolute inset-0 bg-[#F4B942]" />
                        <Award aria-hidden="true" className="relative h-12 w-12" strokeWidth={1.75} />
                      </span>
                      <span className="mt-6 text-2xl font-extrabold leading-tight tracking-tight">{course.titleUz}</span>
                      <span className="mt-3 font-semibold text-[#F4B942]">Sertifikatni ochish</span>
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto grid max-w-[1360px] items-end gap-12 px-5 pt-20 sm:px-10 lg:grid-cols-2 lg:pt-28">
              <div className="lg:self-center lg:pb-28">
                <h2 id="my-certificates" className="text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] md:text-6xl">Sertifikatingiz shu eshik ortida</h2>
                <p className="mt-5 max-w-lg text-lg leading-relaxed text-[#56617F] md:text-xl">Kursdagi barcha darslarning testidan o'tsangiz, eshik ochiladi va ismingiz yozilgan sertifikat shu yerda turadi.</p>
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
      </main>
    </div>
  );
}
