import { createClient } from '@supabase/supabase-js';
import { toast } from 'sonner';
import { sessionStore } from './sessionStore';

// Supabase > Project Settings > API Keys sahifasidan olinadi.
// Bu ikkalasi ochiq turishi mumkin: nima ko'rinishini bazadagi RLS qoidalari hal qiladi.
// DIQQAT: "secret" yoki "service_role" kalitni bu yerga ham, .env ga ham HECH QACHON yozmang.
const PROJECT_URL = 'https://itazedguodtkvwttombg.supabase.co';
const PUBLISHABLE_KEY = 'sb_publishable_3lSaiY1bJt9HcM6ktTxd3g_KmuS6CH1';

const url = import.meta.env.VITE_SUPABASE_URL || PROJECT_URL;
const key = import.meta.env.VITE_SUPABASE_KEY || PUBLISHABLE_KEY;

export { url as projectUrl, key as publishableKey };

/** false bo'lsa server hali ulanmagan: sahifalar ochiladi, lekin kirish va yozilish ishlamaydi */
export const connected = Boolean(url && key);

/** Server "juda ko'p so'rov" desa (429), sababini aytamiz: odam internetidan gumon qilib o'tirmasin */
const limitedFetch: typeof fetch = async (input, init) => {
  const response = await fetch(input, init);
  if (response.status === 429) {
    const long = Number(response.headers.get('retry-after')) > 600;
    toast.error(`Juda ko'p urinish bo'ldi. ${long ? 'Bir soatdan' : 'Bir necha daqiqadan'} keyin qayta urinib ko'ring.`, { id: 'limit', duration: 8000 });
  }
  return response;
};
export const supabase = createClient(url || 'http://localhost', key || 'ulanmagan', { auth: { storage: sessionStore }, global: { fetch: limitedFetch } });

export interface CourseState { id: string; price: number | null; teacher: string; is_open: boolean; is_complete: boolean; video_count: number }
export interface Lesson { id: string; course_id: string; title: string; position: number; is_free: boolean }
export interface Enrollment {
  id: string;
  order_no: number;
  user_id: string;
  course_id: string;
  name: string;
  phone: string;
  method: 'click' | 'payme' | 'free';
  price: number | null;
  status: 'pending' | 'active' | 'rejected';
  created_at: string;
}
export interface CertificateRow { serial: number; course_id: string; name: string; teacher: string; issued_at: string }

/** Bittasi doim bo'sh: dars yo YouTube'dan, yo kompyuterdan yuklangan */
export interface LessonVideo { lesson_id: string; youtube_id: string | null; file_path: string | null }

/** YouTube havolasidan video raqamini ajratadi. Topilmasa null. */
export const youtubeId = (value: string) => {
  const text = value.trim();
  if (/^[\w-]{11}$/.test(text)) return text;
  return text.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})(?![\w-])/)?.[1] ?? null;
};
