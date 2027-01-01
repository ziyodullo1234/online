import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { User as Account } from '@supabase/supabase-js';
import { toast } from 'sonner';
import { useLive } from '../lib/live';
import { passwordProblem } from '../lib/password';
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
  /** O'yin rekordlari: o'yin nomi va eng yaxshi natija */
  records: Record<string, number>;
}

export type LoginResult = 'ok' | 'wrong' | 'unconfirmed' | 'robot' | 'failed';
export type PasswordResult = 'ok' | 'wrong' | 'robot' | 'failed';
export type RegisterResult = 'ok' | 'confirm' | 'taken' | 'robot' | 'failed';
export type ResetResult = 'ok' | 'robot' | 'failed';
type Booking = { course: string; name: string; phone: string; method: string };

interface AuthContextType {
  user: User | null;
  /** false: kim kirganini hali bilmaymiz. Shu paytda login sahifasiga otib yubormang. */
  ready: boolean;
  /** Emaildagi "parolni tiklash" havolasi orqali kirilgan */
  recovering: boolean;
  /** robot: "robot emasman" tekshiruvining javobi, useRobotCheck beradi */
  login: (email: string, password: string, robot?: string) => Promise<LoginResult>;
  register: (name: string, email: string, phone: string, password: string, robot?: string) => Promise<RegisterResult>;
  logout: () => Promise<void>;
  sendReset: (email: string, robot?: string) => Promise<ResetResult>;
  setPassword: (password: string) => Promise<boolean>;
  /** Avval hozirgi parol tekshiriladi: ochiq qolgan kompyuterda begona odam parolni almashtira olmasin */
  changePassword: (current: string, next: string, robot?: string) => Promise<PasswordResult>;
  /** Shu safar oson topiladigan parol bilan kirilgan */
  weakPassword: boolean;
  updateProfile: (name: string, phone: string) => Promise<boolean>;
  saveRecord: (game: string, score: number) => Promise<void>;
  /** null: yozib bo'lmadi */
  book: (booking: Booking) => Promise<Enrollment | null>;
  setLessonDone: (lessonId: string, done: boolean) => Promise<boolean>;
  claimCertificate: (courseId: string) => Promise<CertificateRow | null>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/** whole: false bo'lsa, internet uzilib, ma'lumotning bir qismi kelmagan */
async function loadUser(account: Account): Promise<{ next: User; whole: boolean }> {
  const mine = { user_id: account.id };
  const [profile, admin, enrollments, progress, certificates, records] = await Promise.all([
    supabase.from('profiles').select('name, phone').eq('id', account.id).maybeSingle(),
    supabase.rpc('is_admin'),
    // Admin hammanikini ko'ra oladi, shuning uchun faqat o'ziniki so'raladi
    supabase.from('enrollments').select('*').match(mine).order('created_at'),
    supabase.from('lesson_progress').select('lesson_id').match(mine),
    supabase.from('certificates').select('serial, course_id, name, teacher, issued_at').match(mine),
    supabase.from('game_records').select('game, score').match(mine),
  ]);
  const whole = ![profile, admin, enrollments, progress, certificates, records].some((r) => r.error);
  return { whole, next: {
    id: account.id,
    email: account.email ?? '',
    name: profile.data?.name || String(account.user_metadata.name ?? ''),
    phone: profile.data?.phone || String(account.user_metadata.phone ?? ''),
    isAdmin: admin.data === true,
    enrollments: enrollments.data ?? [],
    completed: (progress.data ?? []).map((p) => p.lesson_id),
    certificates: certificates.data ?? [],
    records: Object.fromEntries((records.data ?? []).map((r) => [r.game, r.score])),
  } };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(!connected);
  const [recovering, setRecovering] = useState(false);
  const [weakPassword, markWeak] = useState(() => { try { return sessionStorage.getItem('zaif-parol') === 'ha'; } catch { return false; } });
  // Parolning o'zi emas, faqat "zaif" degan belgi saqlanadi
  const setWeakPassword = useCallback((weak: boolean) => {
    markWeak(weak);
    try { if (weak) sessionStorage.setItem('zaif-parol', 'ha'); else sessionStorage.removeItem('zaif-parol'); } catch { /* shu sahifada ko'rinadi */ }
  }, []);
  // Sekin kelgan eski javob yangi foydalanuvchining ustiga yozilmasligi uchun
  const accountId = useRef<string | null>(null);

  // Foydalanuvchi shu yerda o'zgartirgan narsa, orqada kelayotgan eskiroq javob bilan bosilib ketmasligi uchun
  const edits = useRef(0);

  const load = useCallback(async (account: Account) => {
    accountId.current = account.id;
    const { next } = await loadUser(account);
    if (accountId.current === account.id) {
      setUser(next);
      setReady(true);
    }
  }, []);

  /** Orqa fonda yangilaydi. Javob to'liq kelmasa, ekrandagi ma'lumot joyida qoladi. */
  const refresh = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    const account = data.session?.user;
    if (!account || accountId.current !== account.id) return;
    const before = edits.current;
    const { next, whole } = await loadUser(account);
    if (!whole || before !== edits.current || accountId.current !== account.id) return;
    setUser((old) => (old && JSON.stringify(old) === JSON.stringify(next) ? old : next));
  }, []);
  useLive('enrollments', refresh, Boolean(user));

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
    return {
      user, ready, recovering, weakPassword, refresh,
      login: async (email, password, captchaToken) => {
        if (!connected) return 'failed';
        const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password, options: { captchaToken } });
        if (error) return error.code === 'invalid_credentials' ? 'wrong' : error.code === 'email_not_confirmed' ? 'unconfirmed' : error.code === 'captcha_failed' ? 'robot' : 'failed';
        setWeakPassword(passwordProblem(password, email) !== null);
        await load(data.user);
        return 'ok';
      },
      register: async (name, email, phone, password, captchaToken) => {
        if (!connected) return 'failed';
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { captchaToken, data: { name, phone }, emailRedirectTo: window.location.origin } });
        if (error) return error.code === 'user_already_exists' || error.code === 'email_exists' ? 'taken' : error.code === 'captcha_failed' ? 'robot' : 'failed';
        if (!data.user || !data.session) return 'confirm';
        await load(data.user);
        return 'ok';
      },
      logout: async () => {
        accountId.current = null;
        setUser(null);
        setWeakPassword(false);
        await supabase.auth.signOut({ scope: 'local' });
      },
      sendReset: async (email, captchaToken) => {
        if (!connected) return 'failed';
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/forgot-password`, captchaToken });
        return !error ? 'ok' : error.code === 'captcha_failed' ? 'robot' : 'failed';
      },
      setPassword: async (password) => {
        const { error } = await supabase.auth.updateUser({ password });
        // Eski parolning o'zi yozilsa ham maqsadga yetilgan
        if (error && error.code !== 'same_password') return false;
        setRecovering(false);
        setWeakPassword(false);
        // Parolni bilib olgan odam boshqa qurilmada kirgan bo'lsa, chiqarib yuboriladi
        await supabase.auth.signOut({ scope: 'others' });
        return true;
      },
      changePassword: async (current, next, captchaToken) => {
        if (!user) return 'failed';
        const check = await supabase.auth.signInWithPassword({ email: user.email, password: current, options: { captchaToken } });
        if (check.error) return check.error.code === 'invalid_credentials' ? 'wrong' : check.error.code === 'captcha_failed' ? 'robot' : 'failed';
        const { error } = await supabase.auth.updateUser({ password: next });
        if (error && error.code !== 'same_password') return 'failed';
        setWeakPassword(false);
        await supabase.auth.signOut({ scope: 'others' });
        return 'ok';
      },
      updateProfile: async (name, phone) => {
        if (!user) return false;
        const { error } = await supabase.from('profiles').update({ name, phone }).eq('id', user.id);
        if (error) return false;
        edits.current += 1;
        setUser((u) => u && { ...u, name, phone });
        return true;
      },
      saveRecord: async (game, score) => {
        edits.current += 1;
        setUser((u) => u && { ...u, records: { ...u.records, [game]: score } });
        const { error } = await supabase.rpc('save_record', { p_game: game, p_score: score });
        if (error) toast.error("Rekord saqlanmadi. Internetni tekshiring.");
      },
      book: async ({ course, name, phone, method }) => {
        const { data, error } = await supabase.rpc('book_course', { p_course: course, p_name: name, p_phone: phone, p_method: method });
        if (error || !data) return null;
        const row = data as Enrollment;
        edits.current += 1;
        setUser((u) => u && { ...u, enrollments: [...u.enrollments.filter((e) => e.id !== row.id), row] });
        return row;
      },
      setLessonDone: async (lessonId, done) => {
        if (!user) return false;
        const { error } = done
          ? await supabase.from('lesson_progress').insert({ lesson_id: lessonId })
          : await supabase.from('lesson_progress').delete().match({ lesson_id: lessonId, user_id: user.id });
        if (error && error.code !== '23505') return false; // 23505: allaqachon belgilangan
        edits.current += 1;
        setUser((u) => u && { ...u, completed: done ? [...new Set([...u.completed, lessonId])] : u.completed.filter((id) => id !== lessonId) });
        return true;
      },
      claimCertificate: async (courseId) => {
        const { data, error } = await supabase.rpc('claim_certificate', { p_course: courseId });
        if (error || !data) return null;
        const row = data as CertificateRow;
        edits.current += 1;
        setUser((u) => u && { ...u, certificates: [...u.certificates.filter((c) => c.course_id !== courseId), row] });
        return row;
      },
    };
  }, [user, ready, recovering, weakPassword, setWeakPassword, load, refresh]);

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
  // Brauzer tab va yangi qatorni tashlab yuboradi: "/\t/begona.uz" begona saytga aylanib qolardi
  return next && /^\/(?![/\\])[^\s\\\x00-\x1f]*$/.test(next) ? next : fallback;
};
