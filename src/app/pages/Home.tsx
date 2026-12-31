import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Header } from '../components/Header';
import { CourseImage } from '../components/CourseImage';
import { courses, getCategory } from '../components/courseMeta';
import { useAuth } from '../context/AuthContext';
import { CourseDoors, DIRECTIONS, PHONE } from './Courses';
import '../styles/premium.css';

const EASE = 'cubic-bezier(.16, 1, .3, 1)';
// Bosh sahifada ko'rinadigan eshiklar. Nomlar Courses.tsx dagi ro'yxatdan olinadi.
const HOME_DOORS = ['React', 'Django', 'Flutter', 'Python', 'Excel', 'Ingliz tili'];
const doors = DIRECTIONS.filter((d) => HOME_DOORS.includes(d.name));
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const homeStyles = `
.home-hero { --mx: 0; --my: 0; }
.home-canvas {
  -webkit-mask-image: linear-gradient(to bottom, #000 55%, transparent), radial-gradient(120% 90% at 78% 40%, #000 25%, rgba(0,0,0,.16) 72%);
  mask-image: linear-gradient(to bottom, #000 55%, transparent), radial-gradient(120% 90% at 78% 40%, #000 25%, rgba(0,0,0,.16) 72%);
  -webkit-mask-composite: source-in; mask-composite: intersect;
}
.word { display: inline-block; overflow: hidden; vertical-align: top; padding-bottom: .16em; margin-bottom: -.16em; }
.word > span { display: inline-block; }

.arch { clip-path: url(#arch-shape); }
.arch-move { transform: translate3d(calc(var(--mx) * var(--depth) * 1px), calc(var(--my) * var(--depth) * 1px), 0); }
.arch-btn { transition: transform .7s ${EASE}; }
.arch-btn:hover, .arch-btn:focus-visible { transform: translateY(-14px); }
.arch-btn .arch-photo { transition: transform 1.2s ${EASE}; }
.arch-btn:hover .arch-photo { transform: scale(1.07); }
.home-hero .arch-btn:focus-visible { outline: none; }
.arch-btn:focus-visible .arch-frame { background: #fff; }

.home-cta { position: relative; overflow: hidden; }
.home-cta::after {
  content: ''; position: absolute; inset: 0; transform: translateX(-120%) skewX(-20deg);
  background: linear-gradient(90deg, transparent, rgba(255,255,255,.55), transparent); transition: transform 0s;
}
.home-cta:hover::after { transform: translateX(120%) skewX(-20deg); transition: transform .8s ${EASE}; }

.petal { transition: transform 1s ${EASE}, opacity .6s ease; }

@media (prefers-reduced-motion: no-preference) {
  .word > span { animation: word-up 1.1s ${EASE} backwards; }
  .hero-fade { animation: hero-fade 1s ${EASE} backwards; }
  .arch-rise { animation: arch-rise 1.4s ${EASE} backwards; }
  .arch-float { animation: arch-float 7s ease-in-out infinite; }
  .reveal { opacity: 0; transform: translateY(36px); }
  .reveal.is-in { opacity: 1; transform: none; transition: opacity .9s ${EASE}, transform .9s ${EASE}; }
  @supports (animation-timeline: view()) {
    .arch-grow { animation: arch-grow linear both; animation-timeline: view(); animation-range: entry 0% cover 45%; }
  }
}
@media (prefers-reduced-motion: reduce) {
  .arch-btn, .arch-photo, .petal, .home-cta::after { transition: none !important; }
  .arch-move { transform: none; }
}
@keyframes word-up { from { transform: translateY(110%) rotate(4deg); } }
@keyframes hero-fade { from { opacity: 0; transform: translateY(24px); } }
@keyframes arch-rise { from { opacity: 0; transform: translateY(45%); } }
@keyframes arch-float { 50% { transform: translateY(-12px); } }
@keyframes arch-grow { from { transform: scaleX(.55) translateY(30%); } to { transform: none; } }
`;

/* ---------- Jonli koshin foni ---------- */

const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
const TILE_DARK = [22, 38, 104];
const TILE_LIGHTS = [[49, 88, 204], [49, 88, 204], [23, 163, 160], [36, 67, 168], [244, 185, 66], [49, 88, 204], [36, 67, 168]];

function useHeroMotion() {
  const heroRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const hero = heroRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!hero || !canvas || !ctx) return;

    const star = new Path2D();
    for (let i = 0; i < 16; i++) {
      const r = i % 2 ? 0.7654 : 1;
      star.lineTo(r * Math.cos((i * Math.PI) / 8), r * Math.sin((i * Math.PI) / 8));
    }
    star.closePath();

    const reduced = prefersReducedMotion();
    let width = 0;
    let height = 0;
    let dpr = 1;
    let frame = 0;
    let visible = true;
    // Kursor: maqsad va unga silliq yaqinlashayotgan joriy qiymat
    const target = { x: 0, y: 0, power: 0 };
    const pointer = { x: 0, y: 0, power: 0 };

    const draw = (time: number) => {
      const t = time / 1000;
      const cell = width < 640 ? 72 : 104;
      const r = cell / 2 - 1.5;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      for (let row = 0; row * cell < height; row++) {
        for (let col = 0; col * cell < width; col++) {
          const x = col * cell + cell / 2;
          const y = row * cell + cell / 2;
          const wave = Math.max(0, Math.sin(x * 0.0042 + y * 0.0058 - t * 0.7)) ** 4 * 0.6;
          const dx = x - pointer.x;
          const dy = y - pointer.y;
          const near = Math.exp(-(dx * dx + dy * dy) / 26000) * pointer.power;
          // Matn ortidagi yulduzlar xiraroq yonadi, shunda sarlavha doim o'qiladi
          const calm = width < 1024 ? 0.3 : 0.3 + 0.7 * Math.min(1, Math.max(0, (x / width - 0.46) / 0.12));
          const glow = Math.min(1, wave + near) * calm;
          const light = TILE_LIGHTS[(col * 3 + row * 5) % TILE_LIGHTS.length];

          const size = r * (0.94 + glow * 0.06);
          const angle = near * (Math.PI / 4);
          const cos = Math.cos(angle) * dpr;
          const sin = Math.sin(angle) * dpr;
          ctx.setTransform(cos * size, sin * size, -sin * size, cos * size, x * dpr, y * dpr);
          ctx.fillStyle = mix(TILE_DARK, light, glow);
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

    const tick = (time: number) => {
      pointer.x += (target.x - pointer.x) * 0.09;
      pointer.y += (target.y - pointer.y) * 0.09;
      pointer.power += (target.power - pointer.power) * 0.06;
      hero.style.setProperty('--mx', ((pointer.x / width - 0.5) * pointer.power).toFixed(4));
      hero.style.setProperty('--my', ((pointer.y / height - 0.5) * pointer.power).toFixed(4));
      draw(time);
      frame = requestAnimationFrame(tick);
    };

    const start = () => {
      cancelAnimationFrame(frame);
      if (visible && !document.hidden && !reduced) frame = requestAnimationFrame(tick);
    };

    const resize = new ResizeObserver(() => {
      width = hero.clientWidth;
      height = hero.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      draw(reduced ? 2600 : performance.now());
    });
    // Hero ekrandan chiqsa, animatsiya to'xtaydi
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    });
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const box = hero.getBoundingClientRect();
      target.x = e.clientX - box.left;
      target.y = e.clientY - box.top;
      if (pointer.power < 0.05) {
        pointer.x = target.x;
        pointer.y = target.y;
      }
      target.power = 1;
    };
    const onLeave = () => { target.power = 0; };

    resize.observe(hero);
    observer.observe(hero);
    hero.addEventListener('pointermove', onMove);
    hero.addEventListener('pointerleave', onLeave);
    document.addEventListener('visibilitychange', start);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
      hero.removeEventListener('pointermove', onMove);
      hero.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', start);
    };
  }, []);

  return { heroRef, canvasRef };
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

/* ---------- Peshtoq shaklidagi yo'nalishlar ---------- */

const ARCHES = [
  { id: 'Excel', frame: '#17A3A0', depth: 18, className: 'left-0 bottom-0 h-[72%] w-[38%] z-10', delay: 0.5 },
  { id: 'IT', frame: '#F4B942', depth: 36, className: 'left-[29%] bottom-[4%] h-[96%] w-[42%] z-20', delay: 0.3 },
  { id: 'English', frame: '#5E82EA', depth: 18, className: 'right-0 bottom-0 h-[72%] w-[38%] z-10', delay: 0.65 },
];

function HeroArches({ onSelect }: { onSelect: () => void }) {
  return (
    <div className="relative mx-auto h-[400px] w-full max-w-[620px] sm:h-[540px] lg:h-[600px]">
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <clipPath id="arch-shape" clipPathUnits="objectBoundingBox">
          <path d="M0 1V.34C0 .2 .24 .13 .5 0C.76 .13 1 .2 1 .34V1Z" />
        </clipPath>
      </svg>
      {ARCHES.map((arch, i) => {
        const category = getCategory(arch.id)!;
        const own = courses.filter((c) => c.category === arch.id);
        const cover = own.find((c) => c.image) ?? own[0];
        return (
          <div key={arch.id} className={`absolute ${arch.className}`}>
            <div className="arch-rise h-full" style={{ animationDelay: `${arch.delay}s` }}>
              <div className="arch-move h-full" style={{ '--depth': arch.depth } as React.CSSProperties}>
                <div className="arch-float h-full" style={{ animationDelay: `${-i * 2.3}s` }}>
                  <button type="button" onClick={onSelect} className="arch-btn block h-full w-full text-left" aria-label={`${category.name}, tez orada`}>
                    <span className="arch arch-frame block h-full p-[5px] sm:p-2" style={{ background: arch.frame }}>
                      <span className="arch relative block h-full overflow-hidden bg-[#101B4D]">
                        {cover ? (
                          <CourseImage course={cover} className="arch-photo h-full w-full" />
                        ) : (
                          <span className="flex h-full items-center justify-center text-5xl font-extrabold text-white">{category.glyph}</span>
                        )}
                        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B1336] from-35% to-transparent px-3 pb-4 pt-20 text-center text-white sm:pb-6">
                          <span className="block text-base font-bold leading-tight sm:text-xl">{category.short}</span>
                          <span className="mt-0.5 block text-xs font-semibold text-[#F4B942] sm:text-base">Tez orada</span>
                        </span>
                      </span>
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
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
      <div className="mx-auto grid max-w-[1360px] px-5 pt-24 sm:px-10 lg:grid-cols-2 lg:gap-20 lg:pt-0">
        <div className="lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:justify-center">
          <h2 className="max-w-lg text-4xl font-extrabold leading-[1.08] tracking-[-0.03em] md:text-6xl">Har bir qadam yulduzingizni to'ldiradi</h2>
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

export function Home() {
  const { user } = useAuth();
  const { heroRef, canvasRef } = useHeroMotion();
  const coursesRef = useRef<HTMLElement>(null);
  const [headRef, headIn] = useInView<HTMLDivElement>();
  const [doorsRef, doorsIn] = useInView<HTMLDivElement>();

  const showCourses = () => coursesRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });

  return (
    <div className="premium min-h-screen">
      <style>{homeStyles}</style>
      <Header />

      <main>
        <section ref={heroRef} className="home-hero relative overflow-hidden bg-[#101B4D] text-white">
          <canvas ref={canvasRef} aria-hidden="true" className="home-canvas absolute inset-0 h-full w-full" />
          <div className="relative mx-auto grid max-w-[1360px] items-center gap-12 px-5 pt-14 sm:px-10 lg:min-h-[calc(100vh-4rem)] lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:pt-10">
            <div className="lg:pb-16">
              <h1 className="text-[clamp(2.6rem,5.7vw,5.6rem)] font-extrabold leading-[1.02] tracking-[-0.04em]">
                {['Kelajagingizni', 'biz', 'bilan', 'quring'].map((word, i) => (
                  <span key={word}>
                    <span className="word"><span style={{ animationDelay: `${0.1 + i * 0.09}s` }}>{word}</span></span>{' '}
                  </span>
                ))}
              </h1>
              <p className="hero-fade mt-7 max-w-lg text-lg leading-relaxed text-[#D5DFF7] md:text-xl" style={{ animationDelay: '.55s' }}>
                Dasturlash, Excel va ingliz tili kurslari o'zbek tilida, amaliy loyihalar bilan. Tez orada ochamiz.
              </p>
              <div className="hero-fade mt-9 flex flex-col gap-3 sm:flex-row" style={{ animationDelay: '.7s' }}>
                <Link to="/courses" className="home-cta flex h-14 items-center justify-center rounded-full bg-[#F4B942] px-8 text-lg font-bold text-[#101B3F]">Kurslarni ko'rish</Link>
                {!user && (
                  <Link to="/register" className="flex h-14 items-center justify-center rounded-full border border-[#8FA5E6] bg-[#101B4D] px-8 text-lg font-bold transition-colors duration-300 hover:border-white hover:bg-white hover:text-[#101B3F]">Ro'yxatdan o'tish</Link>
                )}
              </div>
            </div>
            <HeroArches onSelect={showCourses} />
          </div>
        </section>

        <section ref={coursesRef} className="scroll-mt-16 overflow-hidden">
          <div className="mx-auto max-w-[1360px] px-5 py-24 sm:px-10 lg:py-32">
            <div ref={headRef} className={`reveal flex flex-wrap items-end justify-between gap-x-8 gap-y-3 ${headIn ? 'is-in' : ''}`}>
              <h2 className="text-4xl font-extrabold tracking-[-0.03em] md:text-6xl">Tez orada ochiladi</h2>
              <Link to="/courses" className="py-2 text-lg font-semibold text-[#2443A8] underline decoration-2 underline-offset-[6px] transition-all duration-300 hover:text-[#101B3F] hover:underline-offset-[10px]">Barcha {DIRECTIONS.length} ta kursni ko'rish</Link>
            </div>
            <div ref={doorsRef} className="mt-12 min-h-[380px]">{doorsIn && <CourseDoors items={doors} light />}</div>
          </div>
        </section>

        <LearningPath />

        <section className="overflow-hidden bg-[#101B4D]">
          <div className="relative">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="arch-grow absolute inset-0 h-full w-full origin-bottom" aria-hidden="true">
              <path d="M0 101V42C0 27 26 15 50 0C74 15 100 27 100 42V101Z" fill="#F4B942" />
            </svg>
            <div className="relative mx-auto flex max-w-4xl flex-col items-center px-5 pb-24 pt-52 text-center md:pb-32 md:pt-72">
              <h2 className="text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] md:text-6xl">Kurslar qachon ochilishini so'rang</h2>
              <a href={`tel:${PHONE.replace(/\s/g, '')}`} className="mt-8 whitespace-nowrap text-[clamp(2.1rem,7vw,5rem)] font-extrabold leading-tight tracking-[-0.04em] tabular-nums">{PHONE}</a>
              <a href={`tel:${PHONE.replace(/\s/g, '')}`} className="mt-8 flex h-16 items-center rounded-full bg-[#101B4D] px-10 text-lg font-bold text-white transition-transform duration-500 hover:scale-105">Qo'ng'iroq qilish</a>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
