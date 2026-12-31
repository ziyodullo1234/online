import { FormEvent, useEffect, useState } from 'react';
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

export function Register() {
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
  const { register } = useAuth();
  const navigate = useNavigate();

  const tooShort = password.length < MIN_PASSWORD;
  const mismatch = password !== confirmPassword;

  const steps = [name.trim().length > 1, isEmail(email), isPhone(phone), !tooShort, !tooShort && !mismatch];

  // Eshik ochilib bo'lgach, bosh sahifaga o'tadi
  useEffect(() => {
    if (!done) return;
    const id = window.setTimeout(() => navigate('/'), welcomeDelay());
    return () => window.clearTimeout(id);
  }, [done, navigate]);

  // Faqat oxiriga qo'shilganda guruhlanadi, o'rtasini tuzatganda kursor sakramaydi
  const handlePhone = (value: string) => setPhone(value.length > phone.length && value.startsWith(phone) ? formatPhone(value) : value);

  const fail = (reason: 'taken' | 'failed') => {
    setError(reason);
    setFailures((n) => n + 1);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isLoading || done) return;
    setSubmitted(true);
    setError(null);
    const firstWrong = !isPhone(phone) ? 'phone' : tooShort ? 'password' : mismatch ? 'confirmPassword' : null;
    if (firstWrong) {
      document.getElementById(firstWrong)?.focus();
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      try {
        if (register(name, email, phone, password)) {
          void notifyTelegram(name, email, phone); // javobi kutilmaydi, internet sekin bo'lsa ham kirish to'xtamaydi
          setDone(true);
        } else {
          fail('taken');
        }
      } catch (err) {
        console.error('Register error:', err);
        fail('failed');
      }
    }, 500);
  };

  return (
    <AuthLayout
      title="Ro'yxatdan o'tish"
      subtitle="Bir daqiqada hisob oching."
      panelTitle="Har bir qator eshikni ochadi"
      panelText="Formani to'ldiring, ichkarida o'yinlar, profilingiz va tez orada ochiladigan kurslar bor."
      progress={steps.filter(Boolean).length / steps.length}
      initial={name}
      welcome={done ? `Xush kelibsiz, ${name.trim().split(/\s+/)[0]}` : undefined}
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <Field id="name" label="To'liq ism" autoComplete="name" value={name} onChange={setName} valid={steps[0]} required />
        <Field id="email" label="Email" type="email" autoComplete="email" placeholder="ism@email.com" value={email} onChange={setEmail} valid={steps[1]} required />
        <Field
          id="phone" label="Telefon raqam" type="tel" autoComplete="tel" value={phone} onChange={handlePhone} valid={steps[2]} required
          error={submitted && !steps[2] ? "Raqamni to'liq kiriting, masalan +998 90 123 45 67" : undefined}
        />
        <Field
          id="password" label="Parol" type="password" autoComplete="new-password" value={password} onChange={setPassword} valid={steps[3]} minStars={MIN_PASSWORD} required
          hint={`Kamida ${MIN_PASSWORD} ta belgi`}
          error={submitted && tooShort ? `Parol kamida ${MIN_PASSWORD} ta belgidan iborat bo'lsin` : undefined}
        />
        <Field
          id="confirmPassword" label="Parolni takrorlang" type="password" autoComplete="new-password" value={confirmPassword} onChange={setConfirmPassword} valid={steps[4]} required
          hint={confirmPassword && !mismatch ? 'Parollar mos' : undefined}
          error={mismatch && (submitted || confirmPassword.length >= password.length) && confirmPassword ? 'Parollar mos emas' : undefined}
        />
        {error && (
          <FormError key={failures}>
            {error === 'taken'
              ? <>Bu email allaqachon ro'yxatdan o'tgan. <Link to="/login" className="underline underline-offset-4">Hisobingizga kiring</Link></>
              : "Ro'yxatdan o'tib bo'lmadi. Qayta urinib ko'ring."}
          </FormError>
        )}
        <SubmitButton loading={isLoading} loadingText="Yuborilmoqda...">Ro'yxatdan o'tish</SubmitButton>
      </form>

      <p className="mt-5 text-center text-[15px] leading-relaxed text-[#56617F]">
        Ro'yxatdan o'tish orqali <Link to="/terms" target="_blank" className="underline underline-offset-2 hover:text-[#101B3F]">foydalanish shartlari</Link> va{' '}
        <Link to="/privacy" target="_blank" className="underline underline-offset-2 hover:text-[#101B3F]">maxfiylik siyosatiga</Link> rozilik bildirasiz.
      </p>
      <p className="mt-7 text-center text-lg text-[#56617F]">
        Hisobingiz bormi? <Link to="/login" className="font-semibold text-[#2443A8] underline underline-offset-4">Kiring</Link>
      </p>
    </AuthLayout>
  );
}
