import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { connected, CourseState, Lesson, supabase } from '../lib/supabase';

interface Catalog {
  /** Birinchi yuklash tugagan */
  ready: boolean;
  failed: boolean;
  course: (id: string) => CourseState | undefined;
  lessons: (courseId: string) => Lesson[];
  isOpen: (id: string) => boolean;
  /** Ochiq kurs darslarga, yopig'i ertaroq yozilishga olib boradi */
  link: (id: string) => string;
  reload: () => Promise<void>;
}

const CatalogContext = createContext<Catalog | undefined>(undefined);

/** Kurslar holati va dars nomlari. Logotip va ranglar Courses.tsx dagi DIRECTIONS da. */
export function CatalogProvider({ children }: { children: ReactNode }) {
  const [courses, setCourses] = useState<CourseState[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [ready, setReady] = useState(!connected);
  const [failed, setFailed] = useState(false);

  const reload = useCallback(async () => {
    if (!connected) return;
    const [c, l] = await Promise.all([
      supabase.from('courses').select('id, price, teacher, is_open, is_complete'),
      supabase.from('lessons').select('id, course_id, title, position, is_free').order('position').order('created_at'),
    ]);
    if (c.data && l.data) {
      setCourses(c.data);
      setLessons(l.data);
    }
    setFailed(Boolean(c.error || l.error));
    setReady(true);
  }, []);

  useEffect(() => { void reload(); }, [reload]);

  const value = useMemo<Catalog>(() => {
    const course = (id: string) => courses.find((c) => c.id === id);
    const isOpen = (id: string) => Boolean(course(id)?.is_open);
    return {
      ready, failed, course, isOpen, reload,
      lessons: (id) => lessons.filter((l) => l.course_id === id),
      link: (id) => (isOpen(id) ? `/course/${id}` : `/payment/${id}`),
    };
  }, [courses, lessons, ready, failed, reload]);

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const context = useContext(CatalogContext);
  if (!context) throw new Error('useCatalog must be used within CatalogProvider');
  return context;
}
