import { FormEvent, useState } from 'react';
import { Link } from 'react-router';
import { AuthLayout, Field, FormError, SubmitButton, isEmail } from '../components/AuthLayout';
import { useAuth } from '../context/AuthContext';

type Step = 'email' | 'reset' | 'done';

const MIN_PASSWORD = 6;

export function ForgotPassword() {
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [failures, setFailures] = useState(0);
  const { checkEmailExists, resetPassword } = useAuth();

  const tooShort = newPassword.length < MIN_PASSWORD;
  const mismatch = newPassword !== confirmPassword;

  const lit = { email: isEmail(email) ? 3 : 0, reset: 4 + (tooShort ? 0 : 2) + (tooShort || mismatch ? 0 : 2), done: 10 }[step];

  const fail = (message: string) => {
    setError(message);
    setFailures((n) => n + 1);
  };

  const handleCheckEmail = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      if (checkEmailExists(email)) setStep('reset');
      else fail("Bu email ro'yxatdan o'tmagan. Yozilishini tekshiring.");
    }, 400);
  };

  const handleReset = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (tooShort || mismatch) return;

    setError('');
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      if (resetPassword(email, newPassword)) {
        setStep('done');
      } else {
        fail("Parol yangilanmadi. Emailni qayta kiritib ko'ring.");
        setStep('email');
      }
    }, 400);
  };

  const copy = {
    email: { title: 'Parolni tiklash', subtitle: "Ro'yxatdan o'tgan emailingizni kiriting." },
    reset: { title: 'Yangi parol', subtitle: `${email} uchun yangi parol tanlang.` },
    done: { title: 'Parol yangilandi', subtitle: 'Endi yangi parolingiz bilan kirishingiz mumkin.' },
  }[step];

  return (
    <AuthLayout {...copy} panelTitle="Hammasi joyida turibdi" panelText="Faqat parol yangilanadi. Kurslaringiz va rekordlaringiz o'chmaydi." seed={email.split('@')[0]} typed={email.length + newPassword.length + confirmPassword.length} lit={lit}>
      {step === 'email' && (
        <form key="email" onSubmit={handleCheckEmail} className="space-y-6">
          {error && <FormError key={failures}>{error}</FormError>}
          <Field id="email" label="Email" type="email" autoComplete="email" placeholder="ism@email.com" value={email} onChange={setEmail} valid={isEmail(email)} required />
          <SubmitButton loading={isLoading} loadingText="Tekshirilmoqda...">Davom etish</SubmitButton>
        </form>
      )}

      {step === 'reset' && (
        <form key="reset" onSubmit={handleReset} className="space-y-6">
          <Field
            id="newPassword" label="Yangi parol" type="password" autoComplete="new-password" value={newPassword} onChange={setNewPassword} valid={!tooShort} minStars={MIN_PASSWORD} required autoFocus
            hint={`Kamida ${MIN_PASSWORD} ta belgi`}
            error={submitted && tooShort ? `Parol kamida ${MIN_PASSWORD} ta belgidan iborat bo'lsin` : undefined}
          />
          <Field
            id="confirmPassword" label="Yangi parolni takrorlang" type="password" autoComplete="new-password" value={confirmPassword} onChange={setConfirmPassword} valid={!tooShort && !mismatch} required
            hint={confirmPassword && !mismatch ? 'Parollar mos' : undefined}
            error={confirmPassword && mismatch && (submitted || confirmPassword.length >= newPassword.length) ? 'Parollar mos emas' : undefined}
          />
          <SubmitButton loading={isLoading} loadingText="Saqlanmoqda...">Parolni yangilash</SubmitButton>
        </form>
      )}

      {step === 'done' ? (
        <Link to="/login" className="flex h-16 items-center justify-center rounded-full bg-[#2443A8] text-lg font-bold text-white transition-colors hover:bg-[#14235C]">Kirish sahifasiga o'tish</Link>
      ) : (
        <p className="mt-8 text-center text-lg"><Link to="/login" className="font-semibold text-[#2443A8] underline underline-offset-4">Kirish sahifasiga qaytish</Link></p>
      )}
    </AuthLayout>
  );
}
