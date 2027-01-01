import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { DIRECTIONS } from '../pages/Courses';
import { router } from '../routes';

/** O'quvchi saytda turganida admin arizasini tasdiqlasa, qaysi sahifada bo'lsa ham darrov biladi */
export function Notices() {
  const { user } = useAuth();
  const { isOpen } = useCatalog();
  const seen = useRef<{ id: string; status: Record<string, string> } | null>(null);

  useEffect(() => {
    if (!user) {
      seen.current = null;
      return;
    }
    const before = seen.current?.id === user.id ? seen.current.status : null;
    seen.current = { id: user.id, status: Object.fromEntries(user.enrollments.map((e) => [e.id, e.status])) };
    if (!before) return;
    for (const e of user.enrollments) {
      const name = DIRECTIONS.find((d) => d.id === e.course_id)?.name;
      // Faqat kutib turgan ariza: bepul kursga yozilish o'zi darrov ochiladi
      if (!name || e.status !== 'active' || !before[e.id] || before[e.id] === 'active') continue;
      if (isOpen(e.course_id)) {
        toast.success(`${name} kursi siz uchun ochildi`, { duration: 12_000, action: { label: 'Boshlash', onClick: () => void router.navigate(`/course/${e.course_id}`) } });
      } else toast.success(`${name}: arizangiz tasdiqlandi`, { duration: 8_000 });
    }
  }, [user, isOpen]);

  return null;
}
