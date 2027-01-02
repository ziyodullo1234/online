import { CSSProperties, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, ArrowUp } from 'lucide-react';
import { User } from '../context/AuthContext';
import { useLive } from '../lib/live';
import { supabase } from '../lib/supabase';
import { initialsOf, NameSeal } from './NameSeal';
import { starShape } from './rosette';
import { STAR } from './TileWall';
import { tiles } from '../pages/Courses';

interface Row { key: string; place: number; name: string; courses: number; lessons: number; fresh: boolean; me: boolean }
export interface Board { total: number; rows: Row[] }

// Oxirgi reyting shu oynada eslab qolinadi: sahifa yangilansa, u darrov turadi va pastdagilar sakramaydi. Hisobdan chiqilsa o'chadi.
const RANKING_CACHE = 'reyting'; // AuthContext chiqishda shu nom bilan o'chiradi
const remembered = (id: string): Board | undefined => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(RANKING_CACHE) ?? 'null');
    return saved?.id === id ? saved.board : undefined;
  } catch { return undefined; }
};

/** undefined: yuklanmoqda, null: yuklab bo'lmadi */
export function useRanking(user: User | null) {
  const [board, setBoard] = useState<Board | null | undefined>(undefined);
  const id = user?.id;
  useLayoutEffect(() => { if (id) setBoard((old) => old ?? remembered(id)); }, [id]);
  useEffect(() => {
    if (!id || !board) return;
    try { sessionStorage.setItem(RANKING_CACHE, JSON.stringify({ id, board })); } catch { /* joy bo'lmasa, keyingi safar serverdan keladi */ }
  }, [id, board]);
  const turn = useRef(0);
  const load = useCallback(async () => {
    const mine = ++turn.current;
    const { data, error } = await supabase.rpc('leaderboard', {}, { get: true });
    if (mine !== turn.current) return; // sekin kelgan eski javob yangisini bosib ketmasin
    // Internet uzilsa, ekrandagi reyting joyida qoladi
    setBoard((old) => (error || !data ? old ?? null : JSON.stringify(old) === JSON.stringify(data) ? old : (data as Board)));
  }, []);
  const mine = user && `${user.id} ${user.name} ${user.completed.length}`;
  useEffect(() => { if (mine) void load(); }, [mine, load]);
  // Kimdir ro'yxatdan o'tsa yoki dars tugatsa, baza shu jadvalda xabar beradi
  useLive('ranking_pulse', load, Boolean(user));
  return { board, load, me: board?.rows.find((r) => r.me) };
}

const EASE = 'cubic-bezier(.16, 1, .3, 1)';
const HALL = tiles('#121D52', '#0C1540');
const ENAMEL = tiles('#1D3080', '#172769');
const styles = `
.r-star { clip-path: ${STAR}; }
/* Taxt zali: tepadan birinchi o'ringa nur tushib turadi */
.r-hall { background-color: #0C1540; background-image: radial-gradient(ellipse 70% 620px at 50% 420px, #2A3FA0cc, #0C154000 72%), ${HALL}; background-size: auto, 120px; background-position: center top; }
.r-beam { position: absolute; top: -60px; left: 50%; width: 560px; height: 980px; margin-left: -280px; background: conic-gradient(from 166deg at 50% 0, #FFE9A800, #FFE9A84d 14deg, #FFE9A800 28deg); -webkit-mask: linear-gradient(#000, #0000 88%); mask: linear-gradient(#000, #0000 88%); transform-origin: 50% 0; rotate: var(--a); pointer-events: none; }
.r-dust { position: absolute; bottom: -20px; clip-path: ${STAR}; background: #FFD978; opacity: 0; pointer-events: none; }

.r-podium { position: relative; display: grid; grid-template-columns: 1fr 1.28fr 1fr; align-items: end; gap: clamp(6px, 1.6vw, 22px); }
.r-hero { position: relative; container-type: inline-size; text-align: center; }
.r-hero.is-1 { z-index: 1; --hi: #FFF4CC; --metal: #F4B942; --low: #9A5B0B; --tall: clamp(206px, 27vw, 268px); --size: 82cqw; }
.r-hero.is-2 { --hi: #FFFFFF; --metal: #C3CEE6; --low: #66749A; --tall: clamp(176px, 21vw, 212px); --size: 76cqw; }
.r-hero.is-3 { --hi: #FFE2CC; --metal: #E09A6A; --low: #8A4A22; --tall: clamp(158px, 17vw, 176px); --size: 76cqw; }

/* Odamning naqshi metall halqa ichida */
.r-figure { position: relative; display: block; width: var(--size); aspect-ratio: 1; margin: 0 auto -7cqw; z-index: 1; }
.r-ring { position: absolute; inset: 0; border-radius: 50%; background: conic-gradient(var(--hi), var(--metal), var(--low), var(--metal), var(--hi), var(--metal), var(--low), var(--metal), var(--hi)); box-shadow: 0 3cqw 8cqw #050A26; }
.r-disc { position: absolute; inset: 5.5%; display: block; overflow: hidden; border-radius: 50%; background: #0C1540; box-shadow: inset 0 0 0 1.2cqw #0008; }
.r-disc > span { position: absolute; inset: 3%; }
.r-rays { position: absolute; left: 50%; top: 50%; width: 265cqw; aspect-ratio: 1; margin: -132.5cqw; border-radius: 50%; background: repeating-conic-gradient(#FFD97866 0 7deg, #FFD97800 9deg 20deg, #FFD97866 22.5deg); -webkit-mask: radial-gradient(#000 22%, #0000 68%); mask: radial-gradient(#000 22%, #0000 68%); pointer-events: none; }
.r-crown { position: absolute; left: 50%; bottom: 86%; width: 68%; margin-left: -34%; z-index: 2; filter: drop-shadow(0 2.4cqw 2cqw #050A26aa); transform-origin: 50% 90%; }
.r-crown svg { display: block; width: 100%; overflow: visible; }
.r-king { cursor: pointer; }
.r-king:focus-visible { outline: 3px solid #fff !important; outline-offset: 6px; border-radius: 50%; }
.r-spark { position: absolute; left: 50%; top: -4%; width: var(--s); height: var(--s); margin: calc(var(--s) / -2); clip-path: ${STAR}; background: var(--c); opacity: 0; pointer-events: none; z-index: 3; }

/* Supa: silindr, tepasi metall gardish */
.r-plinth { position: relative; display: flex; flex-direction: column; align-items: center; min-height: var(--tall); padding: 15cqw 5cqw 8cqw; transition: min-height 1s ${EASE}; background: linear-gradient(90deg, #060B2A 0, #0000 24%, #ffffff1f 42%, #0000 62%, #060B2A 100%), ${ENAMEL}; background-color: #172769; background-size: auto, 56px; border-radius: 0 0 50% 50% / 0 0 5cqw 5cqw; }
.r-plinth::before { content: ''; position: absolute; left: 0; right: 0; top: -6cqw; height: 13cqw; border-radius: 50%; background: linear-gradient(90deg, var(--low), var(--metal) 22%, var(--hi) 46%, var(--metal) 72%, var(--low)); }
.r-plinth::after { content: ''; position: absolute; left: 4%; right: 4%; top: -4.9cqw; height: 9.4cqw; border-radius: 50%; background: radial-gradient(ellipse, #2443A8, #121D52 75%); }
.r-plinth > * { position: relative; z-index: 1; }
.r-digit { margin-top: auto; padding-top: 2cqw; font-weight: 800; line-height: .9; letter-spacing: -.06em; font-size: clamp(2.2rem, 30cqw, 5.2rem); color: var(--metal); }

/* Qatorning o'zi chiziq: rangi darslar soniga qarab to'ladi */
.r-row { position: relative; display: grid; grid-template-columns: auto auto minmax(0, 1fr) auto; align-items: center; gap: 0 clamp(8px, 1.6vw, 20px); min-height: 84px; overflow: hidden; border-radius: 42px 20px 20px 42px; background: #182561; color: #fff; padding: 10px clamp(14px, 2.2vw, 28px) 10px clamp(12px, 1.6vw, 20px); content-visibility: auto; contain-intrinsic-size: auto 84px; transition: background-color .3s ease; }
.r-row:hover { background: #20307A; }
.r-row > * { position: relative; }
.r-fill { position: absolute !important; inset: 0 auto 0 0; width: 100%; background: #2F56C8; transform-origin: left; transform: scaleX(var(--share)); transition: transform 1.4s ${EASE} var(--wait, 0s); }
.r-sub { color: #C9D5F2; }
.r-row.is-me { background: #F4B942; color: #101B3F; }
.r-row.is-me .r-fill { background: #FFD978; }
.r-row.is-me .r-sub { color: #3B3110; }
.r-mini { width: 58px; height: 58px; padding: 3px; border-radius: 50%; background: #8FA6EA; transition: rotate 1s ${EASE}; }
.r-row.is-me .r-mini { background: #101B4D; }
.r-row:hover .r-mini { rotate: 90deg; }
.r-up { animation: r-up 6s ${EASE} forwards; }

@media (prefers-reduced-motion: no-preference) {
  .r-beam { animation: r-sway 9s ease-in-out var(--d) infinite alternate; }
  .r-dust { animation: r-float var(--t) linear var(--d) infinite; }
  .r-rays { animation: r-turn 90s linear infinite; }
  .r-ring { animation: r-turn 14s linear infinite; }
  .r-disc > span { animation: r-turn 80s linear infinite reverse; }
  .r-glint { animation: r-glint 4.5s ease-in-out 3s infinite; }
  .r-jewel { animation: r-jewel 2.6s ease-in-out var(--d) infinite; }
  .r-section:not(.is-on) :is(.r-beam, .r-dust, .r-rays, .r-ring, .r-disc > span, .r-glint, .r-jewel) { animation-play-state: paused; }

  .r-podium:not(.is-in) .r-hero, .r-podium:not(.is-in) .r-crown { opacity: 0; }
  .r-podium.is-in .r-plinth { animation: r-rise 1.1s ${EASE} var(--late) backwards; }
  .r-podium.is-in .r-figure { animation: r-land 1s ${EASE} calc(var(--late) + .45s) backwards; }
  .r-podium.is-in .r-rays { animation: r-turn 90s linear infinite, r-glow 1.6s ease calc(var(--late) + 1.2s) backwards; }
  .r-podium.is-in .r-crown { animation: r-drop 1.25s linear calc(var(--late) + 1.1s) backwards, r-nod 5s ease-in-out calc(var(--late) + 2.6s) infinite; }
  .r-king.is-tossed .r-crown { animation: r-toss 1.2s linear; }
  .r-spark { animation: r-spark 1.3s cubic-bezier(.2, .7, .3, 1) forwards; }

  .r-list:not(.is-in) .r-row { opacity: 0; }
  .r-list:not(.is-in) .r-fill { transform: scaleX(0); }
  .r-list.is-in .r-row { animation: r-row .9s ${EASE} var(--wait) backwards; }
  .r-row.is-new { animation: r-new 1.3s ${EASE} backwards !important; }
  .r-row.is-new::after { content: ''; position: absolute; inset: 0; background: linear-gradient(100deg, transparent 35%, #FFE3A0 50%, transparent 65%); animation: r-shine 1.4s ease .5s both; }
}
@media (prefers-reduced-motion: reduce) { .r-fill, .r-mini, .r-plinth, .r-row { transition: none; } .r-up { animation: none; } }
@keyframes r-turn { to { rotate: 360deg; } }
@keyframes r-sway { to { rotate: var(--b); } }
@keyframes r-float { 0% { opacity: 0; transform: none; } 12% { opacity: .9; } 70% { opacity: .5; } 100% { opacity: 0; transform: translate(var(--x), -760px) rotate(300deg); } }
@keyframes r-glow { from { opacity: 0; scale: .4; } }
@keyframes r-glint { 0%, 55% { transform: translateX(-130px); } 85%, 100% { transform: translateX(230px); } }
@keyframes r-jewel { 50% { opacity: .55; } }
@keyframes r-rise { from { opacity: 0; transform: translateY(140px); } }
@keyframes r-land { from { opacity: 0; transform: translateY(-50px) scale(.4) rotate(-120deg); } }
/* Toj: tushadi, tegib ikki marta sakraydi va o'rnashadi */
@keyframes r-drop {
  0% { opacity: 0; transform: translateY(-420%) rotate(-24deg); animation-timing-function: cubic-bezier(.5, 0, .9, .6); }
  15% { opacity: 1; }
  46% { transform: translateY(4%) rotate(5deg) scale(1.06, .9); animation-timing-function: cubic-bezier(.2, .6, .4, 1); }
  64% { transform: translateY(-44%) rotate(-7deg); animation-timing-function: cubic-bezier(.6, 0, .9, .6); }
  80% { transform: translateY(2%) rotate(3deg) scale(1.03, .95); animation-timing-function: cubic-bezier(.2, .6, .4, 1); }
  90% { transform: translateY(-9%) rotate(-2deg); animation-timing-function: ease-in; }
  100% { transform: none; }
}
@keyframes r-toss {
  0% { transform: none; animation-timing-function: cubic-bezier(.1, .7, .4, 1); }
  45% { transform: translateY(-120%) rotate(190deg); animation-timing-function: cubic-bezier(.6, 0, .9, .5); }
  80% { transform: translateY(3%) rotate(360deg) scale(1.06, .92); animation-timing-function: ease-out; }
  90% { transform: translateY(-9%) rotate(360deg); }
  100% { transform: rotate(360deg); }
}
@keyframes r-nod { 0%, 100% { transform: none; } 25% { transform: rotate(-3deg) translateY(-2%); } 75% { transform: rotate(3deg) translateY(-2%); } }
@keyframes r-spark { 0% { opacity: 1; transform: none; } 60% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--x), var(--y)) rotate(260deg) scale(.5); } }
@keyframes r-row { from { opacity: 0; transform: translateY(56px) scale(.96); } }
@keyframes r-new { from { opacity: 0; transform: scale(.7); } 50% { opacity: 1; transform: scale(1.03); } }
@keyframes r-shine { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
@keyframes r-up { 0% { opacity: 0; transform: translateY(14px); } 8%, 85% { opacity: 1; transform: none; } 100% { opacity: 0; } }
`;

const SEATS = [{ order: 2, late: '.35s' }, { order: 1, late: '.15s' }, { order: 3, late: '0s' }];
// Oltin chang: joyi, kattaligi va tezligi tasodifiydek, lekin har chizilganda bir xil
const DUST = Array.from({ length: 16 }, (_, i) => ({ left: `${(i * 37 + 9) % 100}%`, size: 5 + (i * 7) % 9, t: 9 + (i * 5) % 8, d: -((i * 3.7) % 15), x: `${((i * 29) % 90) - 45}px` }));
const SPARKS = Array.from({ length: 22 }, (_, i) => {
  const angle = (i / 22) * Math.PI * 2;
  const far = 90 + (i * 47) % 110;
  return { '--x': `${(Math.cos(angle) * far).toFixed(0)}px`, '--y': `${(Math.sin(angle) * far).toFixed(0)}px`, '--s': `${9 + (i * 5) % 12}px`, '--c': ['#F4B942', '#FFF4CC', '#1FB5B0', '#FF8F6B', '#8FB0FF'][i % 5] } as CSSProperties;
});

function Crown() {
  const body = 'M27 120L11 50Q27 86 39 85Q51 80 56 34Q66 76 80 75Q93 66 100 20Q107 66 120 75Q134 76 144 34Q149 80 161 85Q173 86 189 50L173 120Q100 144 27 120Z';
  return (
    <svg viewBox="0 0 200 152" aria-hidden="true">
      <defs>
        <linearGradient id="r-gold" x1="0" x2="1"><stop offset="0" stopColor="#B36F10" /><stop offset=".22" stopColor="#F4B942" /><stop offset=".45" stopColor="#FFF1BD" /><stop offset=".62" stopColor="#F4B942" /><stop offset="1" stopColor="#9A5B0B" /></linearGradient>
        <linearGradient id="r-band" x1="0" x2="1"><stop offset="0" stopColor="#8A4F08" /><stop offset=".3" stopColor="#E3A127" /><stop offset=".48" stopColor="#FFE9A8" /><stop offset=".7" stopColor="#E3A127" /><stop offset="1" stopColor="#7C4607" /></linearGradient>
        <radialGradient id="r-velvet" cx=".5" cy=".3"><stop offset="0" stopColor="#D8344C" /><stop offset="1" stopColor="#6E0F28" /></radialGradient>
        <radialGradient id="r-pearl" cx=".35" cy=".3"><stop offset="0" stopColor="#fff" /><stop offset=".6" stopColor="#FFF1CF" /><stop offset="1" stopColor="#D9A648" /></radialGradient>
        <clipPath id="r-body"><path d={body} /></clipPath>
      </defs>
      <path d="M30 112Q24 62 100 50Q176 62 170 112Q100 132 30 112Z" fill="url(#r-velvet)" />
      <path d={body} fill="url(#r-gold)" stroke="#8A4F08" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M34 104Q100 126 166 104" fill="none" stroke="#FFF4CC" strokeWidth="2" opacity=".7" />
      <path d="M27 110Q100 134 173 110L171 132Q100 156 29 132Z" fill="url(#r-band)" stroke="#8A4F08" strokeWidth="1.5" />
      <g clipPath="url(#r-body)"><path className="r-glint" d="M0 0h26L-6 152h-26z" fill="#fff" opacity=".65" style={{ transform: 'translateX(-130px)' }} /></g>
      {[[11, 47, 7], [56, 30, 8], [144, 30, 8], [189, 47, 7]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="url(#r-pearl)" stroke="#B36F10" />)}
      <g transform="translate(100 12) scale(.062) translate(-200 -200)"><path d={starShape(8, 199, 0.7654)} fill="#F4B942" stroke="#8A4F08" strokeWidth="18" /><path d={starShape(8, 105, 0.7654)} fill="#fff" /></g>
      <g stroke="#7C4607" strokeWidth="1.5">
        <path className="r-jewel" style={{ '--d': '0s' } as CSSProperties} d="M100 126l11 10.500-11 10.500-11-10.500z" fill="#E5294B" />
        <ellipse className="r-jewel" style={{ '--d': '.5s' } as CSSProperties} cx="66" cy="133" rx="8" ry="6.500" transform="rotate(7 66 133)" fill="#1FB5B0" />
        <ellipse className="r-jewel" style={{ '--d': '1s' } as CSSProperties} cx="134" cy="133" rx="8" ry="6.500" transform="rotate(-7 134 133)" fill="#1FB5B0" />
        <circle className="r-jewel" style={{ '--d': '1.5s' } as CSSProperties} cx="41" cy="126.500" r="5" fill="#3158CC" />
        <circle className="r-jewel" style={{ '--d': '2s' } as CSSProperties} cx="159" cy="126.500" r="5" fill="#3158CC" />
        <path d="M100 74l8 13-8 13-8-13z" fill="#3158CC" />
      </g>
    </svg>
  );
}

/** Shoh: bosilsa, tojini osmonga otib, qayta kiyadi */
function King({ name, seen }: { name: string; seen: boolean }) {
  const [burst, setBurst] = useState(0);
  const [tossed, setTossed] = useState(false);
  useEffect(() => {
    if (!seen || calm()) return;
    const timer = window.setTimeout(() => setBurst(1), 2050); // toj boshga tekkan payt
    return () => window.clearTimeout(timer);
  }, [seen]);
  const toss = () => {
    if (tossed || calm()) return;
    setTossed(true);
    window.setTimeout(() => setBurst((n) => n + 1), 950);
    window.setTimeout(() => setTossed(false), 1250);
  };
  return (
    <button type="button" onClick={toss} aria-label={`${name}, tojni otish`} className={`r-figure r-king ${tossed ? 'is-tossed' : ''}`}>
      <span className="r-rays" /><span className="r-ring" />
      <span className="r-disc"><span><NameSeal name={name} initials={initialsOf(name)} /></span></span>
      <span className="r-crown"><Crown /></span>
      {burst > 0 && <span key={burst} aria-hidden="true">{SPARKS.map((style, i) => <span key={i} className="r-spark" style={style} />)}</span>}
    </button>
  );
}

const FIRST = 30;
const MORE = 50;
/** Serverdan kelgan ismlar bilan bir xil ko'rinish: har so'z bosh harf bilan */
const tidy = (name: string) => name.trim().split(/\s+/).map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Element ko'ringan zahoti true bo'lib qoladi */
function useSeen(threshold: number) {
  const [element, ref] = useState<HTMLElement | null>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setSeen(true); observer.disconnect(); } }, { threshold });
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, threshold]);
  return { ref, seen };
}

/** O'rinlar almashsa, qatorlar yangi joyiga sirg'alib boradi. Kim ko'tarilgani va kim yangi kelgani qaytadi. */
function useMoves(root: HTMLElement | null, rows: Row[]) {
  const spots = useRef(new Map<string, { x: number; y: number }>());
  const places = useRef<Map<string, number> | null>(null);
  const [news, setNews] = useState<{ up: Map<string, number>; added: Set<string> }>({ up: new Map(), added: new Set() });

  useLayoutEffect(() => {
    if (!root) return;
    const base = root.getBoundingClientRect();
    const before = spots.current;
    const after = new Map<string, { x: number; y: number }>();
    root.querySelectorAll<HTMLElement>('[data-key]').forEach((el) => {
      // offsetLeft/Top animatsiyaga qaramaydi, shuning uchun yarim yo'lda ham to'g'ri o'lchanadi
      let x = 0;
      let y = 0;
      for (let node: HTMLElement | null = el; node && node !== root; node = node.offsetParent as HTMLElement | null) { x += node.offsetLeft; y += node.offsetTop; }
      const key = el.dataset.key!;
      after.set(key, { x, y });
      const old = before.get(key);
      if (old && places.current && !calm() && base.top < innerHeight && base.bottom > 0 && (old.x !== x || old.y !== y)) {
        el.animate([{ translate: `${old.x - x}px ${old.y - y}px`, zIndex: 2 }, { translate: '0 0', zIndex: 2 }], { duration: 1100, easing: EASE });
      }
    });
    spots.current = after;
  }, [root, rows]);

  useEffect(() => {
    if (!rows.length) return;
    const old = places.current;
    places.current = new Map(rows.map((r) => [r.key, r.place]));
    if (!old) return;
    const up = new Map(rows.flatMap((r) => { const was = old.get(r.key); return was && was > r.place ? [[r.key, was - r.place] as const] : []; }));
    const added = new Set(rows.filter((r) => !old.has(r.key)).map((r) => r.key));
    if (!up.size && !added.size) return;
    setNews({ up, added });
    const timer = window.setTimeout(() => setNews({ up: new Map(), added: new Set() }), 6000);
    return () => window.clearTimeout(timer);
  }, [rows]);
  return news;
}

const Up = ({ by }: { by: number | undefined }) => (by ? <span className="r-up inline-flex items-center gap-0.5 whitespace-nowrap rounded-full bg-white px-2.5 py-0.5 text-[15px] font-bold text-[#101B3F]"><ArrowUp aria-hidden="true" className="h-4 w-4" strokeWidth={3} /><span className="sr-only">Ko'tarildi: </span>{by}</span> : null);
const courseText = (r: Row) => (r.courses ? `${r.courses} ta kursda` : "Kursi yo'q");

const NONE: Row[] = [];

/** Hamma o'quvchilar o'rni bilan. Boshqalarning ismi serverdan qisqa holda keladi, o'ziniki to'liq yoziladi. */
export function Ranking({ board, me, user, load, next }: { board: Board | null | undefined; me: Row | undefined; user: User; load: () => unknown; /** Navbatdagi dars, bo'lsa */ next: string | null }) {
  const [section, setSection] = useState<HTMLElement | null>(null);
  const [on, setOn] = useState(false);
  const podium = useSeen(0.25);
  const ladder = useSeen(0.05);
  const [limit, setLimit] = useState(FIRST);
  const rows = board?.rows ?? NONE;
  const news = useMoves(section, rows);

  // Ekranda bo'lmasa, aylanish to'xtaydi: telefon batareyasi bekorga ketmasin
  useEffect(() => {
    if (!section) return;
    const observer = new IntersectionObserver(([entry]) => setOn(entry.isIntersecting));
    observer.observe(section);
    return () => observer.disconnect();
  }, [section]);

  const top = rows.slice(0, 3);
  const nameOf = (r: Row) => (r.me ? tidy(user.name) : r.name) || "O'quvchi";
  const below = me && me.place > Math.max(3, limit) ? me : null;
  const list = [...rows.slice(3, limit), ...(below ? [below] : [])];
  const best = Math.max(1, ...rows.map((r) => r.lessons));
  const above = me && rows.find((r) => r.place === me.place - 1);
  const need = me && above && above.lessons >= me.lessons ? above.lessons - me.lessons + 1 : 0;

  return (
    <section ref={setSection} id="reyting" aria-labelledby="ranking" className={`r-section r-hall relative mt-20 scroll-mt-16 overflow-clip text-white lg:mt-28 ${on ? 'is-on' : ''}`}>
      <style>{styles}</style>
      <div aria-hidden="true">
        <span className="r-beam" style={{ '--a': '-26deg', '--b': '-10deg', '--d': '0s' } as CSSProperties} />
        <span className="r-beam" style={{ '--a': '26deg', '--b': '10deg', '--d': '-4s' } as CSSProperties} />
      </div>
      <div className="relative mx-auto max-w-[1080px] px-4 py-20 sm:px-10 lg:py-28">
        <div className="relative z-[2] text-center">
          <h2 id="ranking" className="text-[clamp(2.5rem,7.5vw,5.5rem)] font-extrabold leading-[1.02] tracking-[-0.045em]">{!me ? 'Reyting' : me.place === 1 ? 'Toj sizda!' : `Siz ${me.place}-o'rindasiz`}</h2>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-[#D5DFF7] md:text-xl">
            {board && `${board.total} ta o'quvchi. `}Qancha ko'p dars tugatsangiz, shuncha tepaga chiqasiz. Birinchi o'rin toj kiyadi.
            {board && !me && (user.isAdmin ? <> Siz adminsiz, reytingda turmaysiz. <Link to="/admin?bolim=reyting" className="font-semibold text-white underline underline-offset-4">O'rinlarni boshqarish</Link></> : " Siz hozircha reytingda ko'rinmaysiz.")}
          </p>
          {next && need > 0 && (
            <Link to={next} className="p-button mt-7 inline-flex min-h-16 items-center gap-3 rounded-full bg-[#F4B942] px-7 py-3 text-left text-lg font-bold leading-snug text-[#101B3F] hover:bg-white">Yana {need} ta dars tugating va yuqoriga chiqing <ArrowRight aria-hidden="true" className="h-5 w-5 shrink-0" /></Link>
          )}
        </div>

        {board === null && <p className="mx-auto mt-12 max-w-xl rounded-3xl bg-white px-6 py-10 text-center text-lg text-[#101B3F]">Reyting yuklanmadi. <button type="button" onClick={() => void load()} className="font-semibold text-[#2443A8] underline underline-offset-4">Qayta yuklash</button></p>}

        {top.length > 0 && (
          <div className="relative mx-auto mt-28 max-w-[820px] sm:mt-40">
            <div aria-hidden="true" className="absolute inset-0">{DUST.map((d, i) => <span key={i} className="r-dust" style={{ left: d.left, width: d.size, height: d.size, '--t': `${d.t}s`, '--d': `${d.d}s`, '--x': d.x } as CSSProperties} />)}</div>
            <ol ref={podium.ref as (el: HTMLOListElement | null) => void} className={`r-podium ${podium.seen ? 'is-in' : ''}`}>
              {top.map((r, i) => {
                const name = nameOf(r);
                const longest = Math.max(...name.split(/\s+/).map((w) => w.length));
                return (
                  <li key={r.key} data-key={r.key} className={`r-hero is-${i + 1} min-w-0`} style={{ order: SEATS[i].order, '--late': SEATS[i].late } as CSSProperties}>
                    {i === 0 ? <King name={name} seen={podium.seen} /> : (
                      <span aria-hidden="true" className="r-figure"><span className="r-ring" /><span className="r-disc"><span><NameSeal name={name} initials={initialsOf(name)} /></span></span></span>
                    )}
                    <div className="r-plinth">
                      <p className="font-extrabold leading-tight tracking-tight [overflow-wrap:anywhere]" style={{ fontSize: `clamp(.875rem, min(${(88 / (longest * 0.6)).toFixed(1)}cqw, 13.5cqw), 1.9rem)` }}>{name}</p>
                      <p className="mt-1 text-[clamp(.9375rem,8.5cqw,1.25rem)] font-bold leading-snug text-[#FFE3A0]">{r.lessons} ta dars</p>
                      <p className="text-[clamp(.875rem,7.5cqw,1.0625rem)] leading-snug text-[#D5DFF7]">{courseText(r)}</p>
                      {(r.me || news.up.has(r.key)) && <p className="mt-1.5 flex flex-wrap justify-center gap-1.5">{r.me && <span className="rounded-full bg-white px-3 py-0.5 text-[15px] font-bold text-[#101B3F]">Siz</span>}<Up by={news.up.get(r.key)} /></p>}
                      <p className="r-digit">{r.place}<span className="sr-only">-o'rin</span></p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        )}

        {list.length > 0 && (
          <ol ref={ladder.ref as (el: HTMLOListElement | null) => void} className={`r-list relative mt-12 grid gap-2.5 lg:mt-16 ${ladder.seen ? 'is-in' : ''}`}>
            {list.map((r, i) => {
              const name = nameOf(r);
              return (
                <li key={r.key} data-key={r.key} className={`r-row ${r.me ? 'is-me' : ''} ${news.added.has(r.key) ? 'is-new' : ''} ${r === below && r.place > limit + 1 ? 'mt-5' : ''}`} style={{ '--share': (r.lessons / best).toFixed(3), '--wait': `${Math.min(i, 10) * 0.07}s` } as CSSProperties}>
                  <span aria-hidden="true" className="r-fill" />
                  <span className={`text-center font-extrabold leading-none tracking-[-0.04em] tabular-nums ${r.place > 99 ? 'w-11 text-xl sm:w-14 sm:text-2xl' : 'w-9 text-2xl sm:w-12 sm:text-3xl'}`}>{r.place}<span className="sr-only">-o'rin</span></span>
                  <span aria-hidden="true" className="r-mini"><NameSeal name={name} initials={initialsOf(name)} /></span>
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="text-lg font-extrabold leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-2xl">{name}</span>
                      {r.fresh && <span className="rounded-full bg-[#1FB5B0] px-2.5 py-0.5 text-sm font-bold text-[#0C1540]">Yangi</span>}
                      <Up by={news.up.get(r.key)} />
                    </span>
                    <span className="r-sub mt-0.5 block leading-snug">{courseText(r)}</span>
                  </span>
                  <span className="text-right leading-none"><span className="block text-2xl font-extrabold tracking-[-0.04em] tabular-nums sm:text-4xl">{r.lessons}</span><span className="r-sub mt-1 block text-[15px] font-semibold">dars</span></span>
                </li>
              );
            })}
          </ol>
        )}
        {rows.filter((r) => r !== below).length > limit && <button type="button" onClick={() => setLimit((n) => n + MORE)} className="p-button mt-5 h-16 w-full rounded-full bg-[#2443A8] px-8 text-lg font-bold text-white hover:bg-white hover:text-[#101B3F]">Yana ko'rsatish</button>}
      </div>
    </section>
  );
}
