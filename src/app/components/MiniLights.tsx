import { useState } from 'react';
import { Link } from 'react-router';

const SIZE = 3;
const near = (a: number, b: number) => Math.abs(Math.floor(a / SIZE) - Math.floor(b / SIZE)) + Math.abs((a % SIZE) - (b % SIZE)) <= 1;
const press = (board: boolean[], at: number) => board.map((on, i) => (near(i, at) ? !on : on));
/** Hamma yulduz yoniq holatdan uchta har xil bosish bilan buziladi, shuning uchun doim uch yurishda yechiladi */
const deal = () => {
  const cells = Array.from({ length: SIZE * SIZE }, (_, i) => i).sort(() => Math.random() - 0.5).slice(0, 3);
  return cells.reduce(press, Array<boolean>(SIZE * SIZE).fill(true));
};

/** Bosh sahifaning o'zida o'ynaladigan kichik boshqotirma */
export function MiniLights() {
  const [board, setBoard] = useState(deal);
  const [moves, setMoves] = useState(0);
  const won = board.every(Boolean);

  return (
    <div className="h-mini mx-auto w-full max-w-[400px]">
      <div role="group" aria-label="Yulduzlarni yoqish o'yini" className="grid grid-cols-3">
        {board.map((on, i) => (
          <button
            key={i} type="button" disabled={won} aria-pressed={on} aria-label={`${Math.floor(i / SIZE) + 1}-qator, ${(i % SIZE) + 1}-yulduz`}
            onClick={() => { setBoard((b) => press(b, i)); setMoves((m) => m + 1); }}
            className={`h-lamp aspect-square ${on ? 'is-on' : ''}`} style={{ transitionDelay: won ? `${i * 45}ms` : undefined }}
          ><span /></button>
        ))}
      </div>
      <p role="status" className="mt-4 min-h-14 text-balance text-center text-lg font-bold leading-snug">
        {won ? `Yechdingiz, ${moves} ta yurishda!` : "To'qqizta yulduzning hammasini yoqing. Bosganingiz qo'shnilarini ham o'zgartiradi."}
      </p>
      {won && (
        <div className="flex flex-wrap justify-center gap-2">
          <Link to="/games?oyin=lights" className="flex h-12 items-center rounded-full bg-[#101B4D] px-6 font-bold text-white">Qiyinrog'ini o'ynash</Link>
          <button type="button" onClick={() => { setBoard(deal()); setMoves(0); }} className="flex h-12 items-center rounded-full bg-white px-6 font-bold">Yana bir marta</button>
        </div>
      )}
    </div>
  );
}
