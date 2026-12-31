import { Game, GAMES } from '../pages/Games';

// Shaxsiy naqsh: shakli ismdan chiqadi. Profil, kirish va ro'yxatdan o'tish sahifalari ishlatadi.

export interface Layer { game: Game; path: string; marks: string; base: number; turn: number; tone: string }
export const CENTER = 200;

/** Bir xil matn har doim bir xil sonlar ketma-ketligini beradi */
const seeded = (text: string) => {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822519) + 0x6d2b79f5;
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  };
};
const at = (radius: number, angle: number) => `${(CENTER + radius * Math.cos(angle)).toFixed(2)} ${(CENTER + radius * Math.sin(angle)).toFixed(2)}`;
export const starShape = (points: number, radius: number, ratio: number) => {
  const corners = Array.from({ length: points * 2 }, (_, i) => {
    const r = i % 2 ? radius * ratio : radius;
    return [r * Math.cos((i * Math.PI) / points), r * Math.sin((i * Math.PI) / points)];
  });
  // 8 uchli yulduz ham 32 nuqtadan chiziladi: shunda bir shakl boshqasiga silliq aylana oladi
  const all = points === 16 ? corners : corners.flatMap((c, i) => {
    const n = corners[(i + 1) % corners.length];
    return [c, [(c[0] + n[0]) / 2, (c[1] + n[1]) / 2]];
  });
  return `M${all.map(([x, y]) => `${(CENTER + x).toFixed(2)} ${(CENTER + y).toFixed(2)}`).join('L')}Z`;
};

/** 10 ta o'yin = 10 ta qatlam, tashqaridan ichkariga */
export const makeLayers = (name: string): Layer[] => {
  const next = seeded(name.toLowerCase());
  const games = [...GAMES];
  for (let i = games.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [games[i], games[j]] = [games[j], games[i]];
  }
  return games.map((game, i) => {
    const radius = 198 * 0.876 ** i;
    const points = next() < 0.5 ? 8 : 16;
    const ratio = points === 8 ? 0.77 + next() * 0.09 : 0.83 + next() * 0.08;
    // Har bir uchidagi mayda bezak: romb, uchburchak yoki bezaksiz
    const kind = Math.floor(next() * 3);
    const size = radius * 0.04;
    const marks = kind === 2 ? '' : Array.from({ length: points }, (_, n) => {
      const a = (n * 2 * Math.PI) / points;
      const side = size / (radius * 0.9);
      return kind === 0
        ? `M${at(radius * 0.9 + size, a)}L${at(radius * 0.9, a + side)}L${at(radius * 0.9 - size, a)}L${at(radius * 0.9, a - side)}Z`
        : `M${at(radius * 0.9 + size, a)}L${at(radius * 0.9 - size, a + side * 1.2)}L${at(radius * 0.9 - size, a - side * 1.2)}Z`;
    }).join('');
    return { game, path: starShape(points, radius, ratio), marks, base: Math.floor(next() * 4) * 11.25, turn: (i % 2 ? -1 : 1) * (0.6 + next()), tone: i % 2 ? '#1A2A6B' : '#23388F' };
  });
};
// Ketma-ketlik o'yinining to'q rangi ko'k devorda yo'qolib ketmasligi uchun naqshda ochroq
export const paint = (game: Game) => (game.id === 'sequence' ? '#8FB0FF' : game.room);
export const paintInk = (game: Game) => (game.id === 'sequence' ? '#101B4D' : game.ink);
