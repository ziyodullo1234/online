// Hisobga kirmagan odamning o'yin rekordlari. Kirganlarniki serverda, game_records jadvalida.
const KEY = 'rekordlar-mehmon';
// Oldingi versiya rekordlarni hamma hisob uchun umumiy yozardi: yangi ochilgan hisobda birovning rekordi chiqib qolardi
const OLD_KEYS = ['bestWpm', 'bestMathScore', 'bestMemoryMoves', 'bestReactionTime', 'bestGuessAttempts', 'bestScrambleScore', 'bestQuizScore', 'bestClickCount', 'bestStroopScore', 'bestSequenceLevel'];

export const readGuestRecords = (): Record<string, number> => {
  try {
    OLD_KEYS.forEach((key) => localStorage.removeItem(key));
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return Object.fromEntries(Object.entries(value ?? {}).filter((entry): entry is [string, number] => typeof entry[1] === 'number' && entry[1] > 0));
  } catch {
    return {};
  }
};
export const saveGuestRecord = (game: string, score: number) => {
  const next = { ...readGuestRecords(), [game]: score };
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* saqlab bo'lmadi, shu sahifada ko'rinadi */ }
  return next;
};
