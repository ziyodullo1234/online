import { FormEvent, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { AuthLayout, Field, FormError, SubmitButton, isEmail, welcomeDelay } from '../components/AuthLayout';
import { useAuth } from '../context/AuthContext';

const MIN_PASSWORD = 6;

// DIQQAT: VITE_ bilan boshlangan qiymatlar brauzerdagi kodga tushadi va ularni har kim ko'ra oladi.
// Saytni internetga chiqarishdan oldin bu so'rovni serverga ko'chiring.
const BOT_TOKEN = import.meta.env.VITE_TELEGRAM_BOT_TOKEN;
const CHAT_ID = import.meta.env.VITE_TELEGRAM_CHAT_ID;

// Parol bu xabarga hech qachon qo'shilmasin.
async function notifyTelegram(name: string, email: string, phone: string) {
  if (!BOT_TOKEN || !CHAT_ID) return;
  const time = new Date().toLocaleString('uz-UZ', { timeZone: 'Asia/Tashkent' });
  const text = `🔔 Yangi foydalanuvchi ro'yxatdan o'tdi\n\n👤 Ism: ${name}\n📧 Email: ${email}\n📱 Telefon: ${phone}\n🕐 Vaqt: ${time}`;

  try {
    const response = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: CHAT_ID, text }),
    });
    if (!response.ok) console.error('Telegram xabari yuborilmadi:', response.status);
  } catch {
    console.error("Telegram bilan bog'lanib bo'lmadi");
  }
}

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
  { title: 'Ismingiz nima?', subtitle: 'Yozavering, ismingizdan shaxsiy naqsh chiqadi.' },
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
  const [error, setError] = useState<'taken' | 'failed' | null>(null);
  const [failures, setFailures] = useState(0);
  const [done, setDone] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const moved = useRef(false);
  const { register, checkEmailExists } = useAuth();
  const navigate = useNavigate();

  const tooShort = password.length < MIN_PASSWORD;
  const mismatch = password !== confirmPassword;
  const ready = [name.trim().length > 1, isEmail(email), isPhone(phone), !tooShort, !tooShort && !mismatch];

  // Naqsh yonib bo'lgach, profilga o'tadi: naqsh o'sha yerda turadi
  useEffect(() => {
    if (!done) return;
    const id = window.setTimeout(() => navigate('/profile'), welcomeDelay());
    return () => window.clearTimeout(id);
  }, [done, navigate]);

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
  const fail = (reason: 'taken' | 'failed') => {
    setError(reason);
    setFailures((n) => n + 1);
  };

  const handleSubmit = (e: FormEvent) => {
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
    if (step === 1 && checkEmailExists(email)) {
      fail('taken');
      return;
    }
    if (step < 2) {
      go(step + 1);
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      try {
        if (register(name.trim(), email, phone, password)) {
          void notifyTelegram(name.trim(), email, phone); // javobi kutilmaydi, internet sekin bo'lsa ham kirish to'xtamaydi
          setDone(true);
        } else {
          go(1);
          fail('taken');
        }
      } catch (err) {
        console.error('Register error:', err);
        fail('failed');
      }
    }, 500);
  };

  const firstName = name.trim().split(/\s+/)[0];

  return (
    <AuthLayout
      title={step === 1 && firstName ? `${firstName}, qanday bog'lanamiz?` : STEPS[step].title}
      subtitle={STEPS[step].subtitle}
      panelTitle="Ismingizdan naqsh chiqadi"
      panelText="U profilingizda turadi. O'yinlarda rekord qo'yib, har bir qatlamini o'zingiz bo'yaysiz."
      seed={name}
      typed={name.length + email.length + phone.length + password.length + confirmPassword.length}
      lit={ready.filter(Boolean).length * 2}
      above={
        <div className="mb-5 flex min-h-12 items-center justify-between gap-4">
          <p className="font-semibold text-[#56617F]">Ro'yxatdan o'tish<span className="sr-only">, {step + 1}-qadam, jami 3 ta</span></p>
          <span aria-hidden="true" className="flex gap-2">
            {STEPS.map((_, i) => <span key={i} className="h-3 rounded-full transition-all duration-500" style={{ width: i === step ? 44 : 12, background: i <= step ? '#2443A8' : '#CBD6EA' }} />)}
          </span>
        </div>
      }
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
                hint={`Kamida ${MIN_PASSWORD} ta belgi`}
                error={submitted && tooShort ? `Parol kamida ${MIN_PASSWORD} ta belgidan iborat bo'lsin` : undefined}
              />
              <Field
                id="confirmPassword" label="Parolni takrorlang" type="password" autoComplete="new-password" value={confirmPassword} onChange={setConfirmPassword} valid={ready[4]} required
                hint={confirmPassword && !mismatch ? 'Parollar mos' : undefined}
                error={mismatch && (submitted || (confirmPassword && confirmPassword.length >= password.length)) ? 'Parollar mos emas' : undefined}
              />
            </>
          )}
        </div>
        {error && (
          <div className="mt-6">
            <FormError key={failures}>
              {error === 'taken'
                ? <>Bu email allaqachon ro'yxatdan o'tgan. <Link to="/login" className="underline underline-offset-4">Hisobingizga kiring</Link></>
                : "Ro'yxatdan o'tib bo'lmadi. Qayta urinib ko'ring."}
            </FormError>
          </div>
        )}
        <div className="mt-8 flex gap-3">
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
      <p className="mt-8 text-center text-lg text-[#56617F]">
        Hisobingiz bormi? <Link to="/login" className="font-semibold text-[#2443A8] underline underline-offset-4">Kiring</Link>
      </p>
    </AuthLayout>
  );
}
