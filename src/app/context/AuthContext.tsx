import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { User as Account } from '@supabase/supabase-js';
import { CertificateRow, connected, Enrollment, supabase } from '../lib/supabase';

export interface User {
  id: string;
  name: string;
  phone: string;
  email: string;
  isAdmin: boolean;
  enrollments: Enrollment[];
  /** Tugatilgan darslar */
  completed: string[];
  certificates: CertificateRow[];
}

export type LoginResult = 'ok' | 'wrong' | 'unconfirmed' | 'failed';
export type RegisterResult = 'ok' | 'confirm' | 'taken' | 'failed';
type Booking = { course: string; name: string; phone: string; method: string };

interface AuthContextType {
  user: User | null;
  /** false: kim kirganini hali bilmaymiz. Shu paytda login sahifasiga otib yubormang. */
  ready: boolean;
  /** Emaildagi "parolni tiklash" havolasi orqali kirilgan */
  recovering: boolean;
  login: (email: string, password: string) => Promise<LoginResult>;
  register: (name: string, email: string, phone: string, password: string) => Promise<RegisterResult>;
  logout: () => Promise<void>;
  sendReset: (email: string) => Promise<boolean>;
  setPassword: (password: string) => Promise<boolean>;
  /** null: yozib bo'lmadi */
  book: (booking: Booking) => Promise<Enrollment | null>;
  setLessonDone: (lessonId: string, done: boolean) => Promise<boolean>;
  claimCertificate: (courseId: string) => Promise<CertificateRow | null>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

async function loadUser(account: Account): Promise<User> {
  const mine = { user_id: account.id };
  const [profile, admin, enrollments, progress, certificates] = await Promise.all([
    supabase.from('profiles').select('name, phone').eq('id', account.id).maybeSingle(),
    supabase.rpc('is_admin'),
    // Admin hammanikini ko'ra oladi, shuning uchun faqat o'ziniki so'raladi
    supabase.from('enrollments').select('*').match(mine).order('created_at'),
    supabase.from('lesson_progress').select('lesson_id').match(mine),
    supabase.from('certificates').select('serial, course_id, name, teacher, issued_at').match(mine),
  ]);
  return {
    id: account.id,
    email: account.email ?? '',
    name: profile.data?.name || String(account.user_metadata.name ?? ''),
    phone: profile.data?.phone || String(account.user_metadata.phone ?? ''),
    isAdmin: admin.data === true,
    enrollments: enrollments.data ?? [],
    completed: (progress.data ?? []).map((p) => p.lesson_id),
    certificates: certificates.data ?? [],
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(!connected);
  const [recovering, setRecovering] = useState(false);
  // Sekin kelgan eski javob yangi foydalanuvchining ustiga yozilmasligi uchun
  const accountId = useRef<string | null>(null);

  const load = useCallback(async (account: Account) => {
    accountId.current = account.id;
    const next = await loadUser(account);
    if (accountId.current === account.id) {
      setUser(next);
      setReady(true);
    }
  }, []);

  useEffect(() => {
    // Oldingi versiya hisob va parollarni brauzerda ochiq saqlardi. Endi ular kerak emas.
    try {
      for (const key of ['lms_users', 'lms_user', 'lms_bookings']) localStorage.removeItem(key);
    } catch { /* saqlash yopiq bo'lsa ham sayt ishlaydi */ }
    if (!connected) return;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
      if (!session) {
        accountId.current = null;
        setUser(null);
        setReady(true);
      } else if (accountId.current !== session.user.id) {
        // Supabase bu funksiya ichida boshqa so'rovni kutishga ruxsat bermaydi, shuning uchun keyinga suriladi
        window.setTimeout(() => void load(session.user), 0);
      }
    });
    return () => data.subscription.unsubscribe();
  }, [load]);

  const value = useMemo<AuthContextType>(() => {
    const refresh = async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session) await load(data.session.user);
    };
    return {
      user, ready, recovering, refresh,
      login: async (email, password) => {
        if (!connected) return 'failed';
        const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) return error.code === 'invalid_credentials' ? 'wrong' : error.code === 'email_not_confirmed' ? 'unconfirmed' : 'failed';
        await load(data.user);
        return 'ok';
      },
      register: async (name, email, phone, password) => {
        if (!connected) return 'failed';
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { name, phone }, emailRedirectTo: window.location.origin } });
        if (error) return error.code === 'user_already_exists' || error.code === 'email_exists' ? 'taken' : 'failed';
        if (!data.user || !data.session) return 'confirm';
        await load(data.user);
        return 'ok';
      },
      logout: async () => {
        accountId.current = null;
        setUser(null);
        await supabase.auth.signOut({ scope: 'local' });
      },
      sendReset: async (email) => {
        if (!connected) return false;
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/forgot-password` });
        return !error;
      },
      setPassword: async (password) => {
        const { error } = await supabase.auth.updateUser({ password });
        // Eski parolning o'zi yozilsa ham maqsadga yetilgan
        if (error && error.code !== 'same_password') return false;
        setRecovering(false);
        return true;
      },
      book: async ({ course, name, phone, method }) => {
        const { data, error } = await supabase.rpc('book_course', { p_course: course, p_name: name, p_phone: phone, p_method: method });
        if (error || !data) return null;
        const row = data as Enrollment;
        setUser((u) => u && { ...u, enrollments: [...u.enrollments.filter((e) => e.id !== row.id), row] });
        return row;
      },
      setLessonDone: async (lessonId, done) => {
        if (!user) return false;
        const { error } = done
          ? await supabase.from('lesson_progress').insert({ lesson_id: lessonId })
          : await supabase.from('lesson_progress').delete().match({ lesson_id: lessonId, user_id: user.id });
        if (error && error.code !== '23505') return false; // 23505: allaqachon belgilangan
        setUser((u) => u && { ...u, completed: done ? [...new Set([...u.completed, lessonId])] : u.completed.filter((id) => id !== lessonId) });
        return true;
      },
      claimCertificate: async (courseId) => {
        const { data, error } = await supabase.rpc('claim_certificate', { p_course: courseId });
        if (error || !data) return null;
        const row = data as CertificateRow;
        setUser((u) => u && { ...u, certificates: [...u.certificates.filter((c) => c.course_id !== courseId), row] });
        return row;
      },
    };
  }, [user, ready, recovering, load]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}

/** Kirgandan keyin qaytiladigan sahifa: /login?next=/payment/react. Faqat shu saytning ichki manzili. */
export const nextPath = (search: string, fallback: string) => {
  const next = new URLSearchParams(search).get('next');
  return next && /^\/(?![/\\])/.test(next) ? next : fallback;
};
