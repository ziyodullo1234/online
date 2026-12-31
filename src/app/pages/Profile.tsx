import { CSSProperties, RefObject, useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router';
import {
  Award, Brain, Calculator, Check, Keyboard, LayoutGrid, ListOrdered, LogOut, LucideIcon,
  MousePointerClick, Palette, Shuffle, Target, Zap,
} from 'lucide-react';
import { Header } from '../components/Header';
import { CourseImage } from '../components/CourseImage';
import { Course, courses, getCategory, getLevelName } from '../components/courseMeta';
import { useAuth } from '../context/AuthContext';
import '../styles/premium.css';

const EASE = 'cubic-bezier(.16, 1, .3, 1)';

const starPoints = (r: number, c: number) =>
  Array.from({ length: 16 }, (_, i) => {
    const radius = i % 2 ? r * 0.7654 : r;
    const angle = (i * Math.PI) / 8 - Math.PI / 2;
    return [(c + radius * Math.cos(angle)).toFixed(2), (c + radius * Math.sin(angle)).toFixed(2)];
  });
const STAR = `polygon(${starPoints(50, 50).map(([x, y]) => `${x}% ${y}%`).join(',')})`;
const starPath = (r: number) => `M${starPoints(r, 200).map((p) => p.join(' ')).join('L')}Z`;
const tiles = (fill: string, hole: string) => {
  const star = (r: number, color: string) => `<polygon points='${starPoints(r, 48).map((p) => p.join(',')).join(' ')}' fill='${color}'/>`;
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96'>${star(46, fill)}${star(18, hole)}</svg>`)}")`;
};
const WALL = tiles('#14225C', '#101B4D');
const WALL_LIT = tiles('#2646B0', '#101B4D');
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
.p-ring { transition: stroke-dashoffset 2s ${EASE} .3s; }
.p-arch { clip-path: url(#p-arch-shape); transition: transform .7s ${EASE}; }
.p-cert:hover .p-arch { transform: translateY(-10px); }
.p-cert .p-star { transition: transform 1s ${EASE}; }
.p-cert:hover .p-star { transform: rotate(180deg); }

.p-wall { position: absolute; inset: 0; background-size: 96px 96px; background-position: center top; }
.p-light {
  -webkit-mask-image: radial-gradient(400px circle at var(--lx, 72%) var(--ly, 45%), #000, transparent);
  mask-image: radial-gradient(400px circle at var(--lx, 72%) var(--ly, 45%), #000, transparent);
}
.p-tilt { transform-style: preserve-3d; transform: perspective(900px) rotateX(calc(var(--ty, 0) * -16deg)) rotateY(calc(var(--tx, 0) * 16deg)); }
.p-layer { position: absolute; inset: 0; transform: translateZ(var(--z)); }

.p-game .p-tile { clip-path: ${STAR}; transition: transform .9s ${EASE}, background-color .4s ease; }
.p-game:hover .p-tile { transform: rotate(90deg) scale(1.06); }
.p-game .p-icon { transition: transform .5s ${EASE}; }
.p-game:hover .p-icon { transform: scale(1.14); }

.p-gate-room { clip-path: url(#p-arch-shape); perspective: 1000px; }
.p-leaf { position: absolute; top: 0; bottom: 0; width: 50.3%; background-color: #1A2A6B; background-size: 72px 72px; backface-visibility: hidden; transition: transform 1.6s ${EASE}; }
.p-leaf.is-left { left: 0; transform-origin: left; box-shadow: inset -2px 0 0 #101B4D; background-position: right center; }
.p-leaf.is-right { right: 0; transform-origin: right; box-shadow: inset 2px 0 0 #101B4D; background-position: left center; }
.p-gate.is-in .p-leaf.is-left { transform: rotateY(-58deg); }
.p-gate.is-in .p-leaf.is-right { transform: rotateY(58deg); }
.p-gate.is-in:hover .p-leaf.is-left { transform: rotateY(-80deg); }
.p-gate.is-in:hover .p-leaf.is-right { transform: rotateY(80deg); }
.p-orbit { transform-box: view-box; transform-origin: 200px 200px; }

@media (prefers-reduced-motion: no-preference) {
  .p-word { display: inline-block; overflow: hidden; vertical-align: top; max-width: 100%; padding-bottom: .16em; margin-bottom: -.16em; }
  .p-word > span { display: inline-block; animation: p-word 1.1s ${EASE} backwards; }
  .p-fade { animation: p-fade 1s ${EASE} .35s backwards; }
  .p-medal { animation: p-medal 1.4s ${EASE} .1s backwards; }
  .p-orbit { animation: p-orbit 90s linear infinite; }
  .p-orbit.is-back { animation-duration: 130s; animation-direction: reverse; }
  .p-game { opacity: 0; }
  .p-games.is-in .p-game { opacity: 1; animation: p-game 1s ${EASE} backwards; }
  .p-spark { animation: p-spark 3.6s ease-in-out infinite; }
  .p-reveal { opacity: 0; transform: translateY(40px); transition: opacity .9s ${EASE}, transform .9s ${EASE}; }
  .p-reveal.is-in { opacity: 1; transform: none; }
  .p-reveal.is-in .p-lesson { animation: p-lesson .8s ${EASE} backwards; }
}
@media (prefers-reduced-motion: reduce) {
  .p-star, .p-course, .p-course img, .p-bar, .p-ring, .p-arch, .p-leaf, .p-tile, .p-icon { transition: none !important; }
  .p-tilt { transform: none; }
}
@keyframes p-word { from { transform: translateY(110%) rotate(4deg); } }
@keyframes p-fade { from { opacity: 0; transform: translateY(24px); } }
@keyframes p-medal { from { opacity: 0; transform: scale(.5) rotate(-60deg); } }
@keyframes p-orbit { to { transform: rotate(360deg); } }
@keyframes p-game { from { opacity: 0; transform: translateY(50px) scale(.4) rotate(-90deg); } }
@keyframes p-spark { 0%, 100% { transform: scale(0); } 50% { transform: scale(1) rotate(90deg); } }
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

/** Aqliy o'yinlar sahifasi saqlagan rekordlar */
const GAMES: { id: string; key: string; name: string; unit: string; icon: LucideIcon }[] = [
  { id: 'typing', key: 'bestWpm', name: 'Tez yozish', unit: "so'z/daqiqa", icon: Keyboard },
  { id: 'math', key: 'bestMathScore', name: 'Matematika', unit: 'ball', icon: Calculator },
  { id: 'memory', key: 'bestMemoryMoves', name: 'Xotira', unit: 'harakat', icon: LayoutGrid },
  { id: 'reaction', key: 'bestReactionTime', name: 'Reaksiya', unit: 'ms', icon: Zap },
  { id: 'guess', key: 'bestGuessAttempts', name: 'Son topish', unit: 'urinish', icon: Target },
  { id: 'scramble', key: 'bestScrambleScore', name: "So'z topish", unit: 'ball', icon: Shuffle },
  { id: 'quiz', key: 'bestQuizScore', name: 'Mantiq', unit: 'ball', icon: Brain },
  { id: 'clicker', key: 'bestClickCount', name: 'Klik tezligi', unit: 'marta', icon: MousePointerClick },
  { id: 'stroop', key: 'bestStroopScore', name: "Rang va so'z", unit: 'ball', icon: Palette },
  { id: 'sequence', key: 'bestSequenceLevel', name: 'Ketma-ketlik', unit: 'daraja', icon: ListOrdered },
];
const readRecords = () => GAMES.map((game) => {
  try {
    return { ...game, value: Number(localStorage.getItem(game.key)) || 0 };
  } catch {
    return { ...game, value: 0 };
  }
});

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

/** Koshin yorug'ligi va medalning qiyshayishi: sichqonchaga ergashadi, u bo'lmasa o'zi sekin kezadi */
function useHeroLight(ref: RefObject<HTMLElement | null>, ready: boolean) {
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    let frame = 0;
    let mouse: { x: number; y: number } | null = null;
    // 0 dan 1 gacha: hero ichidagi o'rin
    let x = 0.72;
    let y = 0.45;
    const tick = (time: number) => {
      const goal = mouse ?? { x: 0.62 + 0.26 * Math.sin(time / 3400), y: 0.5 + 0.34 * Math.cos(time / 2600) };
      x += (goal.x - x) * 0.07;
      y += (goal.y - y) * 0.07;
      el.style.setProperty('--lx', `${(x * 100).toFixed(2)}%`);
      el.style.setProperty('--ly', `${(y * 100).toFixed(2)}%`);
      el.style.setProperty('--tx', (x * 2 - 1).toFixed(3));
      el.style.setProperty('--ty', (y * 2 - 1).toFixed(3));
      frame = requestAnimationFrame(tick);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const box = el.getBoundingClientRect();
      mouse = { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height };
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
  }, [ref, ready]);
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

const SPARKS = [[12, 20, 0], [88, 14, 1.1], [94, 70, 2.2], [8, 78, 2.9]];

function Medal({ percent, value, unit, label }: { percent: number; value: number; unit?: string; label: string }) {
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="p-medal relative mx-auto aspect-square w-full max-w-[310px] sm:max-w-[420px] lg:max-w-[500px]" role="img" aria-label={`${value}${unit ?? ''} ${label}`}>
      <div className="p-tilt absolute inset-0" aria-hidden="true">
        <svg viewBox="0 0 400 400" className="p-layer h-full w-full overflow-visible" style={{ '--z': '-50px' } as CSSProperties}>
          <path className="p-orbit" d={starPath(198)} fill="#1D2D6E" />
        </svg>
        <svg viewBox="0 0 400 400" className="p-layer h-full w-full overflow-visible" style={{ '--z': '0px' } as CSSProperties}>
          <path className="p-orbit is-back" d={starPath(174)} fill="#2443A8" />
        </svg>
        <svg viewBox="0 0 400 400" className="p-layer h-full w-full overflow-visible" style={{ '--z': '40px' } as CSSProperties}>
          <path d={starPath(140)} fill="#101B4D" stroke="#3158CC" strokeWidth="16" strokeLinejoin="round" />
          {percent > 0 && (
            <path className="p-ring" d={starPath(140)} fill="none" stroke="#F4B942" strokeWidth="16" strokeLinejoin="round" pathLength={100} strokeDasharray="100 100" strokeDashoffset={drawn ? 100 - percent : 100} />
          )}
        </svg>
        <div className="p-layer" style={{ '--z': '90px' } as CSSProperties}>
          {SPARKS.map(([left, top, delay]) => (
            <span key={left} className="absolute" style={{ left: `${left}%`, top: `${top}%` }}>
              <span className="p-spark block h-5 w-5 bg-[#F4B942] sm:h-7 sm:w-7" style={{ clipPath: STAR, animationDelay: `${delay}s` }} />
            </span>
          ))}
          <span className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className={`font-extrabold leading-none tracking-[-0.04em] tabular-nums ${unit ? 'text-[clamp(3rem,5.2vw,5rem)]' : 'text-[clamp(3.5rem,6.6vw,6.25rem)]'}`}><CountUp value={value} delay={300} />{unit}</span>
            <span className="mt-1.5 text-[#D5DFF7] sm:text-lg">{label}</span>
          </span>
        </div>
      </div>
    </div>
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
            <span className="text-2xl font-extrabold tabular-nums text-[#2443A8] sm:text-3xl">{percent}%</span>
          </div>
          <div className="mt-5 h-3 overflow-hidden rounded-full bg-[#E3EAF6]" role="progressbar" aria-label={`${course.titleUz} jarayoni`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
            <div className={`p-bar h-full rounded-full ${finished ? 'bg-[#17A3A0]' : 'bg-[#F4B942]'}`} style={{ transform: `scaleX(${inView ? percent / 100 : 0})` }} />
          </div>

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
  const heroRef = useRef<HTMLElement>(null);
  const gamesView = useInView<HTMLElement>();
  const gateView = useInView<HTMLDivElement>();
  useHeroLight(heroRef, Boolean(user));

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
  const name = user.name?.trim() || "O'quvchi";
  // Uzun ism satr o'rtasidan bo'linmasligi uchun harf o'lchami eng uzun so'zga moslanadi
  const longest = Math.max(...name.split(/\s+/).map((word) => word.length));
  const current = enrolled.find((e) => !e.finished);
  const played = records.filter((r) => r.value > 0).length;
  const mainButton = 'flex h-14 items-center rounded-full bg-[#F4B942] px-8 text-lg font-bold text-[#101B3F] transition-colors duration-300 hover:bg-white';
  const sideButton = 'flex h-14 items-center gap-2.5 rounded-full bg-[#1D2D6E] px-7 text-lg font-bold transition-colors duration-300 hover:bg-[#2443A8]';

  return (
    <div className="premium min-h-screen">
      <style>{profileStyles}</style>
      <Header />

      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <clipPath id="p-arch-shape" clipPathUnits="objectBoundingBox">
          <path d="M0 1V.4C0 .24 .26 .15 .5 0C.74 .15 1 .24 1 .4V1Z" />
        </clipPath>
      </svg>

      <section ref={heroRef} className="relative overflow-hidden bg-[#101B4D] text-white">
        <div aria-hidden="true" className="p-wall" style={{ backgroundImage: WALL }} />
        <div aria-hidden="true" className="p-wall p-light" style={{ backgroundImage: WALL_LIT }} />
        <div className="relative mx-auto grid max-w-[1360px] items-center gap-12 px-5 py-14 sm:px-10 lg:min-h-[calc(100vh-4rem)] lg:grid-cols-[1.2fr_1fr] lg:py-16">
          <div className="min-w-0" style={{ containerType: 'inline-size' }}>
            <h1 className="font-extrabold leading-[1.02] tracking-[-0.04em] [overflow-wrap:anywhere]" style={{ fontSize: `clamp(1.5rem, min(7vw + .6rem, 100cqw / ${(longest * 0.62).toFixed(2)}), 6.75rem)` }}>
              {name.split(/\s+/).map((word, i) => (
                <span key={i}><span className="p-word"><span style={{ animationDelay: `${0.08 + i * 0.1}s` }}>{word}</span></span>{' '}</span>
              ))}
            </h1>
            <div className="p-fade">
              {user.email && <p className="mt-4 text-lg text-[#C9D5F2] [overflow-wrap:anywhere]">{user.email}</p>}
              <p className="mt-6 max-w-lg text-xl leading-relaxed text-[#D5DFF7]">
                {!enrolled.length
                  ? "Kurslar tez orada ochiladi. Ungacha o'yinlarda mashq qiling, rekordlaringiz shu yerda yig'iladi."
                  : total > 0 && done === total
                    ? `Barcha ${total} ta darsni tugatdingiz.`
                    : `${enrolled.length} ta kursda o'qiyapsiz.${total > 0 ? ` ${total} ta darsdan ${done} tasini tugatdingiz.` : ''}`}
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                {current
                  ? <Link to={`/course/${current.course.id}`} className={mainButton}>Davom ettirish</Link>
                  : <Link to="/games" className={mainButton}>O'yinlarni ochish</Link>}
                <Link to="/courses" className={sideButton}>Kurslar</Link>
                <button type="button" onClick={() => auth.logout()} className={sideButton}>
                  <LogOut className="h-5 w-5" />
                  Chiqish
                </button>
              </div>
            </div>
          </div>
          {total > 0
            ? <Medal percent={Math.round((done / total) * 100)} value={Math.round((done / total) * 100)} unit="%" label="o'zlashtirildi" />
            : <Medal percent={(played / GAMES.length) * 100} value={played} label={`${GAMES.length} ta o'yindan`} />}
        </div>
      </section>

      <main>
        {enrolled.length > 0 && (
          <section aria-labelledby="my-courses" className="mx-auto max-w-[1360px] px-5 py-20 sm:px-10 lg:py-28">
            <h2 id="my-courses" className="text-4xl font-extrabold tracking-[-0.03em] md:text-6xl">Kurslarim</h2>
            <div className="mt-10 grid gap-6 lg:gap-8">
              {enrolled.map((item) => <CourseRow key={item.course.id} {...item} />)}
            </div>
          </section>
        )}

        <section ref={gamesView.ref} aria-labelledby="my-records" className={`p-games overflow-clip bg-[#2443A8] text-white ${gamesView.inView ? 'is-in' : ''}`}>
          <div className="mx-auto max-w-[1360px] px-5 py-20 sm:px-10 lg:py-28">
            <h2 id="my-records" className="text-4xl font-extrabold tracking-[-0.03em] md:text-6xl">O'yin rekordlarim</h2>
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-[#E3EAF6]">
              {played === GAMES.length ? "Barcha yulduzlar yondi. Endi rekordlaringizni yangilang." : "Har bir o'yinda rekord qo'ysangiz, uning yulduzi yonadi."}
            </p>
            <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-5 lg:gap-y-14">
              {records.map((r, i) => (
                <li key={r.key} className="p-game" style={{ animationDelay: `${i * 0.07}s` }}>
                  <Link to={`/games?oyin=${r.id}`} className="block rounded-2xl text-center">
                    <span className={`relative mx-auto flex h-32 w-32 items-center justify-center sm:h-28 sm:w-28 lg:h-40 lg:w-40 ${r.value ? 'text-[#101B3F]' : 'text-[#A9BCEE]'}`}>
                      <span aria-hidden="true" className={`p-tile absolute inset-0 ${r.value ? 'bg-[#F4B942]' : 'bg-[#1A2F80]'}`} />
                      <r.icon aria-hidden="true" className="p-icon relative h-12 w-12 sm:h-10 sm:w-10 lg:h-14 lg:w-14" strokeWidth={1.75} />
                    </span>
                    <span className="mt-4 block text-lg font-bold">{r.name}</span>
                    {r.value > 0
                      ? <span className="block text-[#E3EAF6]"><span className="text-3xl font-extrabold tracking-tight text-[#F4B942] tabular-nums"><CountUp value={r.value} run={gamesView.inView} delay={i * 70 + 200} /></span> {r.unit}</span>
                      : <span className="mt-1 block text-[#D5DFF7]">Hali o'ynalmagan</span>}
                  </Link>
                </li>
              ))}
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
