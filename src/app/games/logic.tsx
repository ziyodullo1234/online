import { PointerEvent as ReactPointerEvent, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, Blocks, Bot, Check, CornerUpLeft, CornerUpRight, Delete, Grid3x3, Lightbulb, ListOrdered, Play, Repeat, RotateCcw } from 'lucide-react';
import { Body, Current, EASE, Hud, Intro, keepFocus, PlayProps, play, random, Result, shuffle, sound, STAR, tiles, Trail, useCountdown, useKeys, useTimers } from './kit';
import { Command, find, isBlocked, LEVELS, MAX_STEPS, Robot, step } from './levels';

// Mantiqiy o'yinlar: robot, 2048, sudoku, chiroqlar, sonlar qatori.

export const logicStyles = `
.r-field { display: grid; grid-template-columns: repeat(6, 1fr); gap: 2%; position: relative; aspect-ratio: 1; }
.r-cell { border-radius: 18%; background: #fff; }
.r-cell.is-wall { background-color: #14235C; background-size: 100% 100%; }
.r-bot { position: absolute; left: 0; top: 0; width: 15%; height: 15%; transition: transform .32s ${EASE}; }
.r-bot.is-set { transition: none; }
.r-star { clip-path: ${STAR}; }
.r-slot { display: flex; align-items: center; justify-content: center; flex: 1 1 0; max-width: 56px; aspect-ratio: 1; border-radius: 28%; border: 2px solid color-mix(in srgb, var(--room) 40%, #fff); color: #101B3F; transition: background-color .15s ease, transform .3s ${EASE}; }
.r-slot.is-full { background: #fff; border-color: transparent; }
.r-slot.is-now { background: #F4B942; transform: scale(1.14); }

.m-board { position: relative; aspect-ratio: 1; touch-action: none; user-select: none; -webkit-user-select: none; border-radius: 1.5rem; background: #101B4D; padding: 2.2%; }
.m-board > div { position: relative; width: 100%; height: 100%; }
.m-spot, .m-tile { position: absolute; width: 23.2%; height: 23.2%; }
.m-spot { border-radius: 16%; background: #23337F; }
.m-tile { transition: left .16s ease-out, top .16s ease-out; }
.m-tile > span { display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; border-radius: 16%; font-weight: 800; letter-spacing: -.04em; font-variant-numeric: tabular-nums; }

.s-grid { display: grid; grid-template-columns: repeat(6, 1fr); aspect-ratio: 1; gap: 5px; }
.s-cell { display: flex; align-items: center; justify-content: center; border-radius: 22%; font-weight: 800; font-size: clamp(20px, 3.6svh, 34px); background: #fff; color: #2443A8; transition: background-color .15s ease; }
.s-cell.is-alt { background: color-mix(in srgb, var(--room) 26%, #fff); }
.s-cell.is-given { color: #101B3F; }
.s-cell.is-same { background: #CFE0FF; }
.s-cell.is-bad { background: #FBDAD7; color: #8C1D18; }
.s-cell.is-picked { background: #101B4D; color: #fff; }
.s-cell:nth-child(6n+4) { margin-left: 4px; }
.s-cell:nth-child(6n+3) { margin-right: 4px; }
.s-cell:nth-child(n+13):nth-child(-n+18), .s-cell:nth-child(n+25):nth-child(-n+30) { margin-top: 5px; }

.l-lamp { aspect-ratio: 1; clip-path: ${STAR}; background: #14235C; transition: background-color .3s ease, transform .6s ${EASE}; }
.l-lamp.is-on { background: #F4B942; transform: rotate(45deg); }
.l-lamp:active { transform: scale(.9); }
.l-lamp.is-on:active { transform: rotate(45deg) scale(.9); }
.l-lamp:focus-visible { background: #3158CC; }
.l-lamp.is-on:focus-visible { background: #FF9A6B; }

@media (prefers-reduced-motion: no-preference) {
  .m-tile.is-new > span { animation: m-new .22s ${EASE} .1s backwards; }
  .m-tile.is-joined > span { animation: m-join .28s ${EASE} .1s; }
  .l-won .l-lamp { animation: l-won .7s ${EASE}; }
  .s-done .s-cell { animation: g-right .5s ${EASE}; }
}
@media (prefers-reduced-motion: reduce) { .r-bot, .r-slot, .m-tile, .l-lamp { transition: none; } }
@keyframes m-new { from { transform: scale(0); } }
@keyframes m-join { 50% { transform: scale(1.16); } }
@keyframes l-won { 50% { transform: rotate(135deg) scale(1.15); } }
`;

// ---------- Robot ----------

const COMMANDS = {
  F: { name: 'Oldinga', icon: ArrowUp },
  L: { name: 'Chapga', icon: CornerUpLeft },
  R: { name: "O'ngga", icon: CornerUpRight },
};
const WALL = tiles('#2443A8', '#14235C');

export function RobotGame({ save }: PlayProps) {
  const { best } = useContext(Current);
  const open = Math.min(best, LEVELS.length - 1);
  const [index, setIndex] = useState(open);
  const level = LEVELS[index];
  const { robot: home, goal } = useMemo(() => find(level), [level]);
  const [program, setProgram] = useState<Command[]>([]);
  const [robot, setRobot] = useState<Robot>(home);
  const [phase, setPhase] = useState<'edit' | 'run' | 'crash' | 'lost' | 'won'>('edit');
  const [now, setNow] = useState(-1);
  const [record, setRecord] = useState(false);
  const [finished, setFinished] = useState(false);
  const { after, clear } = useTimers();
  const busy = phase === 'run' || phase === 'won';

  const go = (to: number) => {
    clear();
    setIndex(to);
    setProgram([]);
    setRobot(find(LEVELS[to]).robot);
    setPhase('edit');
    setNow(-1);
  };
  const reset = () => { clear(); setRobot(home); setNow(-1); setPhase('edit'); };
  const add = (command: Command) => {
    if (busy || program.length >= level.slots) return;
    if (phase !== 'edit') reset();
    sound.tap();
    setProgram([...program, command]);
  };
  const removeAt = (at: number) => {
    if (busy || at < 0) return;
    if (phase !== 'edit') reset();
    setProgram(program.filter((_, i) => i !== at));
  };
  const run = () => {
    if (busy || !program.length) return;
    clear();
    setRobot(home);
    setPhase('run');
    let current = home;
    const total = level.loop ? MAX_STEPS : program.length;
    const pace = level.loop ? 230 : 380;
    const tick = (i: number) => {
      if (i === total) { setNow(-1); setPhase('lost'); sound.wrong(); return; }
      setNow(i % program.length);
      const next = step(current, program[i % program.length]);
      if (isBlocked(level, next)) { setPhase('crash'); sound.wrong(); return; }
      current = next;
      setRobot(next);
      play([next.x === goal.x && next.y === goal.y ? 660 : 300 + (i % 8) * 30], 0.07);
      if (next.x === goal.x && next.y === goal.y) {
        setPhase('won');
        setNow(-1);
        sound.right();
        const isRecord = save(index + 1);
        after(1300, () => {
          if (index + 1 < LEVELS.length) go(index + 1);
          else { setRecord(isRecord); setFinished(true); }
        });
        return;
      }
      after(pace, () => tick(i + 1));
    };
    after(250, () => tick(0));
  };
  useKeys((key) => {
    if (finished) return false;
    const command = ({ ArrowUp: 'F', ArrowLeft: 'L', ArrowRight: 'R' } as Record<string, Command>)[key];
    if (command) add(command);
    else if (key === 'Backspace') removeAt(program.length - 1);
    else if (key === 'Enter') run();
    else return false;
    return true;
  });

  if (finished) return <Result value={LEVELS.length} unit="bosqich" record={record} onAgain={() => { setFinished(false); go(0); }}>Robot hamma yulduzlarga yetib bordi.</Result>;
  const message = {
    edit: level.loop ? "Dastur yulduzgacha o'zi takrorlanadi" : "Buyruqlarni tering va ishga tushiring",
    run: 'Robot yuryapti',
    crash: "Devorga urildi. Dasturni to'g'rilang",
    lost: level.loop ? 'Robot aylanib qoldi. Dasturni o\'zgartiring' : "Yulduzga yetmadi. Yana buyruq kerak",
    won: 'Yetib bordi!',
  }[phase];
  const place = (x: number, y: number) => ({ transform: `translate(${x * (100 * 102 / 90)}%, ${y * (100 * 102 / 90)}%)` });

  return (
    <>
      <Hud>
        <span className="flex flex-wrap gap-1 sm:gap-1.5" role="group" aria-label="Bosqichlar">
          {LEVELS.map((_, i) => (
            <button key={i} type="button" disabled={i > open && i > index} aria-label={`${i + 1}-bosqich`} aria-current={i === index} onClick={() => go(i)} className="flex h-7 w-7 items-center justify-center text-[13px] font-extrabold sm:h-9 sm:w-9 sm:text-base" style={{ clipPath: STAR, background: i === index ? '#F4B942' : i < best ? '#17A3A0' : '#CBD6EA', color: '#101B3F' }}>{i + 1}</button>
          ))}
        </span>
      </Hud>
      <Body>
        <p aria-live="polite" className={`flex min-h-8 items-center justify-center gap-2 text-lg font-bold sm:text-xl ${phase === 'crash' || phase === 'lost' ? 'text-[#B3261E]' : ''}`}>
          {level.loop && phase === 'edit' && <Repeat aria-hidden="true" className="h-5 w-5" />}{message}
        </p>
        <div className={`r-field mt-4 w-full max-w-[min(480px,39svh)] max-lg:max-w-[min(440px,46svh)] ${phase === 'crash' ? 'g-shake' : ''}`} role="img" aria-label={`6 ga 6 maydon. Robot ${robot.y + 1}-qator, ${robot.x + 1}-ustunda. Yulduz ${goal.y + 1}-qator, ${goal.x + 1}-ustunda.`}>
          {level.map.flatMap((row, y) => [...row].map((cell, x) => (
            <span key={`${x}-${y}`} className={`r-cell flex items-center justify-center ${cell === '#' ? 'is-wall' : ''}`} style={cell === '#' ? { backgroundImage: WALL } : undefined}>
              {cell === '*' && <span className={`r-star h-[74%] w-[74%] bg-[#F4B942] ${phase === 'won' ? 'g-pop' : ''}`} />}
            </span>
          )))}
          <span className={`r-bot ${phase === 'edit' ? 'is-set' : ''}`} style={place(robot.x, robot.y)}>
            <span className="relative flex h-full w-full items-center justify-center text-white" style={{ transform: `rotate(${robot.turn * 90}deg)`, transition: `transform .25s ${EASE}` }}>
              <span className="r-star absolute inset-0 bg-[var(--deep)]" />
              <ArrowUp className="relative h-[62%] w-[62%]" strokeWidth={3.4} />
            </span>
          </span>
        </div>
        <div className="mt-5 flex w-full max-w-[560px] justify-center gap-1.5 sm:gap-2" role="group" aria-label={`Dastur, ${level.slots} ta buyruq sig'adi`}>
          {Array.from({ length: level.slots }, (_, i) => {
            const command = program[i];
            if (!command) return <span key={i} aria-hidden="true" className="r-slot" />;
            const { name, icon: Icon } = COMMANDS[command];
            return <button key={i} type="button" onMouseDown={keepFocus} onClick={() => removeAt(i)} aria-label={`${i + 1}. ${name}, olib tashlash`} className={`r-slot g-letter is-full ${now === i ? 'is-now' : ''}`}><Icon className="h-1/2 w-1/2" strokeWidth={2.8} /></button>;
          })}
        </div>
        <div onMouseDown={keepFocus} className="mt-4 grid w-full max-w-[480px] grid-cols-4 gap-2 sm:gap-2.5">
          {(['L', 'F', 'R'] as const).map((command) => {
            const { name, icon: Icon } = COMMANDS[command];
            return <button key={command} type="button" aria-label={name} disabled={busy || program.length >= level.slots} onClick={() => add(command)} className="g-pad g-num flex items-center justify-center"><Icon className="h-7 w-7" strokeWidth={2.8} /></button>;
          })}
          <button type="button" aria-label="Oxirgi buyruqni o'chirish" disabled={busy || !program.length} onClick={() => removeAt(program.length - 1)} className="g-pad g-num flex items-center justify-center"><Delete className="h-7 w-7" /></button>
        </div>
        <button type="button" onMouseDown={keepFocus} disabled={busy || !program.length} onClick={run} className="g-button mt-3 flex w-full max-w-[480px] items-center justify-center gap-2"><Play aria-hidden="true" className="h-5 w-5 fill-current" /> Ishga tushirish</button>
      </Body>
    </>
  );
}

// ---------- 2048 ----------

interface Tile { id: number; value: number; x: number; y: number; state: '' | 'new' | 'joined' | 'gone' }
const COLORS: Record<number, [string, string]> = {
  2: ['#E9EFFA', '#101B3F'], 4: ['#C9D8FA', '#101B3F'], 8: ['#8FB0FF', '#101B3F'], 16: ['#5B83F0', '#0A1236'], 32: ['#43D6D1', '#0A1236'], 64: ['#17A3A0', '#0A1236'],
  128: ['#7EDB8F', '#0A1236'], 256: ['#FFE05C', '#101B3F'], 512: ['#F4B942', '#101B3F'], 1024: ['#FF9A6B', '#101B3F'], 2048: ['#FF6B5E', '#0A1236'],
};
let tileId = 0;
const withNew = (list: Tile[]) => {
  const taken = new Set(list.filter((t) => t.state !== 'gone').map((t) => t.y * 4 + t.x));
  const free = Array.from({ length: 16 }, (_, i) => i).filter((i) => !taken.has(i));
  if (!free.length) return list;
  const spot = free[random(free.length)];
  return [...list, { id: ++tileId, value: Math.random() < 0.9 ? 2 : 4, x: spot % 4, y: Math.floor(spot / 4), state: 'new' as const }];
};
const slide = (list: Tile[], dx: number, dy: number) => {
  let gained = 0;
  let moved = false;
  const next: Tile[] = [];
  for (let line = 0; line < 4; line++) {
    const row = list
      .filter((t) => t.state !== 'gone' && (dx ? t.y : t.x) === line)
      .sort((a, b) => (dx ? (a.x - b.x) * -dx : (a.y - b.y) * -dy));
    let at = 0;
    const lineTiles: Tile[] = [];
    for (const tile of row) {
      const last = lineTiles[lineTiles.length - 1];
      const joins = last !== undefined && last.value === tile.value && last.state !== 'joined';
      const slot = joins ? at - 1 : at;
      const along = dx + dy > 0 ? 3 - slot : slot;
      const to = dx ? { x: along, y: line } : { x: line, y: along };
      if (to.x !== tile.x || to.y !== tile.y) moved = true;
      if (joins) {
        last.value *= 2;
        last.state = 'joined';
        gained += last.value;
        next.push({ ...tile, ...to, state: 'gone' });
      } else {
        const stays: Tile = { ...tile, ...to, state: '' };
        lineTiles.push(stays);
        next.push(stays);
        at += 1;
      }
    }
  }
  return { next, gained, moved };
};
const WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const isStuck = (list: Tile[]) => WAYS.every(([x, y]) => !slide(list, x, y).moved);
const newMerge = () => withNew(withNew([]));

export function MergeGame({ save }: PlayProps) {
  const [board, setBoard] = useState(newMerge);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState<{ record: boolean } | null>(null);
  const from = useRef<{ x: number; y: number } | null>(null);
  const { after, clear } = useTimers();
  const stuck = useMemo(() => isStuck(board), [board]);
  const top = Math.max(...board.map((t) => t.value));

  const finish = (points: number) => setDone({ record: save(points) });
  const move = (dx: number, dy: number) => {
    if (done || stuck) return;
    const { next, gained, moved } = slide(board, dx, dy);
    if (!moved) return;
    const all = withNew(next);
    setBoard(all);
    setScore(score + gained);
    if (gained) play([260 + Math.min(11, Math.log2(gained)) * 55], 0.1);
    if (isStuck(all)) { sound.wrong(); after(1400, () => finish(score + gained)); }
  };
  // O'yindan chiqib ketilsa ham yig'ilgan ochko saqlanadi
  const leave = useRef(() => {});
  leave.current = () => { if (!done && score) save(score); };
  useEffect(() => () => leave.current(), []);

  useKeys((key) => {
    const way = ({ ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] } as Record<string, [number, number]>)[key];
    if (!way || done) return false;
    move(...way);
    return true;
  });
  const onUp = (e: ReactPointerEvent) => {
    if (!from.current) return;
    const dx = e.clientX - from.current.x;
    const dy = e.clientY - from.current.y;
    from.current = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) move(Math.sign(dx), 0);
    else move(0, Math.sign(dy));
  };
  const start = () => { clear(); setBoard(newMerge()); setScore(0); setDone(null); };

  if (done) return <Result value={score} unit="ochko" record={done.record} onAgain={start}>Eng katta toshingiz: {top}.</Result>;
  return (
    <>
      <Hud><span aria-live="polite"><span className="text-2xl font-extrabold tabular-nums text-[#101B3F]">{score}</span> ochko</span></Hud>
      <Body>
        <p className="min-h-7 text-lg font-bold">{stuck ? 'Yurish qolmadi' : <><span className="pointer-coarse:hidden">Strelkalar bilan suring</span><span className="hidden pointer-coarse:inline">Barmoq bilan suring</span></>}</p>
        <div
          className="m-board mt-4 w-full max-w-[min(540px,58svh)]"
          role="img" aria-label={`Eng katta tosh ${top}`}
          onPointerDown={(e) => { from.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerUp={onUp}
          onPointerCancel={() => { from.current = null; }}
        >
          <div>
            {Array.from({ length: 16 }, (_, i) => <span key={i} className="m-spot" style={{ left: `${(i % 4) * 25.6}%`, top: `${Math.floor(i / 4) * 25.6}%` }} />)}
            {[...board].sort((a, b) => a.id - b.id).map((t) => {
              const [background, color] = COLORS[t.value] ?? ['#FFFFFF', '#101B3F'];
              const digits = String(t.value).length;
              return (
                <span key={t.id} className={`m-tile ${t.state ? `is-${t.state}` : ''}`} style={{ left: `${t.x * 25.6}%`, top: `${t.y * 25.6}%`, zIndex: t.state === 'gone' ? 0 : 1 }}>
                  <span style={{ background, color, fontSize: `clamp(18px, min(${[0, 11, 10, 7.5, 6, 5][digits]}vw, ${[0, 7, 6.4, 5, 3.9, 3.2][digits]}svh), 64px)` }}>{t.value}</span>
                </span>
              );
            })}
          </div>
        </div>
        <button type="button" onClick={() => (score ? finish(score) : start())} className="g-link mt-4">{score ? "O'yinni tugatish" : 'Qayta boshlash'}</button>
      </Body>
    </>
  );
}

// ---------- Sudoku 6x6 ----------

const boxOf = (i: number) => Math.floor(i / 12) * 2 + Math.floor((i % 6) / 3);
const PEERS = Array.from({ length: 36 }, (_, i) => Array.from({ length: 36 }, (_, j) => j).filter((j) => j !== i && (Math.floor(i / 6) === Math.floor(j / 6) || i % 6 === j % 6 || boxOf(i) === boxOf(j))));
/** Yechimlar soni, 2 tadan keyin sanamaydi */
const countSolutions = (grid: number[]): number => {
  let pick = -1;
  let options: number[] = [];
  for (let i = 0; i < 36; i++) {
    if (grid[i]) continue;
    const can = [1, 2, 3, 4, 5, 6].filter((n) => PEERS[i].every((j) => grid[j] !== n));
    if (pick < 0 || can.length < options.length) { pick = i; options = can; }
    if (!can.length) return 0;
  }
  if (pick < 0) return 1;
  let found = 0;
  for (const n of options) {
    grid[pick] = n;
    found += countSolutions(grid);
    if (found > 1) break;
  }
  grid[pick] = 0;
  return found;
};
export const newSudoku = () => {
  const digits = shuffle([1, 2, 3, 4, 5, 6]);
  const rows = shuffle([0, 1, 2]).flatMap((band) => shuffle([band * 2, band * 2 + 1]));
  const columns = shuffle([0, 1]).flatMap((stack) => shuffle([0, 1, 2]).map((c) => stack * 3 + c));
  const solution = rows.flatMap((r) => columns.map((c) => digits[(3 * (r % 2) + Math.floor(r / 2) + c) % 6]));
  const puzzle = [...solution];
  let givens = 36;
  // Faqat bitta yechimi qolguncha raqamlar olib tashlanadi
  for (const i of shuffle([...puzzle.keys()])) {
    if (givens === 15) break;
    const kept = puzzle[i];
    puzzle[i] = 0;
    if (countSolutions([...puzzle]) === 1) givens -= 1;
    else puzzle[i] = kept;
  }
  return { puzzle, solution };
};
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export function SudokuGame({ save }: PlayProps) {
  const [phase, setPhase] = useState<'intro' | 'play' | 'won' | 'done'>('intro');
  const [{ puzzle, solution }, setGame] = useState(() => ({ puzzle: Array<number>(36).fill(0), solution: Array<number>(36).fill(0) }));
  const [grid, setGrid] = useState<number[]>([]);
  const [picked, setPicked] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [record, setRecord] = useState(false);
  const startedAt = useRef(0);
  const { after } = useTimers();

  useEffect(() => {
    if (phase !== 'play') return;
    const id = window.setInterval(() => setSeconds(Math.floor((performance.now() - startedAt.current) / 1000)), 250);
    return () => window.clearInterval(id);
  }, [phase]);

  const start = () => {
    const game = newSudoku();
    setGame(game);
    setGrid(game.puzzle);
    setPicked(game.puzzle.indexOf(0));
    setSeconds(0);
    startedAt.current = performance.now();
    setPhase('play');
  };
  const put = (n: number) => {
    if (phase !== 'play' || puzzle[picked]) return;
    const next = [...grid];
    next[picked] = next[picked] === n ? 0 : n;
    setGrid(next);
    sound.tap();
    if (next.every((v, i) => v === solution[i])) {
      const time = Math.max(1, Math.round((performance.now() - startedAt.current) / 1000));
      setSeconds(time);
      setPhase('won');
      sound.right();
      after(1200, () => { setRecord(save(time)); setPhase('done'); });
    }
  };
  useKeys((key) => {
    if (phase !== 'play') return false;
    if (/^[1-6]$/.test(key)) put(Number(key));
    else if (key === 'Backspace' || key === 'Delete' || key === '0') put(0);
    else if (key.startsWith('Arrow')) {
      const row = Math.floor(picked / 6);
      const column = picked % 6;
      const [x, y] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key] ?? [0, 0];
      setPicked(((row + y + 6) % 6) * 6 + ((column + x + 6) % 6));
    } else return false;
    return true;
  });

  if (phase === 'intro') return <Intro icon={Grid3x3} onStart={start}>Har qatorda, ustunda va 3 ga 2 bo'lakda 1 dan 6 gacha sonlar bir martadan turadi.</Intro>;
  if (phase === 'done') return <Result value={seconds} unit="soniya" record={record} onAgain={start}>Sudoku {clock(seconds)} da yechildi.</Result>;
  const left = grid.filter((v) => !v).length;
  return (
    <>
      <Hud><span className="flex w-full items-center gap-5"><span className="text-2xl font-extrabold tabular-nums text-[#101B3F]">{clock(seconds)}</span>{left > 0 ? `${left} ta katak qoldi` : phase === 'won' ? 'Yechildi!' : 'Xatosi bor, qizil kataklarni tekshiring'}</span></Hud>
      <Body>
        <div className={`s-grid w-full max-w-[min(520px,54svh)] ${phase === 'won' ? 's-done' : ''}`} role="group" aria-label="Sudoku maydoni">
          {grid.map((value, i) => {
            const given = puzzle[i] > 0;
            const bad = value > 0 && PEERS[i].some((j) => grid[j] === value);
            const same = value > 0 && i !== picked && value === grid[picked];
            return (
              <button
                key={i} type="button" onMouseDown={keepFocus} onClick={() => setPicked(i)} aria-pressed={i === picked}
                aria-label={`${Math.floor(i / 6) + 1}-qator, ${(i % 6) + 1}-ustun: ${value || "bo'sh"}${given ? ', berilgan' : ''}${bad ? ', takror' : ''}`}
                className={`s-cell ${(boxOf(i) + Math.floor(i / 12)) % 2 ? 'is-alt' : ''} ${given ? 'is-given' : ''} ${same ? 'is-same' : ''} ${bad ? 'is-bad' : ''} ${i === picked && phase === 'play' ? 'is-picked' : ''}`}
                style={phase === 'won' ? { animationDelay: `${(i % 6 + Math.floor(i / 6)) * 0.05}s` } : undefined}
              >{value || ''}</button>
            );
          })}
        </div>
        <div onMouseDown={keepFocus} className="mt-5 grid w-full max-w-[min(520px,100%)] grid-cols-7 gap-1.5 sm:gap-2">
          {[1, 2, 3, 4, 5, 6].map((n) => <button key={n} type="button" onClick={() => put(n)} className="g-pad g-num">{n}</button>)}
          <button type="button" aria-label="Katakni tozalash" onClick={() => put(0)} className="g-pad g-num flex items-center justify-center"><Delete className="h-6 w-6" /></button>
        </div>
      </Body>
    </>
  );
}

// ---------- Chiroqlar ----------

const press = (lamps: boolean[], size: number, at: number) => {
  const row = Math.floor(at / size);
  const column = at % size;
  return lamps.map((on, i) => (Math.abs(Math.floor(i / size) - row) + Math.abs((i % size) - column) <= 1 ? !on : on));
};
const newLamps = (level: number) => {
  const size = level < 3 ? 3 : level < 7 ? 4 : 5;
  const taps = Math.min(level + 1, size * size - 4);
  let lamps = Array<boolean>(size * size).fill(true);
  for (const at of shuffle([...lamps.keys()]).slice(0, taps)) lamps = press(lamps, size, at);
  // Ba'zi bosishlar bir-birini yo'q qiladi: bosqich hech qachon yechilgan holda boshlanmasin
  if (lamps.every(Boolean)) lamps = press(lamps, size, Math.floor(lamps.length / 2));
  return { size, lamps, start: lamps, left: taps * 2 + 2 };
};

export function LampGame({ save }: PlayProps) {
  const [level, setLevel] = useState(1);
  const [{ size, lamps, start, left }, setGame] = useState(() => newLamps(1));
  const [limit, setLimit] = useState(left);
  const [phase, setPhase] = useState<'play' | 'won' | 'lost' | 'done'>('play');
  const [record, setRecord] = useState(false);
  const { after, clear } = useTimers();

  const open = (n: number) => {
    clear();
    const game = newLamps(n);
    setLevel(n);
    setGame(game);
    setLimit(game.left);
    setPhase('play');
  };
  const tap = (at: number) => {
    if (phase !== 'play') return;
    const next = press(lamps, size, at);
    setGame({ size, lamps: next, start, left: left - 1 });
    if (next.every(Boolean)) {
      setPhase('won');
      sound.right();
      const isRecord = save(level);
      setRecord((was) => was || isRecord);
      after(1100, () => open(level + 1));
    } else if (left === 1) {
      setPhase('lost');
      sound.wrong();
      after(1500, () => setPhase('done'));
    } else play([next[at] ? 520 : 300], 0.09);
  };

  if (phase === 'done') return <Result value={level - 1} unit="bosqich" record={record} onAgain={() => { setRecord(false); open(1); }}>{level > 1 ? `${level}-bosqichda bosishlar tugadi.` : "Chiroqni bosganda yonidagilari ham almashishini hisobga oling."}</Result>;
  return (
    <>
      <Hud><span className="flex items-center gap-5"><span><span className="text-2xl font-extrabold tabular-nums text-[#101B3F]">{level}</span>-bosqich</span><span className={left <= 2 ? 'text-[#B3261E]' : ''}>{left} ta bosish qoldi</span></span></Hud>
      <Body>
        <p aria-live="polite" className="min-h-8 text-xl font-bold sm:text-2xl">{phase === 'won' ? 'Hammasi yondi!' : phase === 'lost' ? 'Bosishlar tugadi' : 'Hamma yulduzni yoqing'}</p>
        <div key={level} className={`g-burst mt-6 grid w-full max-w-[min(520px,56svh)] gap-[2.5%] ${phase === 'won' ? 'l-won' : ''}`} style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }} role="group" aria-label="Yulduzlar">
          {lamps.map((on, i) => <button key={i} type="button" aria-pressed={on} aria-label={`${Math.floor(i / size) + 1}-qator, ${(i % size) + 1}-ustun, ${on ? 'yoniq' : "o'chiq"}`} onClick={() => tap(i)} className={`l-lamp ${on ? 'is-on' : ''}`} style={phase === 'won' ? { animationDelay: `${(i % size + Math.floor(i / size)) * 0.05}s` } : undefined} />)}
        </div>
        <button type="button" disabled={phase !== 'play' || left === limit} onClick={() => setGame({ size, lamps: start, start, left: limit })} className="g-link mt-6 flex items-center gap-2 disabled:opacity-50"><RotateCcw aria-hidden="true" className="h-5 w-5" /> Bosqichni boshidan boshlash</button>
      </Body>
    </>
  );
}

// ---------- Sonlar qatori ----------

interface Series { items: number[]; answer: number; rule: string; options: number[] }
const between = (low: number, high: number) => low + random(high - low + 1);
const build = (length: number, at: (i: number) => number) => Array.from({ length }, (_, i) => at(i));
const KINDS: (() => [number[], string])[][] = [
  [
    () => { const a = between(2, 20); const d = between(3, 9); return [build(6, (i) => a + i * d), `Har safar ${d} ga ko'payadi`]; },
    () => { const a = between(60, 99); const d = between(3, 9); return [build(6, (i) => a - i * d), `Har safar ${d} ga kamayadi`]; },
    () => { const a = between(2, 5); return [build(6, (i) => a * 2 ** i), 'Har safar 2 baravar ortadi']; },
  ],
  [
    () => { const a = between(1, 9); const d = between(1, 3); return [build(6, (i) => a + d * ((i * (i + 1)) / 2)), d === 1 ? "Farq har safar 1 ga ortadi" : `Farq har safar ${d} ga ortadi`]; },
    () => { const s = between(1, 6); return [build(6, (i) => (s + i) ** 2), `Sonlar kvadrati: ${s}×${s}, ${s + 1}×${s + 1}, ${s + 2}×${s + 2}`]; },
    () => { const a = between(1, 3); return [build(6, (i) => a * 3 ** i), 'Har safar 3 baravar ortadi']; },
    () => { const a = between(3, 12); const p = between(5, 9); const m = between(1, 4); return [build(6, (i) => a + Math.ceil(i / 2) * p - Math.floor(i / 2) * m), `Navbat bilan ${p} qo'shiladi va ${m} ayriladi`]; },
  ],
  [
    () => { const list = [between(1, 5), between(2, 7)]; while (list.length < 6) list.push(list[list.length - 1] + list[list.length - 2]); return [list, "Har bir son oldingi ikkitasining yig'indisi"]; },
    () => { const list = [between(1, 4)]; while (list.length < 6) list.push(list[list.length - 1] * 2 + 1); return [list, "2 ga ko'paytirib, 1 qo'shiladi"]; },
    () => { const a = between(1, 9); const b = between(40, 60); const p = between(2, 5); const m = between(2, 6); return [build(6, (i) => (i % 2 ? b - ((i - 1) / 2) * m : a + (i / 2) * p)), `Ikkita qator aralash: biri ${p} ga ortadi, biri ${m} ga kamayadi`]; },
    () => { const s = between(1, 3); return [build(6, (i) => (s + i) ** 2 + 1), 'Son kvadratiga 1 qo\'shilgan']; },
  ],
];
const newSeries = (kind: () => [number[], string]): Series => {
  const [list, rule] = kind();
  const answer = list[5];
  const near = list[5] - list[4];
  const others = new Set<number>();
  for (const n of shuffle([answer + 1, answer - 1, answer + 2, answer - 2, answer + near, list[4] + Math.round(near / 2), answer + 10, answer - 10])) if (n > 0 && n !== answer && others.size < 3) others.add(n);
  return { items: list.slice(0, 5), answer, rule, options: shuffle([answer, ...others]) };
};
/** Oson savoldan qiyiniga: 3 ta, 4 ta, 3 ta */
const newRound = () => [[0, 3], [1, 4], [2, 3]].flatMap(([level, count]) => shuffle(KINDS[level]).slice(0, count).map(newSeries));

export function SeriesGame({ save }: PlayProps) {
  const [phase, setPhase] = useState<'intro' | 'play' | 'done'>('intro');
  const [questions, setQuestions] = useState<Series[]>([]);
  const [results, setResults] = useState<boolean[]>([]);
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [record, setRecord] = useState(false);
  const { after, clear } = useTimers();
  const answered = results.length > index;

  const start = () => { clear(); setQuestions(newRound()); setResults([]); setIndex(0); setChosen(null); setPhase('play'); };
  const answer = (value: number | null) => {
    if (answered || phase !== 'play') return;
    const correct = value === questions[index].answer;
    const all = [...results, correct];
    setChosen(value);
    setResults(all);
    if (correct) sound.right();
    else sound.wrong();
    after(correct ? 1500 : 2800, () => {
      setChosen(null);
      if (all.length < questions.length) setIndex(all.length);
      else { setRecord(save(all.filter(Boolean).length * 10)); setPhase('done'); }
    });
  };
  const left = useCountdown(30, phase === 'play' && !answered, () => answer(null), index);
  useKeys((key) => {
    if (phase !== 'play' || !/^[1-4]$/.test(key)) return false;
    answer(questions[index].options[Number(key) - 1]);
    return true;
  });

  if (phase === 'intro') return <Intro icon={ListOrdered} onStart={start}>Sonlar qaysi qoidaga bo'ysunishini toping va keyingisini tanlang. Har savolga 30 soniya.</Intro>;
  const right = results.filter(Boolean).length;
  if (phase === 'done') return <Result value={right * 10} unit="ball" record={record} onAgain={start}>10 ta qatordan {right} tasini topdingiz.</Result>;
  const { items, answer: truth, rule, options } = questions[index];
  return (
    <>
      <Hud time={{ left, total: 30, running: !answered, round: index }}><Trail total={questions.length} results={results} /></Hud>
      <Body>
        <div key={index} className="grid w-full max-w-[720px] grid-cols-3 gap-2 sm:grid-cols-6 sm:gap-1" role="img" aria-label={`${items.join(', ')}, keyingisi nechchi?`}>
          {[...items, null].map((n, i) => (
            <span key={i} className="g-spin-in relative flex aspect-square items-center justify-center" style={{ animationDelay: `${i * 0.09}s` }}>
              <span className="r-star absolute inset-0" style={{ background: n !== null ? '#101B4D' : !answered ? '#F4B942' : results[index] ? '#17A3A0' : '#FF9A8F' }} />
              <span className={`relative text-[clamp(1.4rem,3.4vw,2.4rem)] font-extrabold tabular-nums tracking-tight ${n !== null ? 'text-white' : 'text-[#101B3F]'}`}>{n ?? (answered ? truth : '?')}</span>
            </span>
          ))}
        </div>
        <p aria-live="assertive" className="mt-6 min-h-16 max-w-lg text-balance text-xl font-bold leading-snug sm:text-2xl">{answered ? rule : 'Keyingi son qaysi?'}</p>
        <div className="mt-3 grid w-full max-w-[560px] grid-cols-2 gap-3">
          {options.map((n) => (
            <button key={n} type="button" aria-disabled={answered} onClick={() => answer(n)} className="g-pad flex h-16 items-center justify-center gap-2 rounded-full text-2xl font-extrabold tabular-nums sm:h-20 sm:text-3xl" style={{ background: answered && n === truth ? '#17A3A0' : answered && n === chosen ? '#FBDAD7' : '#DCE5F7', color: answered && n === chosen && n !== truth ? '#8C1D18' : '#101B3F' }}>
              {answered && n === truth && <Check aria-hidden="true" className="h-6 w-6" strokeWidth={3} />}{n}
            </button>
          ))}
        </div>
      </Body>
    </>
  );
}

export const LOGIC_ICONS = { robot: Bot, merge: Blocks, sudoku: Grid3x3, lights: Lightbulb, series: ListOrdered };
