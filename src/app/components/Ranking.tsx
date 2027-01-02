import { CSSProperties, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { User } from '../context/AuthContext';
import { useLive } from '../lib/live';
import { supabase } from '../lib/supabase';
import { initialsOf, NameSeal } from './NameSeal';
import { STAR } from './TileWall';

interface Row { place: number; name: string; courses: number; lessons: number; fresh: boolean; me: boolean }
export interface Board { total: number; rows: Row[] }

/** undefined: yuklanmoqda, null: yuklab bo'lmadi */
export function useRanking(user: User | null) {
  const [board, setBoard] = useState<Board | null | undefined>(undefined);
  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc('leaderboard', {}, { get: true });
    // Internet uzilsa, ekrandagi reyting joyida qoladi
    setBoard((old) => (error || !data ? old ?? null : JSON.stringify(old) === JSON.stringify(data) ? old : (data as Board)));
  }, []);
  // O'z kursi yoki darsi o'zgarsa darrov, boshqalarniki esa bir daqiqada bir yangilanadi
  const mine = user && `${user.id} ${user.name} ${user.completed.length} ${user.enrollments.map((e) => e.status).join()}`;
  useEffect(() => { if (mine) void load(); }, [mine, load]);
  useLive('enrollments', load, Boolean(user));
  return { board, load, me: board?.rows.find((r) => r.me) };
}

const EASE = 'cubic-bezier(.16, 1, .3, 1)';
const styles = `
.r-star { clip-path: ${STAR}; }
/* Uchta ravoq: o'rtadagisi birinchi o'rin, shuning uchun eng baland */
.r-podium { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); align-items: end; gap: clamp(6px, 1.4vw, 14px); }
.r-arch { position: relative; display: flex; flex-direction: column; align-items: center; height: var(--h); padding: 30% 6% 0; clip-path: url(#p-arch-shape); background: var(--room); color: var(--ink); container-type: inline-size; text-align: center; }
.r-seal { width: 78cqw; max-width: 170px; aspect-ratio: 1; flex: none; }
.r-row { display: grid; grid-template-columns: 56px minmax(0, 1fr) auto; align-items: center; gap: 4px 14px; min-height: 76px; padding: 10px 20px 10px 12px; border-radius: 20px; background: #fff; }
.r-row.is-me { background: #101B4D; color: #fff; }
.r-row .r-star { transition: rotate .8s ${EASE}; }
.r-row:hover .r-star { rotate: 45deg; }
.r-row:hover .r-star > span { rotate: -45deg; }
.r-row .r-star > span { transition: rotate .8s ${EASE}; }
@media (prefers-reduced-motion: no-preference) {
  .r-board:not(.is-in) .r-arch, .r-board:not(.is-in) .r-row { opacity: 0; }
  .r-board.is-in .r-arch { animation: r-rise 1.2s ${EASE} var(--late) backwards; }
  .r-board.is-in .r-seal { animation: r-spin 1.5s ${EASE} calc(var(--late) + .25s) backwards; }
  .r-board.is-in .r-row { animation: r-row .8s ${EASE} var(--late) backwards; }
}
@media (prefers-reduced-motion: reduce) { .r-row .r-star, .r-row .r-star > span { transition: none; } }
@keyframes r-rise { from { transform: translateY(100%); } }
@keyframes r-spin { from { transform: scale(0) rotate(-180deg); } }
@keyframes r-row { from { opacity: 0; transform: translateX(48px); } }
`;

const ARCHES = [
  { order: 2, height: 'clamp(300px, 46vw, 480px)', room: '#F4B942', ink: '#101B3F', late: '.3s' },
  { order: 1, height: 'clamp(262px, 40vw, 410px)', room: '#1FB5B0', ink: '#101B3F', late: '.15s' },
  { order: 3, height: 'clamp(240px, 36vw, 370px)', room: '#2443A8', ink: '#FFFFFF', late: '0s' },
];
/** Serverdan kelgan ismlar bilan bir xil ko'rinish: har so'z bosh harf bilan */
const tidy = (name: string) => name.trim().split(/\s+/).map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
const FIRST = 10;
const MORE = 25;
const result = (r: Row) => (r.courses ? `${r.courses} ta kurs, ${r.lessons} ta dars` : "Kursi yo'q");
const Fresh = ({ me = false }: { me?: boolean }) => <span className={`whitespace-nowrap rounded-full px-3 py-0.5 text-[15px] font-bold ${me ? 'bg-[#1FB5B0] text-[#101B3F]' : 'bg-[#C5EBE8] text-[#101B3F]'}`}>Yangi</span>;

function Line({ row, name, late }: { row: Row; name: string; late: number }) {
  return (
    <li className={`r-row ${row.me ? 'is-me' : ''}`} style={{ '--late': `${late}s` } as CSSProperties}>
      <span className="r-star flex h-14 w-14 items-center justify-center" style={{ background: row.me ? '#F4B942' : row.courses ? '#C9D8FB' : '#E3EAF6', color: '#101B3F' }}>
        <span className={`font-extrabold tabular-nums ${row.place > 999 ? 'text-sm' : row.place > 99 ? 'text-base' : 'text-xl'}`}>{row.place}<span className="sr-only">-o'rin</span></span>
      </span>
      <span className="min-w-0">
        <span className="block text-lg font-extrabold leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-xl">{name}</span>
        <span className={`mt-0.5 block leading-snug ${row.me ? 'text-[#D5DFF7]' : 'text-[#56617F]'}`}>{result(row)}</span>
      </span>
      {row.fresh && <Fresh me={row.me} />}
    </li>
  );
}

/** Hamma o'quvchilar o'rni bilan. Boshqalarning ismi serverdan qisqa holda keladi, o'ziniki to'liq yoziladi. */
export function Ranking({ board, me, user, load }: { board: Board | null | undefined; me: Row | undefined; user: User; load: () => unknown }) {
  const [element, ref] = useState<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);
  const [limit, setLimit] = useState(FIRST);
  useEffect(() => {
    if (!element || !board) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setInView(true); observer.disconnect(); } }, { threshold: 0.08 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, board]);

  const rows = board?.rows ?? [];
  const top = rows.slice(0, 3);
  const list = rows.slice(3, limit);
  const nameOf = (r: Row) => (r.me ? tidy(user.name) : r.name) || "O'quvchi";
  const below = me && me.place > Math.max(3, limit) ? me : null;

  return (
    <section ref={ref} id="reyting" aria-labelledby="ranking" className={`r-board overflow-x-clip mx-auto max-w-[1360px] scroll-mt-16 px-4 pt-20 sm:px-10 lg:pt-28 2xl:max-w-[1600px] ${inView ? 'is-in' : ''}`}>
      <style>{styles}</style>
      <div className="grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div>
          <h2 id="ranking" className="px-1 text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] md:text-6xl">{me ? `Siz ${me.place}-o'rindasiz` : 'Reyting'}</h2>
          <p className="mt-4 max-w-xl px-1 text-lg leading-relaxed text-[#56617F] md:text-xl">
            {board && `Jami ${board.total} ta o'quvchi. `}Avval ochiq kurslar, keyin tugatilgan darslar soni hisoblanadi.
            {board && !me && (user.isAdmin ? <> Siz adminsiz, reytingda turmaysiz. <Link to="/admin?bolim=reyting" className="font-semibold text-[#2443A8] underline underline-offset-4">O'rinlarni boshqarish</Link></> : " Siz hozircha reytingda ko'rinmaysiz.")}
          </p>
          {top.length > 0 && (
            <ol className="r-podium mt-10 overflow-hidden lg:mt-12">
              {top.map((r, i) => {
                const arch = ARCHES[i];
                const name = nameOf(r);
                const longest = Math.max(...name.split(/\s+/).map((w) => w.length));
                return (
                  <li key={r.place} className="flex flex-col justify-end" style={{ order: arch.order }}>
                    <div className="r-arch" style={{ '--h': arch.height, '--room': arch.room, '--ink': arch.ink, '--late': arch.late } as CSSProperties}>
                      <span aria-hidden="true" className="r-seal"><NameSeal name={name} initials={initialsOf(name)} /></span>
                      <span className="mt-[5cqw] text-[clamp(1.75rem,22cqw,3.5rem)] font-extrabold leading-none tracking-[-0.05em] tabular-nums">{r.place}<span className="sr-only">-o'rin</span></span>
                      <span className="mt-[3cqw] font-extrabold leading-tight tracking-tight [overflow-wrap:anywhere]" style={{ fontSize: `clamp(.8125rem, min(${(92 / (longest * 0.6)).toFixed(1)}cqw, 13cqw), 1.5rem)` }}>{name}</span>
                      <span className="mt-1 text-[clamp(.8125rem,8.5cqw,1.0625rem)] font-semibold leading-snug">{r.courses ? <>{r.courses} ta kurs<br />{r.lessons} ta dars</> : "Kursi yo'q"}</span>
                      {r.me && <span className="mt-2 rounded-full bg-[#101B4D] px-3 py-0.5 text-[15px] font-bold text-white">Siz</span>}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
        <div className="lg:pt-2">
          {board === null && <p className="rounded-3xl bg-white px-6 py-10 text-lg">Reyting yuklanmadi. <button type="button" onClick={() => void load()} className="font-semibold text-[#2443A8] underline underline-offset-4">Qayta yuklash</button></p>}
          <ol className="grid gap-2">
            {list.map((r, i) => <Line key={r.place} row={r} name={nameOf(r)} late={Math.min(i, 12) * 0.06 + 0.2} />)}
            {below && (
              <>
                {below.place > limit + 1 && <li aria-hidden="true" className="flex justify-center gap-2 py-2">{[0, 1, 2].map((i) => <span key={i} className="r-star h-3 w-3 bg-[#8C9CC4]" />)}</li>}
                <Line row={below} name={nameOf(below)} late={0.9} />
              </>
            )}
          </ol>
          {rows.filter((r) => r !== below).length > limit && <button type="button" onClick={() => setLimit((n) => n + MORE)} className="p-button mt-4 h-14 w-full rounded-full bg-[#C9D8FB] px-8 text-lg font-bold hover:bg-[#101B4D] hover:text-white">Yana ko'rsatish</button>}
        </div>
      </div>
    </section>
  );
}
