import { FormEvent, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { AuthLayout, Field, FormError, StepStars, SubmitButton, isEmail, welcomeDelay } from '../components/AuthLayout';
import { ROBOT_ERROR, useRobotCheck } from '../components/RobotCheck';
import { MIN_PASSWORD, passwordProblem } from '../lib/password';
import { nextPath, useAuth } from '../context/AuthContext';

// "+998 " tayyor turadi, qolgan raqamlar yozilishi bilan guruhlanadi: +998 90 123 45 67
const formatPhone = (value: string) => {
  if (!value.startsWith('+998')) return value; // boshqa davlat raqami
  const d = value.replace(/\D/g, '').slice(3, 12);
  return ['+998', d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7)].filter(Boolean).join(' ');
};
const isPhone = (value: string) => {
  const digits = value.replace(/\D/g, '');
  return digits.startsWith('998') ? digits.length === 12 : digits.length >= 9;
};

const STEPS = [
  { title: 'Ismingiz nima?', subtitle: "Yozavering, tepadagi naqsh ismingizga qarab o'zgaradi." },
  { title: "Qanday bog'lanamiz?", subtitle: 'Hisobingizga shu email bilan kirasiz.' },
  { title: "Parol o'ylab toping", subtitle: 'Oxirgi qadam, keyin ichkaridasiz.' },
];

export function Register() {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<'taken' | 'robot' | 'failed' | null>(null);
  const [mustConfirm, setMustConfirm] = useState(false);
  const [failures, setFailures] = useState(0);
  const [done, setDone] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const moved = useRef(false);
  const { register } = useAuth();
  const { search } = useLocation();
  const navigate = useNavigate();
  const robot = useRobotCheck();

  const problem = passwordProblem(password, email);
  const tooShort = problem !== null;
  const mismatch = password !== confirmPassword;
  const ready = [name.trim().length > 1, isEmail(email), isPhone(phone), !tooShort, !tooShort && !mismatch];

  // Naqsh yonib bo'lgach, profilga o'tadi: naqsh o'sha yerda turadi
  useEffect(() => {
    if (!done) return;
    const id = window.setTimeout(() => navigate(nextPath(search, '/profile')), welcomeDelay());
    return () => window.clearTimeout(id);
  }, [done, navigate, search]);

  // Qadam almashganda birinchi maydon tayyor turadi
  useEffect(() => {
    if (moved.current) formRef.current?.querySelector<HTMLInputElement>('input:not([hidden])')?.focus();
  }, [step]);

  // Faqat oxiriga qo'shilganda guruhlanadi, o'rtasini tuzatganda kursor sakramaydi
  const handlePhone = (value: string) => setPhone(value.length > phone.length && value.startsWith(phone) ? formatPhone(value) : value);

  const go = (next: number) => {
    moved.current = true;
    setSubmitted(false);
    setStep(next);
  };
  const fail = (reason: 'taken' | 'robot' | 'failed') => {
    setError(reason);
    setFailures((n) => n + 1);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isLoading || done) return;
    setSubmitted(true);
    setError(null);
    const wrong = [
      !ready[0] && 'name',
      !ready[1] ? 'email' : !ready[2] && 'phone',
      tooShort ? 'password' : mismatch && 'confirmPassword',
    ][step];
    if (wrong) {
      document.getElementById(wrong)?.focus();
      return;
    }
    if (step < 2) {
      go(step + 1);
      return;
    }

    const token = robot.take();
    if (token === false) return;
    setIsLoading(true);
    const result = await register(name.trim(), email, phone, password, token);
    setIsLoading(false);
    if (result === 'ok') setDone(true);
    else if (result === 'confirm') setMustConfirm(true);
    else {
      robot.again();
      if (result === 'taken') go(1);
      fail(result);
    }
  };

  const firstName = name.trim().split(/\s+/)[0];

  if (mustConfirm) {
    return (
      <AuthLayout title="Emailingizni tasdiqlang" subtitle={`${email} manziliga havola yubordik. Uni bosing, keyin hisobingizga kiring. Xat kelmasa, spam papkasini ham tekshiring.`} seed={name} lit={10}>
        <Link to={`/login${search}`} className="flex h-16 items-center justify-center rounded-full bg-[#2443A8] text-lg font-bold text-white transition-colors hover:bg-[#14235C]">Kirish sahifasiga o'tish</Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title={step === 1 && firstName ? `${firstName}, qanday bog'lanamiz?` : STEPS[step].title}
      subtitle={STEPS[step].subtitle}
      seed={name}
      typed={name.length + email.length + phone.length + password.length + confirmPassword.length}
      lit={ready.filter(Boolean).length * 2}
      above={<StepStars step={step} names={['ism', 'aloqa', 'parol']} />}
      welcome={done ? `Xush kelibsiz, ${firstName}` : undefined}
    >
      <form ref={formRef} onSubmit={handleSubmit} noValidate>
        <div key={step} className={`space-y-6 ${moved.current ? 'a-step' : ''}`}>
          {step === 0 && (
            <Field id="name" label="To'liq ism" big autoComplete="name" value={name} onChange={setName} valid={ready[0]} required
              error={submitted && !ready[0] ? 'Ismingizni yozing' : undefined}
            />
          )}
          {step === 1 && (
            <>
              <Field id="email" label="Email" type="email" autoComplete="email" placeholder="ism@email.com" value={email} onChange={(v) => { setEmail(v); setError(null); }} valid={ready[1]} required
                error={submitted && !ready[1] ? "Emailni to'liq kiriting, masalan ism@email.com" : undefined}
              />
              <Field id="phone" label="Telefon raqam" type="tel" autoComplete="tel" value={phone} onChange={handlePhone} valid={ready[2]} required
                error={submitted && !ready[2] ? "Raqamni to'liq kiriting, masalan +998 90 123 45 67" : undefined}
              />
            </>
          )}
          {step === 2 && (
            <>
              {/* Brauzer parolni qaysi email uchun saqlashni shundan biladi */}
              <input hidden readOnly autoComplete="username" value={email} />
              <Field
                id="password" label="Parol" type="password" autoComplete="new-password" value={password} onChange={setPassword} valid={ready[3]} minStars={MIN_PASSWORD} required
                hint={`Kamida ${MIN_PASSWORD} ta belgi, harf ham bo'lsin`}
                error={submitted && tooShort ? problem ?? '' : undefined}
              />
              <Field
                id="confirmPassword" label="Parolni takrorlang" type="password" autoComplete="new-password" value={confirmPassword} onChange={setConfirmPassword} valid={ready[4]} required
                hint={confirmPassword && !mismatch ? 'Parollar mos' : undefined}
                error={mismatch && (submitted || (confirmPassword && confirmPassword.length >= password.length)) ? 'Parollar mos emas' : undefined}
              />
              {robot.view}
            </>
          )}
        </div>
        {error && (
          <div className="mt-6">
            <FormError key={failures}>
              {error === 'taken'
                ? <>Bu email allaqachon ro'yxatdan o'tgan. <Link to={`/login${search}`} className="underline underline-offset-4">Hisobingizga kiring</Link></>
                : error === 'robot' ? ROBOT_ERROR
                : "Ro'yxatdan o'tib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring."}
            </FormError>
          </div>
        )}
        <div className="mt-7 flex gap-3">
          {step > 0 && <button type="button" onClick={() => { setError(null); go(step - 1); }} className="h-16 shrink-0 rounded-full bg-[#E3EAF6] px-6 text-lg font-bold transition-colors duration-300 hover:bg-[#CBD6EA] sm:px-8">Orqaga</button>}
          <SubmitButton loading={isLoading} loadingText="Yuborilmoqda...">{step < 2 ? 'Davom etish' : 'Hisob ochish'}</SubmitButton>
        </div>
      </form>

      {step === 2 && (
        <p className="mt-5 text-center text-[15px] leading-relaxed text-[#56617F]">
          Hisob ochish orqali <Link to="/terms" target="_blank" className="underline underline-offset-2 hover:text-[#101B3F]">foydalanish shartlari</Link> va{' '}
          <Link to="/privacy" target="_blank" className="underline underline-offset-2 hover:text-[#101B3F]">maxfiylik siyosatiga</Link> rozilik bildirasiz.
        </p>
      )}
      <p className="mt-6 text-center text-lg text-[#56617F]">
        Hisobingiz bormi? <Link to={`/login${search}`} className="font-semibold text-[#2443A8] underline underline-offset-4">Kiring</Link>
      </p>
    </AuthLayout>
  );
}
