import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { AuthLayout, Field, FormError, SubmitButton, isEmail, welcomeDelay } from '../components/AuthLayout';
import { useAuth } from '../context/AuthContext';

const EMAIL_KEY = 'lms_email';
const DEMO = { name: "Demo o'quvchi", email: 'demo@example.com', phone: '', password: 'demo123' };

const savedEmail = () => {
  try {
    return localStorage.getItem(EMAIL_KEY) ?? '';
  } catch {
    return '';
  }
};

export function Login() {
  const [email, setEmail] = useState(savedEmail);
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(() => Boolean(savedEmail()));
  const [isLoading, setIsLoading] = useState(false);
  const [failures, setFailures] = useState(0);
  const [showError, setShowError] = useState(false);
  const [done, setDone] = useState(false);
  const { login, register, user } = useAuth();
  const navigate = useNavigate();

  // Naqsh yonib bo'lgach, bosh sahifaga o'tadi
  useEffect(() => {
    if (!done) return;
    const id = window.setTimeout(() => navigate('/'), welcomeDelay());
    return () => window.clearTimeout(id);
  }, [done, navigate]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isLoading || done) return;
    setIsLoading(true);
    setShowError(false);

    setTimeout(() => {
      setIsLoading(false);
      if (login(email, password)) {
        try {
          if (remember) localStorage.setItem(EMAIL_KEY, email);
          else localStorage.removeItem(EMAIL_KEY);
        } catch { /* saqlab bo'lmasa ham kirish davom etadi */ }
        setDone(true);
      } else {
        setFailures((n) => n + 1);
        setShowError(true);
      }
    }, 500);
  };

  const enterDemo = () => {
    if (isLoading || done) return;
    // Bu brauzerda demo hisob hali bo'lmasa, birinchi bosishda ochiladi
    if (login(DEMO.email, DEMO.password) || register(DEMO.name, DEMO.email, DEMO.phone, DEMO.password)) setDone(true);
  };

  const firstName = user?.name.trim().split(/\s+/)[0];

  return (
    <AuthLayout
      title="Kirish"
      subtitle="Email va parolingizni kiriting."
      panelTitle="Qaytganingizdan xursandmiz"
      panelText="Kurslaringiz, rekordlaringiz va naqshingiz sizni kutib turibdi."
      seed={done ? user?.name : email.split('@')[0]}
      typed={email.length + password.length}
      lit={(isEmail(email) ? 4 : 0) + Math.min(4, password.length)}
      welcome={done ? `Xush kelibsiz${firstName ? `, ${firstName}` : ''}` : undefined}
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {showError && <FormError key={failures}>Email yoki parol noto'g'ri. Tekshirib, qayta kiriting.</FormError>}
        <Field id="email" label="Email" type="email" autoComplete="email" placeholder="ism@email.com" value={email} onChange={setEmail} valid={isEmail(email)} required />
        <Field
          id="password" label="Parol" type="password" autoComplete="current-password" value={password} onChange={setPassword} required
          aside={<Link to="/forgot-password" className="font-medium text-[#2443A8] underline-offset-4 hover:underline">Parolni unutdingizmi?</Link>}
        />
        <label className="flex min-h-11 w-fit cursor-pointer items-center gap-3">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-6 w-6 accent-[#2443A8]" /> Emailimni eslab qolish
        </label>
        <SubmitButton loading={isLoading} loadingText="Kirilmoqda...">Kirish</SubmitButton>
      </form>

      <button type="button" onClick={enterDemo} className="mt-3 h-16 w-full rounded-full bg-[#E3EAF6] text-lg font-bold transition-colors duration-300 hover:bg-[#CBD6EA]">Demo hisob bilan ko'rish</button>

      <p className="mt-8 text-center text-lg text-[#56617F]">
        Hisobingiz yo'qmi?{' '}
        <Link to="/register" className="font-semibold text-[#2443A8] underline underline-offset-4">Ro'yxatdan o'ting</Link>
      </p>
    </AuthLayout>
  );
}
