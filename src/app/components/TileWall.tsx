import { CSSProperties, useMemo } from 'react';

const EASE = 'cubic-bezier(.16, 1, .3, 1)';
/** Sakkiz qirrali yulduz. Uchlari katak chetiga tegadi, shuning uchun yonma-yon turganda orasida xoch chiqadi */
export const STAR = `polygon(${Array.from({ length: 16 }, (_, i) => {
  const radius = i % 2 ? 38.27 : 50;
  return `${(50 + radius * Math.cos((i * Math.PI) / 8)).toFixed(2)}% ${(50 + radius * Math.sin((i * Math.PI) / 8)).toFixed(2)}%`;
}).join(',')})`;

/** Bitta koshinning rangi: tinch holati (rest, ichida gem) va yongan holati (lit, ichida ink) */
export interface Glaze { rest: string; gem: string; lit: string; ink: string }

const COLUMNS = 21;
const ROWS = 15;

const styles = `
.t-tiles { --size: max(66px, 5vw); position: absolute; top: 0; left: 50%; display: grid; grid-template-columns: repeat(${COLUMNS}, var(--size)); transform: translateX(-50%); }
@media (min-width: 640px) { .t-tiles { --size: max(104px, 5vw); } }
.t-tile { position: relative; aspect-ratio: 1; clip-path: ${STAR}; background: var(--a); scale: .95; transition: background-color .7s ease, rotate 1.4s ${EASE}; }
.t-tile::after { content: ''; position: absolute; inset: 27%; clip-path: ${STAR}; background: var(--b); rotate: 22.5deg; transition: background-color .7s ease; }
.t-tile:hover { rotate: 90deg; transition-duration: .7s, .25s; }
@media (prefers-reduced-motion: no-preference) { .t-tile { animation: t-tile .9s ${EASE} var(--wait) backwards; } }
@media (prefers-reduced-motion: reduce) { .t-tile, .t-tile::after, .t-tile:hover { transition: none; } }
@keyframes t-tile { from { opacity: 0; transform: scale(.2) rotate(-90deg); } }
`;

/**
 * Koshin devor: lit oshgani sari bir nuqtadan boshlab yonadi, kursor tekkan koshin buriladi.
 * shift: o'sha nuqta o'rtadan necha ustun chetda. Ranglar o'rtaga nisbatan simmetrik.
 */
export function TileWall({ glazes, lit, shift = 0, row = 2 }: { glazes: Glaze[]; lit: number; shift?: number; row?: number }) {
  const tiles = useMemo(() => Array.from({ length: COLUMNS * ROWS }, (_, i) => {
    const column = (i % COLUMNS) - (COLUMNS - 1) / 2;
    const line = Math.floor(i / COLUMNS);
    return { kind: Math.abs(column) + line, far: Math.hypot(column - shift, line - row) };
  }), [shift, row]);
  return (
    <div aria-hidden="true" className="fixed inset-0 overflow-hidden">
      <style>{styles}</style>
      <div className="t-tiles">
        {tiles.map(({ kind, far }, i) => {
          const glaze = glazes[kind % glazes.length];
          const on = lit > 0 && far <= 2 + lit * 1.1;
          return <span key={i} className="t-tile" style={{ '--a': on ? glaze.lit : glaze.rest, '--b': on ? glaze.ink : glaze.gem, '--wait': `${(far * 0.05).toFixed(2)}s` } as CSSProperties} />;
        })}
      </div>
    </div>
  );
}
