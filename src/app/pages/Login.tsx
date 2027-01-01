import { FormEvent, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { AuthLayout, Field, FormError, SubmitButton, isEmail, welcomeDelay } from '../components/AuthLayout';
import { ROBOT_ERROR, useRobotCheck } from '../components/RobotCheck';
import { LoginResult, nextPath, useAuth } from '../context/AuthContext';

const EMAIL_KEY = 'lms_email';

const ERRORS: Record<Exclude<LoginResult, 'ok'>, string> = {
  wrong: "Email yoki parol noto'g'ri. Tekshirib, qayta kiriting.",
  unconfirmed: 'Emailingiz tasdiqlanmagan. Pochtangizga kelgan havolani bosing.',
  robot: ROBOT_ERROR,
  failed: "Serverga ulanib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring.",
};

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
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const { login, user } = useAuth();
  const { search } = useLocation();
  const navigate = useNavigate();
  const robot = useRobotCheck();

  // Naqsh yonib bo'lgach, o'quvchi bosh sahifaga, admin boshqaruvga o'tadi
  useEffect(() => {
    if (!done) return;
    const id = window.setTimeout(() => navigate(nextPath(search, user?.isAdmin ? '/admin' : '/')), welcomeDelay());
    return () => window.clearTimeout(id);
  }, [done, navigate, search, user?.isAdmin]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isLoading || done) return;
    setError('');
    const token = robot.take();
    if (token === false) return;
    setIsLoading(true);

    const result = await login(email, password, token);
    setIsLoading(false);
    if (result !== 'ok') {
      robot.again();
      setFailures((n) => n + 1);
      setError(ERRORS[result]);
      return;
    }
    try {
      if (remember) localStorage.setItem(EMAIL_KEY, email);
      else localStorage.removeItem(EMAIL_KEY);
    } catch { /* saqlab bo'lmasa ham kirish davom etadi */ }
    setDone(true);
  };

  const firstName = user?.name.trim().split(/\s+/)[0];

  return (
    <AuthLayout
      title="Kirish"
      subtitle="Kurslaringiz va rekordlaringiz sizni kutib turibdi."
      seed={done ? user?.name : email.split('@')[0]}
      typed={email.length + password.length}
      lit={(isEmail(email) ? 4 : 0) + Math.min(4, password.length)}
      welcome={done ? `Xush kelibsiz${firstName ? `, ${firstName}` : ''}` : undefined}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && <FormError key={failures}>{error}</FormError>}
        <Field id="email" label="Email" type="email" autoComplete="email" placeholder="ism@email.com" value={email} onChange={setEmail} valid={isEmail(email)} required />
        <Field
          id="password" label="Parol" type="password" autoComplete="current-password" value={password} onChange={setPassword} required
          aside={<Link to="/forgot-password" className="font-medium text-[#2443A8] underline-offset-4 hover:underline">Parolni unutdingizmi?</Link>}
        />
        <label className="flex min-h-11 w-fit cursor-pointer items-center gap-3">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-6 w-6 accent-[#2443A8]" /> Emailimni eslab qolish
        </label>
        {robot.view}
        <SubmitButton loading={isLoading} loadingText="Kirilmoqda...">Kirish</SubmitButton>
      </form>

      <p className="mt-6 text-center text-lg text-[#56617F]">
        Hisobingiz yo'qmi?{' '}
        <Link to={`/register${search}`} className="font-semibold text-[#2443A8] underline underline-offset-4">Ro'yxatdan o'ting</Link>
      </p>
    </AuthLayout>
  );
}
