import { mockCourses } from '../data/mockData';

export interface Course {
  id: string;
  title: string;
  titleUz: string;
  description: string;
  descriptionUz: string;
  category: string;
  level: string;
  price: number;
  image: string;
  duration: string;
  students: number;
  rating: number;
  isFeatured?: boolean;
  playlistUrl?: string;
  telegramUrl?: string;
  whatWillLearn?: string[];
  outcome?: string;
  requirements?: string[];
  instructor?: string;
}

export const courses = mockCourses as unknown as Course[];

export const categories = [
  { id: 'IT', name: 'IT va dasturlash', short: 'IT', glyph: '</>', color: '#17A3A0', tint: '#C5EBE8' },
  { id: 'Excel', name: 'Excel', short: 'Excel', glyph: 'Σ', color: '#FFFFFF', tint: '#D3EBCB' },
  { id: 'English', name: 'Ingliz tili', short: 'Ingliz tili', glyph: 'Aa', color: '#F4B942', tint: '#FCE5B2' },
];

export const levels = [
  { id: 'beginner', name: "Boshlang'ich" },
  { id: 'intermediate', name: "O'rta" },
  { id: 'pro', name: 'Professional' },
];

export const getCategory = (id: string) => categories.find((c) => c.id === id);
export const getLevelName = (id: string) => levels.find((l) => l.id === id)?.name ?? id;

export const formatNumber = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
export const formatPrice = (n: number) => (n === 0 ? 'Bepul' : `${formatNumber(n)} so'm`);

/** Kurs qayerda o'tilishini bitta joyda aniqlaydi. Havola bo'lmasa null. */
export const getCourseLink = (course: Course) => {
  if (course.telegramUrl) return { url: course.telegramUrl, kind: 'telegram' as const, label: "Telegram kanalga o'tish", short: 'Telegram' };
  if (course.playlistUrl) return { url: course.playlistUrl, kind: 'youtube' as const, label: "YouTube'da ko'rish", short: "Ko'rish" };
  return null;
};
