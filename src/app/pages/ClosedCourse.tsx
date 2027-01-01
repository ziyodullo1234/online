import { CSSProperties, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Check, Lock, Phone, Play } from 'lucide-react';
import { formatPrice } from '../components/courseMeta';
import { CourseRosette } from '../components/CourseRosette';
import { Header } from '../components/Header';
import { STAR } from '../components/TileWall';
import { Access, useCatalog } from '../context/CatalogContext';
import { Direction, Logo, PHONE } from './Courses';
import '../styles/premium.css';

const EASE = 'cubic-bezier(.16, 1, .3, 1)';
const ARCH = 'M0 1V.36C0 .2 .27 .13 .5 0C.73 .13 1 .2 1 .36V1Z';

const points = (r: number, c: number) => Array.from({ length: 16 }, (_, i) => {
  const radius = i % 2 ? r * 0.7654 : r;
  return `${(c + radius * Math.cos((i * Math.PI) / 8)).toFixed(2)},${(c + radius * Math.sin((i * Math.PI) / 8)).toFixed(2)}`;
}).join(' ');
/** Eshik tabaqasining naqshi: kursning o'z ikki rangidan */
const leafTiles = (room: string, ink: string) => `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96'><polygon points='${points(46, 48)}' fill='${room}' opacity='.28'/><polygon points='${points(18, 48)}' fill='${ink}'/></svg>`)}")`;

const styles = `
.k-star { clip-path: ${STAR}; }
.k-hero { background: var(--room); color: var(--ink); }
.k-arch { clip-path: url(#k-arch-shape); }
.k-gate { perspective: 1400px; background: radial-gradient(circle at 50% 42%, #FFF6DD, #F4B942 78%); }
.k-leaf { position: absolute; top: 0; bottom: 0; width: 50.2%; background-color: var(--ink); background-size: 84px 84px; backface-visibility: hidden; transition: transform 1.5s ${EASE}; }
.k-leaf.is-left { left: 0; transform-origin: left; background-position: right top; transform: rotateY(-16deg); }
.k-leaf.is-right { right: 0; transform-origin: right; background-position: left top; transform: rotateY(16deg); }
.k-seal { transition: transform 1.2s ${EASE}; }
/* Tugmaga yoki eshikka yaqinlashganda eshik qiya ochilib, ichi ko'rinadi */
.k-hero:has(.k-go:hover, .k-go:focus-visible, .k-door:hover) .k-leaf.is-left { transform: rotateY(-46deg); }
.k-hero:has(.k-go:hover, .k-go:focus-visible, .k-door:hover) .k-leaf.is-right { transform: rotateY(46deg); }
.k-hero:has(.k-go:hover, .k-go:focus-visible, .k-door:hover) .k-seal { transform: rotate(45deg) scale(.9); }
.k-go { background: var(--ink); color: var(--room); transition: transform .5s ${EASE}; }
.k-go.is-flip { background: var(--room); color: var(--ink); }
.k-go:hover { transform: scale(1.03); }
.k-name { font-size: calc(clamp(3rem, 15vw, 6.5rem) * var(--fit)); }
@media (min-width: 1024px) { .k-name { font-size: calc(clamp(4.5rem, 9vw, 9.5rem) * var(--fit)); } }

.k-wall { background: var(--ink); color: var(--room); }
.k-tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(clamp(50px, 12.5vw, 78px), 1fr)); gap: 6px; }
.k-tile { aspect-ratio: 1; display: grid; place-items: center; clip-path: ${STAR}; background: var(--room); color: var(--ink); transition: rotate .8s ${EASE}; }
.k-tile > span { transition: rotate .8s ${EASE}; }
.k-tile:hover { rotate: 45deg; }
.k-tile:hover > span { rotate: -45deg; }
.k-tile.is-gold { background: #F4B942; color: #101B3F; }
.premium .k-hero :is(a, button):focus-visible { outline: 3px solid var(--ink); outline-offset: 4px; }
@media (prefers-reduced-motion: no-preference) {
  .k-leaf.is-left { animation: k-left 1.8s ${EASE} .15s backwards; }
  .k-leaf.is-right { animation: k-right 1.8s ${EASE} .15s backwards; }
  .k-turn { animation: k-turn 70s linear infinite; }
  .k-tiles.is-waiting .k-tile { opacity: 0; scale: .2; rotate: -90deg; }
  .k-tiles.is-seen .k-tile { animation: k-tile .8s ${EASE} calc(var(--n) * 22ms) backwards; }
}
@media (prefers-reduced-motion: reduce) { .k-leaf, .k-seal, .k-go, .k-tile, .k-tile > span { transition: none; } }
@keyframes k-left { from { transform: none; } }
@keyframes k-right { from { transform: none; } }
@keyframes k-turn { to { transform: rotate(360deg); } }
@keyframes k-tile { from { opacity: 0; scale: .2; rotate: -90deg; } }
`;

const COPY: Record<Access, { note: string; action: string }> = {
  locked: { note: "To'lovdan keyin ochiladi", action: 'Joyni band qilish' },
  unpaid: { note: "Joyingiz band, to'lov kutilmoqda", action: "To'lov qilish" },
  rejected: { note: 'Arizangiz tasdiqlanmadi', action: 'Qayta yuborish' },
  approved: { note: "Arizangiz tasdiqlangan, birinchi dars qo'shilishi bilan shu yerda ochiladi", action: "Arizamni ko'rish" },
  open: { note: "Birinchi dars qo'shilishi bilan shu yerda ochiladi", action: "Arizamni ko'rish" },
};

const STEPS = [
  { title: 'Joyingizni band qilasiz', text: 'Ism va telefoningizni yozasiz. Bu bosqichda pul olinmaydi.' },
  { title: "To'lov qilasiz", text: "Karta raqami va summa chiqadi, Click, Payme yoki bank ilovangizdan o'tkazasiz." },
  { title: 'Admin tasdiqlaydi', text: "Yuklangan darslar darhol ochiladi, yangilari qo'shilgani sari shu yerda chiqadi." },
];

/** Hali ochilmagan kurs: nima o'rgatilishi, nechta video, narxi va qanday ochilishi */
export function ClosedCourse({ direction: d }: { direction: Direction }) {
  const catalog = useCatalog();
  const course = catalog.course(d.id);
  const lessons = catalog.lessons(d.id);
  const count = catalog.videos(d.id);
  const access = catalog.access(d.id);
  const { note, action } = COPY[access];
  const price = course?.price ?? null;
  const done = { locked: 0, rejected: 0, unpaid: 1, approved: 3, open: 3 }[access];
  const to = `/payment/${d.id}`;
  const tiles = leafTiles(d.room, d.ink);

  // Yulduzlar ekranga kirganda bitta-bitta teriladi
  const wall = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!wall.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setSeen(true); observer.disconnect(); }
    }, { rootMargin: '0px 0px -12% 0px' });
    observer.observe(wall.current);
    return () => observer.disconnect();
  }, [count]);

  return (
    <div className="premium min-h-screen" style={{ '--room': d.room, '--ink': d.ink } as CSSProperties}>
      <style>{styles}</style>
      <svg width="0" height="0" className="absolute" aria-hidden="true"><clipPath id="k-arch-shape" clipPathUnits="objectBoundingBox"><path d={ARCH} /></clipPath></svg>
      <Header />
      <main>
        <section className="k-hero relative overflow-hidden">
          <div className="mx-auto grid max-w-[1360px] gap-8 px-5 pt-10 sm:px-10 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-12 lg:pt-12 2xl:max-w-[1600px]">
            <div className="relative z-10 self-center lg:pb-12">
              <h1 className="k-name font-extrabold leading-[.95] tracking-[-0.05em]" style={{ '--fit': Math.min(1, 9 / d.name.length) } as CSSProperties}>{d.name}</h1>
              <p className="mt-4 text-xl font-bold sm:text-2xl lg:mt-6">{d.about}{course?.teacher && `, ustoz ${course.teacher}`}</p>
              <p className="mt-3 max-w-[34rem] text-lg font-medium leading-relaxed lg:text-xl lg:leading-relaxed">{d.detail}</p>
              <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-4">
                <Link to={to} className="k-go flex h-16 items-center whitespace-nowrap rounded-full px-9 text-lg font-bold lg:text-xl">{action}</Link>
                {price !== null && <p className="whitespace-nowrap text-3xl font-extrabold tracking-tight lg:text-4xl">{formatPrice(price)}</p>}
              </div>
              <p className="mt-5 flex items-center gap-2.5 text-lg font-bold leading-snug"><Lock aria-hidden="true" className="h-5 w-5 shrink-0" strokeWidth={2.5} />{note}</p>
            </div>

            <div aria-hidden="true" className="relative mx-auto w-full max-w-[420px] self-end lg:max-w-none">
              <div className="k-turn absolute left-1/2 top-1/2 -ml-[75%] -mt-[75%] aspect-square w-[150%]"><CourseRosette name={d.name} className="h-full w-full" depth={6} /></div>
              <div className="k-door k-arch relative mx-auto aspect-[4/5] w-[84%] max-w-[520px] px-3 pt-4 lg:w-[88%]" style={{ background: d.ink }}>
                <div className="k-arch k-gate relative h-full overflow-hidden">
                  <span className="absolute inset-0 flex items-center justify-center pt-[12%]" style={{ color: '#101B3F' }}><Play className="h-24 w-24" fill="currentColor" strokeWidth={0} /></span>
                  <span className="k-leaf is-left" style={{ backgroundImage: tiles, boxShadow: `inset -3px 0 0 ${d.room}` }} />
                  <span className="k-leaf is-right" style={{ backgroundImage: tiles, boxShadow: `inset 3px 0 0 ${d.room}` }} />
                  <span className="absolute inset-0 flex items-center justify-center pt-[12%]">
                    <span className="relative flex h-[38%] items-center justify-center [aspect-ratio:1]" style={{ color: d.ink }}>
                      <span className="k-seal absolute inset-0">
                        <span className="k-star absolute inset-0" style={{ background: d.ink }} />
                        <span className="k-star absolute inset-[6%]" style={{ background: d.room }} />
                      </span>
                      <Logo direction={d} className="relative h-[42%] w-[42%]" />
                    </span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {count > 0 && (
          <section aria-labelledby="videos-title" className="k-wall">
            <div className="mx-auto max-w-[1360px] px-5 py-16 sm:px-10 lg:py-24 2xl:max-w-[1600px]">
              <h2 id="videos-title" className="max-w-4xl text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] md:text-6xl">Kursda {count} ta video</h2>
              <div ref={wall} aria-hidden="true" className={`k-tiles mt-9 lg:mt-12 ${seen ? 'is-seen' : 'is-waiting'}`}>
                {Array.from({ length: Math.min(count, 200) }, (_, i) => (
                  <span key={i} className={`k-tile text-lg font-extrabold sm:text-xl ${i === count - 1 ? 'is-gold' : ''}`} style={{ '--n': Math.min(i, 60) } as CSSProperties}><span>{i + 1}</span></span>
                ))}
              </div>
              {lessons.length > 0 && (
                <ol className="mt-12 grid gap-x-10 md:grid-cols-2">
                  {lessons.map((l, i) => (
                    <li key={l.id} className="flex items-center gap-4 py-3 text-lg font-semibold leading-snug">
                      <Lock aria-hidden="true" className="h-5 w-5 shrink-0" strokeWidth={2.5} />
                      <span className="min-w-0 [overflow-wrap:anywhere]">{i + 1}-dars. {l.title}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </section>
        )}

        <section aria-labelledby="steps-title" className="bg-[#F4F7FB] text-[#101B3F]">
          <div className="mx-auto max-w-[1360px] px-5 py-16 sm:px-10 lg:py-24 2xl:max-w-[1600px]">
            <h2 id="steps-title" className="text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] md:text-6xl">Eshik qanday ochiladi</h2>
            <ol className="mt-10 grid gap-8 md:grid-cols-3 lg:mt-14 lg:gap-12">
              {STEPS.map((step, i) => (
                <li key={step.title} aria-current={i === done ? 'step' : undefined} className="flex gap-5 md:block">
                  <span aria-hidden="true" className="k-star flex h-16 w-16 shrink-0 items-center justify-center text-2xl font-extrabold lg:h-20 lg:w-20 lg:text-3xl" style={i < done ? { background: '#17A3A0', color: '#0A1236' } : i === done ? { background: '#F4B942' } : { background: '#D5DFF0' }}>
                    {i < done ? <Check className="h-7 w-7" strokeWidth={3.5} /> : i + 1}
                  </span>
                  <div className="md:mt-5">
                    <h3 className="text-2xl font-extrabold leading-tight tracking-tight">{step.title}{i < done && <span className="sr-only">, bajarildi</span>}</h3>
                    <p className="mt-2 text-lg leading-relaxed text-[#56617F]">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="k-hero mt-14 flex flex-col gap-7 rounded-[2rem] p-7 sm:p-10 lg:mt-20 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{[d.name, count > 0 && `${count} ta video`].filter(Boolean).join(', ')}</p>
                <p className="mt-1 text-xl font-bold">{price === null ? 'Narxi telefonda aytiladi' : formatPrice(price)}</p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link to={to} className="k-go flex h-16 items-center justify-center whitespace-nowrap rounded-full px-8 text-lg font-bold">{action}</Link>
                <a href={`tel:${PHONE.replace(/\s/g, '')}`} className="flex h-16 items-center justify-center gap-3 whitespace-nowrap rounded-full border-2 border-current px-4 text-lg font-bold sm:px-7"><Phone aria-hidden="true" className="h-5 w-5 shrink-0" />{PHONE}</a>
              </div>
            </div>
            <p className="mt-8 text-center"><Link to="/courses" className="inline-flex min-h-11 items-center text-lg font-semibold text-[#2443A8] underline underline-offset-4">Boshqa kurslarni ko'rish</Link></p>
          </div>
        </section>
      </main>
    </div>
  );
}
