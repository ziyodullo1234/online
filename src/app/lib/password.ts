export const MIN_PASSWORD = 8;
const COMMON = ['12345678', 'password', 'parol123', 'qwertyui', 'qwerty123', '11111111', '00000000', 'admin123', 'iloveyou', 'uzbekistan', 'toshkent'];

/** Parol nimasi bilan yaramasligini aytadi. null: yaraydi. */
export const passwordProblem = (password: string, email = ''): string | null => {
  const value = password.toLowerCase();
  const login = email.split('@')[0].toLowerCase();
  if (password.length < MIN_PASSWORD) return `Parol kamida ${MIN_PASSWORD} ta belgidan iborat bo'lsin`;
  if (/^\d+$/.test(password)) return "Faqat raqamdan iborat parol oson topiladi. Harf ham qo'shing";
  if (new Set(value).size < 4 || COMMON.some((word) => value.startsWith(word))) return "Bu parol juda ko'p ishlatiladi. Boshqasini o'ylab toping";
  if (login.length > 3 && value.includes(login)) return 'Parolda emailingiz nomi bo\'lmasin';
  return null;
};
