// Robot bosqichlari. ^ > v < robotning joyi va qaragan tomoni, * yulduz, # devor.
// loop: dastur yulduzga yetguncha boshidan takrorlanaveradi.

export type Command = 'F' | 'L' | 'R';
export interface Level { map: string[]; slots: number; loop: boolean }
export interface Robot { x: number; y: number; turn: number }

export const LEVELS: Level[] = [
  { slots: 4, loop: false, map: ['......', '......', '>..*..', '......', '......', '......'] },
  { slots: 6, loop: false, map: ['......', '..*...', '..#...', '>.....', '......', '......'] },
  { slots: 8, loop: false, map: ['......', '.>..#.', '.##.#.', '.*...#', '......', '......'] },
  { slots: 9, loop: false, map: ['......', '.#*#..', '.#.#..', '......', '.##.##', '...^..'] },
  { slots: 1, loop: true, map: ['......', '......', '>....*', '......', '......', '......'] },
  { slots: 4, loop: true, map: ['>.####', '#..###', '##..##', '###..#', '####..', '#####*'] },
  { slots: 4, loop: true, map: ['>..#..', '##.#..', '##.#..', '##*#..', '......', '......'] },
  { slots: 5, loop: true, map: ['#####v', '####..', '####.#', '###..#', '###.##', '##*.##'] },
  { slots: 6, loop: true, map: ['.....*', '.####.', '.#....', '.#.##.', '.#..#.', '^##...'] },
  { slots: 7, loop: true, map: ['######', '...###', '^#..##', '###.##', '*#..##', '...###'] },
];

export const find = (level: Level): { robot: Robot; goal: { x: number; y: number } } => {
  let robot: Robot = { x: 0, y: 0, turn: 0 };
  let goal = { x: 0, y: 0 };
  level.map.forEach((row, y) => [...row].forEach((cell, x) => {
    if (cell === '*') goal = { x, y };
    const turn = '^>v<'.indexOf(cell);
    if (turn >= 0) robot = { x, y, turn };
  }));
  return { robot, goal };
};

/** turn cheksiz o'sadi, shunda robot ekranda qisqa yo'ldan buriladi */
export const step = (r: Robot, command: Command): Robot => {
  if (command !== 'F') return { ...r, turn: r.turn + (command === 'R' ? 1 : -1) };
  const way = ((r.turn % 4) + 4) % 4;
  return { ...r, x: r.x + [0, 1, 0, -1][way], y: r.y + [-1, 0, 1, 0][way] };
};
export const isBlocked = (level: Level, r: Robot) => (level.map[r.y]?.[r.x] ?? '#') === '#';
export const MAX_STEPS = 80;
