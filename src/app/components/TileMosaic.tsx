import { categories } from './courseMeta';

const R = 80; // yulduz radiusi
const CELL = R * 2;

const starPoints = Array.from({ length: 16 }, (_, i) => {
  const radius = i % 2 === 0 ? R : R * 0.7654;
  const angle = (i * Math.PI) / 8;
  return `${(radius * Math.cos(angle)).toFixed(2)},${(radius * Math.sin(angle)).toFixed(2)}`;
}).join(' ');

const a = R * 0.2929;
const b = R * 0.7071;
const crossPoints = [
  [0, R], [a, b], [a, a], [b, a], [R, 0], [b, -a], [a, -a], [a, -b],
  [0, -R], [-a, -b], [-a, -a], [-b, -a], [-R, 0], [-b, a], [-a, a], [-a, b],
].map((p) => p.join(',')).join(' ');

const BLUES = ['#2443A8', '#1C3485', '#3158CC', '#1C3485', '#2443A8'];

interface Props {
  cols?: number;
  rows?: number;
  className?: string;
  /** Yo'nalish yulduzlarining o'rni: [ustun, qator] */
  spots?: [number, number][];
  onSelect?: (categoryId: string) => void;
}

/** Yulduz va xoch shaklidagi koshin naqshi. onSelect berilsa, yulduzlar tugma bo'ladi. */
export function TileMosaic({ cols = 4, rows = 4, className, spots = [[1, 0], [2, 1], [1, 2]], onSelect }: Props) {
  const isSpot = (c: number, r: number) => spots.findIndex(([sc, sr]) => sc === c && sr === r);

  return (
    <svg
      viewBox={`0 0 ${cols * CELL} ${rows * CELL}`}
      className={className}
      preserveAspectRatio="xMidYMid slice"
      role={onSelect ? 'group' : undefined}
      aria-label={onSelect ? "Yo'nalishni tanlang" : undefined}
      aria-hidden={onSelect ? undefined : true}
    >
      <g stroke="#14235C" strokeWidth="3">
        {Array.from({ length: (cols + 1) * (rows + 1) }, (_, i) => {
          const c = i % (cols + 1);
          const r = Math.floor(i / (cols + 1));
          return (
            <polygon
              key={i}
              points={crossPoints}
              transform={`translate(${c * CELL} ${r * CELL})`}
              fill={(c * 2 + r) % 5 === 1 ? '#17A3A0' : '#0F1B4A'}
            />
          );
        })}
      </g>

      {Array.from({ length: cols * rows }, (_, i) => {
        const c = i % cols;
        const r = Math.floor(i / cols);
        const spot = isSpot(c, r);
        const category = spot >= 0 ? categories[spot] : undefined;
        const interactive = category && onSelect;
        return (
          <g key={i} transform={`translate(${c * CELL + R} ${r * CELL + R})`}>
            <g
              className={`tile-star ${interactive ? 'tile-link' : ''}`}
              style={{ animationDelay: `${(c + r) * 70}ms` }}
              {...(interactive && {
                role: 'button',
                tabIndex: 0,
                'aria-label': `${category.name} kurslari`,
                onClick: () => onSelect(category.id),
                onKeyDown: (e: React.KeyboardEvent) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect(category.id);
                  }
                },
              })}
            >
              <polygon points={starPoints} fill={category?.color ?? BLUES[(c * 3 + r * 2) % 5]} stroke="#14235C" strokeWidth="3" />
              {category ? (
                <g fill="#101B3F" textAnchor="middle" style={{ pointerEvents: 'none' }}>
                  <text y={onSelect ? 6 : 13} fontSize="38" fontWeight="800">{category.glyph}</text>
                  {onSelect && <text y="31" fontSize="16" fontWeight="600">{category.short}</text>}
                </g>
              ) : (
                <polygon points={starPoints} transform="scale(.42)" fill="#14235C" fillOpacity=".55" />
              )}
            </g>
          </g>
        );
      })}
    </svg>
  );
}
