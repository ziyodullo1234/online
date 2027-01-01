import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLive } from '../lib/live';
import { connected, CourseState, Lesson, supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';

/** locked: yozilmagan, unpaid: joyi band, to'lov va tasdiq kutilmoqda, approved: tasdiqlangan, lekin hali dars yo'q */
export type Access = 'locked' | 'unpaid' | 'rejected' | 'approved' | 'open';

interface Catalog {
  /** Birinchi yuklash tugagan */
  ready: boolean;
  failed: boolean;
  course: (id: string) => CourseState | undefined;
  lessons: (courseId: string) => Lesson[];
  /** Shu odam darslarga kira oladimi: kurs hammaga ochiq yoki admin uni tasdiqlagan */
  isOpen: (id: string) => boolean;
  /** Shu odam uchun kurs qaysi bosqichda */
  access: (id: string) => Access;
  /** Kursdagi videolar soni: admin yozgani, u kam bo'lsa yuklangan darslar */
  videos: (id: string) => number;
  /** Ochiq kurs darslarga, yopig'i ertaroq yozilishga olib boradi */
  link: (id: string) => string;
  reload: () => Promise<void>;
}

const CatalogContext = createContext<Catalog | undefined>(undefined);

// Oxirgi ko'rilgan holat: sahifa ochilishi bilan chiqadi, yangisi bir lahzada ustiga keladi
const CACHE = 'kurslar-1';
const cached = (): { courses: CourseState[]; lessons: Lesson[] } => {
  try {
    const value = JSON.parse(localStorage.getItem(CACHE) ?? '');
    if (Array.isArray(value.courses) && Array.isArray(value.lessons)) return value;
  } catch { /* birinchi kirish yoki saqlash yopiq */ }
  return { courses: [], lessons: [] };
};

/** Kurslar holati va dars nomlari. Logotip va ranglar Courses.tsx dagi DIRECTIONS da. */
export function CatalogProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [{ courses, lessons }, setData] = useState(cached);
  const [ready, setReady] = useState(!connected);
  const [failed, setFailed] = useState(false);

  const turn = useRef(0);
  const loaded = useRef(false);

  const reload = useCallback(async () => {
    if (!connected) return;
    const mine = ++turn.current;
    const [c, l] = await Promise.all([
      supabase.from('courses').select('id, price, teacher, is_open, is_complete, video_count'),
      supabase.from('lessons').select('id, course_id, title, position, is_free').order('position').order('created_at'),
    ]);
    if (mine !== turn.current) return; // keyinroq yuborilgan so'rovning javobi yangiroq
    if (c.data && l.data) {
      const next = { courses: c.data, lessons: l.data };
      loaded.current = true;
      setData((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
      try { localStorage.setItem(CACHE, JSON.stringify(next)); } catch { /* saqlanmasa ham ishlaydi */ }
    }
    // Ochiq turgan sahifa internet bir lahza uzilgani uchun xatoga aylanib qolmaydi
    setFailed(!loaded.current);
    setReady(true);
  }, []);

  useEffect(() => { void reload(); }, [reload]);
  useLive('courses lessons', reload);

  const value = useMemo<Catalog>(() => {
    const course = (id: string) => courses.find((c) => c.id === id);
    const isOpen = (id: string) => Boolean(course(id)?.is_open)
      || (lessons.some((l) => l.course_id === id) && Boolean(user?.enrollments.some((e) => e.course_id === id && e.status === 'active')));
    return {
      ready, failed, course, isOpen, reload,
      access: (id) => {
        const status = user?.enrollments.find((e) => e.course_id === id)?.status;
        if (status === 'active') return isOpen(id) ? 'open' : 'approved';
        if (status === 'pending') return 'unpaid';
        if (course(id)?.is_open && course(id)?.price === 0) return 'open';
        return status ?? 'locked';
      },
      videos: (id) => Math.max(course(id)?.video_count ?? 0, lessons.filter((l) => l.course_id === id).length),
      lessons: (id) => lessons.filter((l) => l.course_id === id),
      link: (id) => (isOpen(id) ? `/course/${id}` : `/payment/${id}`),
    };
  }, [courses, lessons, user, ready, failed, reload]);

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const context = useContext(CatalogContext);
  if (!context) throw new Error('useCatalog must be used within CatalogProvider');
  return context;
}
