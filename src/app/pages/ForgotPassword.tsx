import { FormEvent, useState } from 'react';
import { Link } from 'react-router';
import { AuthLayout, Field, FormError, SubmitButton, isEmail } from '../components/AuthLayout';
import { ROBOT_ERROR, useRobotCheck } from '../components/RobotCheck';
import { MIN_PASSWORD, passwordProblem } from '../lib/password';
import { useAuth } from '../context/AuthContext';

type Step = 'email' | 'sent' | 'reset' | 'done';

export function ForgotPassword() {
  const { user, recovering, sendReset, setPassword } = useAuth();
  const [chosen, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [failures, setFailures] = useState(0);
  const robot = useRobotCheck();
  // Emaildagi havola shu sahifaga qaytaradi, shunda yangi parol so'raladi
  const step = recovering ? 'reset' : chosen;

  const problem = passwordProblem(newPassword, user?.email);
  const tooShort = problem !== null;
  const mismatch = newPassword !== confirmPassword;

  const lit = { email: isEmail(email) ? 3 : 0, sent: 5, reset: 4 + (tooShort ? 0 : 2) + (tooShort || mismatch ? 0 : 2), done: 10 }[step];

  const fail = (message: string) => {
    setError(message);
    setFailures((n) => n + 1);
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setError('');
    const token = robot.take();
    if (token === false) return;
    setIsLoading(true);
    const result = await sendReset(email, token);
    setIsLoading(false);
    if (result === 'ok') return setStep('sent');
    robot.again();
    fail(result === 'robot' ? ROBOT_ERROR : "Xat yuborilmadi. Birozdan keyin qayta urinib ko'ring.");
  };

  const handleReset = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (tooShort || mismatch || isLoading) return;
    setError('');
    setIsLoading(true);
    const ok = await setPassword(newPassword);
    setIsLoading(false);
    if (ok) setStep('done');
    else fail("Parol yangilanmadi. Havola eskirgan bo'lishi mumkin, yangisini so'rang.");
  };

  const copy = {
    email: { title: 'Parolni tiklash', subtitle: "Ro'yxatdan o'tgan emailingizni yozing. Kurslaringiz va rekordlaringiz o'chmaydi." },
    sent: { title: 'Pochtangizni oching', subtitle: `${email} ro'yxatdan o'tgan bo'lsa, unga parolni tiklash havolasi boradi. Kelmasa, spam papkasini tekshiring.` },
    reset: { title: 'Yangi parol', subtitle: 'Hisobingiz uchun yangi parol tanlang.' },
    done: { title: 'Parol yangilandi', subtitle: 'Hisobingizga kirdingiz. Keyingi safar yangi parolni yozing.' },
  }[step];

  return (
    <AuthLayout {...copy} seed={email.split('@')[0]} typed={email.length + newPassword.length + confirmPassword.length} lit={lit}>
      {step === 'email' && (
        <form key="email" onSubmit={handleSend} className="space-y-6">
          {error && <FormError key={failures}>{error}</FormError>}
          <Field id="email" label="Email" type="email" autoComplete="email" placeholder="ism@email.com" value={email} onChange={setEmail} valid={isEmail(email)} required />
          {robot.view}
          <SubmitButton loading={isLoading} loadingText="Yuborilmoqda...">Havola yuborish</SubmitButton>
        </form>
      )}

      {step === 'reset' && (
        <form key="reset" onSubmit={handleReset} className="space-y-6">
          {error && <FormError key={failures}>{error}</FormError>}
          <Field
            id="newPassword" label="Yangi parol" type="password" autoComplete="new-password" value={newPassword} onChange={setNewPassword} valid={!tooShort} minStars={MIN_PASSWORD} required autoFocus
            hint={`Kamida ${MIN_PASSWORD} ta belgi, harf ham bo'lsin`}
            error={submitted && tooShort ? problem ?? '' : undefined}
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
        <Link to="/profile" className="flex h-16 items-center justify-center rounded-full bg-[#2443A8] text-lg font-bold text-white transition-colors hover:bg-[#14235C]">Profilga o'tish</Link>
      ) : (
        <p className="mt-8 text-center text-lg"><Link to="/login" className="font-semibold text-[#2443A8] underline underline-offset-4">Kirish sahifasiga qaytish</Link></p>
      )}
    </AuthLayout>
  );
}
