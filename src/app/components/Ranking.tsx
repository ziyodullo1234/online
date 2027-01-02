import { CSSProperties, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, ArrowUp } from 'lucide-react';
import { User } from '../context/AuthContext';
import { useLive } from '../lib/live';
import { supabase } from '../lib/supabase';
import { initialsOf, NameSeal } from './NameSeal';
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
const WALL = tiles('#0B6A6D', '#0A5F63');
const LEAF = tiles('#2443A8', '#1A2A6B');
const styles = `
.r-star { clip-path: ${STAR}; }
.r-wall { background-color: #0A5F63; background-image: ${WALL}; background-size: 120px; background-position: center top; }
.r-podium { display: grid; grid-template-columns: 1fr 1.22fr 1fr; align-items: start; gap: clamp(8px, 2.6vw, 40px); }
.r-hero { container-type: inline-size; text-align: center; }

/* Yon ravoqlar pastroq: uchalasining tagi bir chiziqda turadi, ism necha qator bo'lishidan qat'i nazar */
.r-hero.is-side > div { margin-top: 29.7cqw; }

/* Peshtoq: oltin hoshiya, ichida eshik ortida aylanib turgan naqsh */
.r-frame { position: relative; padding: clamp(4px, 2.2cqw, 8px) clamp(4px, 2.2cqw, 8px) 0; background: var(--edge); clip-path: url(#p-arch-shape); aspect-ratio: .74; }
.r-room { position: relative; height: 100%; overflow: hidden; clip-path: url(#p-arch-shape); perspective: 900px; background: var(--room); }
.r-halo { position: absolute; left: 50%; top: 59%; width: 150%; aspect-ratio: 1; translate: -50% -50%; clip-path: ${STAR}; background: #fff; opacity: .16; }
.r-halo.is-small { width: 112%; opacity: .2; }
.r-seal { position: absolute; left: 50%; top: 59%; width: 84%; aspect-ratio: 1; translate: -50% -50%; }
.r-room .r-leaf { position: absolute; top: 0; bottom: 0; width: 50.3%; background: #1A2A6B ${LEAF}; background-size: clamp(36px, 24cqw, 72px); backface-visibility: hidden; transition: transform 1.7s ${EASE} var(--late); }
.r-leaf.is-left { left: 0; transform-origin: left; box-shadow: inset -2px 0 0 #F4B942; }
.r-leaf.is-right { right: 0; transform-origin: right; box-shadow: inset 2px 0 0 #F4B942; }
.r-podium.is-in .r-leaf.is-left { transform: rotateY(-96deg); }
.r-podium.is-in .r-leaf.is-right { transform: rotateY(96deg); }
.r-number { position: relative; z-index: 1; display: flex; align-items: center; justify-content: center; width: clamp(56px, 36cqw, 108px); aspect-ratio: 1; margin: calc(clamp(56px, 36cqw, 108px) / -2) auto 0; }
.r-number::before { content: ''; position: absolute; inset: 0; clip-path: ${STAR}; background: #fff; }
.r-number::after { content: ''; position: absolute; inset: 7%; clip-path: ${STAR}; background: #101B4D; }
.r-twinkle { position: absolute; clip-path: ${STAR}; background: #FFE3A0; }

/* Qatorning o'zi chiziq: rangi darslar soniga qarab to'ladi */
.r-row { position: relative; display: grid; grid-template-columns: auto auto minmax(0, 1fr) auto; align-items: center; gap: 0 clamp(8px, 1.6vw, 18px); min-height: 84px; overflow: hidden; border-radius: 22px; background: #fff; color: #101B3F; padding: 10px clamp(12px, 2vw, 26px) 10px clamp(8px, 1.2vw, 14px); }
.r-row > * { position: relative; }
.r-fill { position: absolute !important; inset: 0 auto 0 0; width: 100%; background: #BDEBE6; transform-origin: left; transform: scaleX(var(--share)); transition: transform 1.4s ${EASE} var(--wait, 0s); }
.r-row.is-me { background: #F4B942; box-shadow: 0 0 0 4px #FFF1CF; }
.r-row.is-me .r-fill { background: #FFD982; }
.r-mini { width: 56px; height: 56px; transition: rotate 1s ${EASE}; }
.r-row:hover .r-mini { rotate: 90deg; }
.r-up { animation: r-up 6s ${EASE} forwards; }

@media (prefers-reduced-motion: no-preference) {
  .r-halo { animation: r-turn 70s linear infinite; }
  .r-halo.is-small { animation: r-turn 50s linear infinite reverse; }
  .r-seal { animation: r-turn var(--speed) linear infinite; }
  .r-section:not(.is-on) .r-halo, .r-section:not(.is-on) .r-seal, .r-section:not(.is-on) .r-twinkle { animation-play-state: paused; }
  .r-twinkle { animation: r-twinkle 2.8s ease-in-out var(--d) infinite; }
  .r-podium:not(.is-in) .r-hero { opacity: 0; }
  .r-podium.is-in .r-hero { animation: r-rise 1.1s ${EASE} calc(var(--late) - .35s) backwards; }
  .r-podium.is-in .r-number { animation: r-pop .9s ${EASE} calc(var(--late) + .5s) backwards; }
  .r-list:not(.is-in) .r-row { opacity: 0; }
  .r-list:not(.is-in) .r-fill { transform: scaleX(0); }
  .r-list.is-in .r-row { animation: r-row .9s ${EASE} var(--wait) backwards; }
  .r-row.is-new { animation: r-new 1.3s ${EASE} backwards !important; }
  .r-row.is-new::after { content: ''; position: absolute; inset: 0; background: linear-gradient(100deg, transparent 35%, #FFE3A0 50%, transparent 65%); animation: r-shine 1.4s ease .5s both; }
}
@media (prefers-reduced-motion: reduce) { .r-leaf { display: none; } .r-fill, .r-mini { transition: none; } .r-up { animation: none; } }
@keyframes r-turn { to { rotate: 360deg; } }
@keyframes r-rise { from { opacity: 0; transform: translateY(90px); } }
@keyframes r-pop { from { transform: scale(0) rotate(-180deg); } }
@keyframes r-row { from { opacity: 0; transform: translateY(56px) scale(.96); } }
@keyframes r-new { from { opacity: 0; transform: scale(.7); } 50% { opacity: 1; transform: scale(1.03); } }
@keyframes r-shine { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
@keyframes r-twinkle { 0%, 100% { transform: scale(.3) rotate(0deg); opacity: .25; } 50% { transform: scale(1) rotate(90deg); opacity: 1; } }
@keyframes r-up { 0% { opacity: 0; transform: translateY(14px); } 8%, 85% { opacity: 1; transform: none; } 100% { opacity: 0; } }
`;

const PORTALS = [
  { order: 2, room: '#F4B942', edge: '#FFE3A0', late: '1s', speed: '60s' },
  { order: 1, room: '#3158CC', edge: '#F4B942', late: '.7s', speed: '80s' },
  { order: 3, room: '#FF8F6B', edge: '#F4B942', late: '.4s', speed: '90s' },
];
const TWINKLES = [[10, 20, 16], [84, 14, 20], [95, 46, 12], [2, 52, 13], [72, 2, 11]];
const FIRST = 30;
const MORE = 25;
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

const Up = ({ by }: { by: number | undefined }) => (by ? <span className="r-up inline-flex items-center gap-0.5 whitespace-nowrap rounded-full bg-[#101B4D] px-2.5 py-0.5 text-[15px] font-bold text-white"><ArrowUp aria-hidden="true" className="h-4 w-4" strokeWidth={3} /><span className="sr-only">Ko'tarildi: </span>{by}</span> : null);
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
    <section ref={setSection} id="reyting" aria-labelledby="ranking" className={`r-section r-wall relative mt-20 scroll-mt-16 overflow-clip text-white lg:mt-28 ${on ? 'is-on' : ''}`}>
      <style>{styles}</style>
      <div className="relative mx-auto max-w-[1080px] px-4 py-20 sm:px-10 lg:py-28">
        <div className="text-center">
          <h2 id="ranking" className="text-[clamp(2.5rem,7.5vw,5.5rem)] font-extrabold leading-[1.02] tracking-[-0.045em]">{me ? <>Siz <span key={me.place} className="inline-block">{me.place}-o'rindasiz</span></> : 'Reyting'}</h2>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-[#D9F3F0] md:text-xl">
            {board && `${board.total} ta o'quvchi. `}Qancha ko'p dars tugatsangiz, shuncha tepaga chiqasiz.
            {board && !me && (user.isAdmin ? <> Siz adminsiz, reytingda turmaysiz. <Link to="/admin?bolim=reyting" className="font-semibold text-white underline underline-offset-4">O'rinlarni boshqarish</Link></> : " Siz hozircha reytingda ko'rinmaysiz.")}
          </p>
          {next && need > 0 && (
            <Link to={next} className="p-button mt-7 inline-flex min-h-16 items-center gap-3 rounded-full bg-[#F4B942] px-7 py-3 text-left text-lg font-bold leading-snug text-[#101B3F] hover:bg-white">Yana {need} ta dars tugating va yuqoriga chiqing <ArrowRight aria-hidden="true" className="h-5 w-5 shrink-0" /></Link>
          )}
        </div>

        {board === null && <p className="mx-auto mt-12 max-w-xl rounded-3xl bg-white px-6 py-10 text-center text-lg text-[#101B3F]">Reyting yuklanmadi. <button type="button" onClick={() => void load()} className="font-semibold text-[#2443A8] underline underline-offset-4">Qayta yuklash</button></p>}

        {top.length > 0 && (
          <ol ref={podium.ref as (el: HTMLOListElement | null) => void} className={`r-podium mx-auto mt-14 max-w-[880px] lg:mt-20 ${podium.seen ? 'is-in' : ''}`}>
            {top.map((r, i) => {
              const portal = PORTALS[i];
              const name = nameOf(r);
              const longest = Math.max(...name.split(/\s+/).map((w) => w.length));
              return (
                <li key={r.key} data-key={r.key} className={`r-hero relative min-w-0 ${i ? 'is-side' : ''}`} style={{ order: portal.order, '--room': portal.room, '--edge': portal.edge, '--late': portal.late, '--speed': portal.speed } as CSSProperties}>
                  <span className="sr-only">{r.place}-o'rin</span>
                  <div aria-hidden="true" className="relative">
                    <div className="r-frame">
                      <div className="r-room">
                        <span className="r-halo" /><span className="r-halo is-small" />
                        <span className="r-seal"><NameSeal name={name} initials={initialsOf(name)} /></span>
                        <span className="r-leaf is-left" /><span className="r-leaf is-right" />
                      </div>
                    </div>
                    {i === 0 && TWINKLES.map(([x, y, size], n) => <span key={n} className="r-twinkle" style={{ left: `${x}%`, top: `${y}%`, width: size, height: size, '--d': `${n * 0.55}s` } as CSSProperties} />)}
                    <span className="r-number"><span className="relative z-[1] font-extrabold leading-none tracking-[-0.04em] text-white" style={{ fontSize: 'clamp(1.5rem, 17cqw, 3.1rem)' }}>{r.place}</span></span>
                  </div>
                  <p className="mt-2 font-extrabold leading-tight tracking-tight [overflow-wrap:anywhere] sm:mt-3" style={{ fontSize: `clamp(.875rem, min(${(98 / (longest * 0.6)).toFixed(1)}cqw, 15cqw), 2rem)` }}>{name}</p>
                  <p className="mt-1 text-[clamp(.9375rem,8.5cqw,1.25rem)] font-bold leading-snug text-[#FFE3A0]">{r.lessons} ta dars</p>
                  <p className="text-[clamp(.875rem,7.5cqw,1.0625rem)] leading-snug text-[#D9F3F0]">{courseText(r)}</p>
                  <p className="mt-1.5 flex min-h-7 flex-wrap justify-center gap-1.5">{r.me && <span className="rounded-full bg-[#F4B942] px-3 py-0.5 text-[15px] font-bold text-[#101B3F]">Siz</span>}<Up by={news.up.get(r.key)} /></p>
                </li>
              );
            })}
          </ol>
        )}

        {list.length > 0 && (
          <ol ref={ladder.ref as (el: HTMLOListElement | null) => void} className={`r-list mt-10 grid gap-2.5 lg:mt-14 ${ladder.seen ? 'is-in' : ''}`}>
            {list.map((r, i) => {
              const name = nameOf(r);
              return (
                <li key={r.key} data-key={r.key} className={`r-row ${r.me ? 'is-me' : ''} ${news.added.has(r.key) ? 'is-new' : ''} ${r === below && r.place > limit + 1 ? 'mt-5' : ''}`} style={{ '--share': (r.lessons / best).toFixed(3), '--wait': `${Math.min(i, 10) * 0.07}s` } as CSSProperties}>
                  <span aria-hidden="true" className="r-fill" />
                  <span className={`text-center font-extrabold leading-none tracking-[-0.04em] tabular-nums ${r.place > 99 ? 'w-11 text-xl' : 'w-9 text-2xl sm:w-12 sm:text-3xl'}`}>{r.place}<span className="sr-only">-o'rin</span></span>
                  <span aria-hidden="true" className="r-mini"><NameSeal name={name} initials={initialsOf(name)} /></span>
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="text-lg font-extrabold leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-2xl">{name}</span>
                      {r.fresh && <span className="rounded-full bg-[#101B4D] px-2.5 py-0.5 text-sm font-bold text-white">Yangi</span>}
                      <Up by={news.up.get(r.key)} />
                    </span>
                    <span className="mt-0.5 block leading-snug text-[#3C4868]">{courseText(r)}</span>
                  </span>
                  <span className="text-right leading-none"><span className="block text-2xl font-extrabold tracking-[-0.04em] tabular-nums sm:text-4xl">{r.lessons}</span><span className="mt-1 block text-[15px] font-semibold text-[#3C4868]">dars</span></span>
                </li>
              );
            })}
          </ol>
        )}
        {rows.filter((r) => r !== below).length > limit && <button type="button" onClick={() => setLimit((n) => n + MORE)} className="p-button mt-5 h-16 w-full rounded-full bg-[#0E8C8C] px-8 text-lg font-bold text-white hover:bg-white hover:text-[#101B3F]">Yana ko'rsatish</button>}
      </div>
    </section>
  );
}
