import { lazy, Suspense } from 'react';
import { NotFound } from '../components/MessagePage';
import { Waiting } from '../components/Waiting';
import { useAuth } from '../context/AuthContext';

// Panel kodi faqat admin kirganda yuklanadi
const Admin = lazy(async () => ({ default: (await import('./Admin')).Admin }));

/** Admin bo'lmaganlar uchun bunday sahifa yo'q. Haqiqiy himoya bazada: server ularga ma'lumot bermaydi. */
export function AdminGate() {
  const { user, ready } = useAuth();
  if (!ready) return <Waiting />;
  if (!user?.isAdmin) return <NotFound />;
  return <Suspense fallback={<Waiting />}><Admin /></Suspense>;
}
