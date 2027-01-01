import { ReactNode } from 'react';
import { Link } from 'react-router';
import { Header } from './Header';
import '../styles/premium.css';

interface Props { title: string; text: string; to: string; action: string; children?: ReactNode }

/** Ro'yxatda yo'q har qanday manzil */
export const NotFound = () => (
  <MessagePage title="Sahifa topilmadi" text="Bu manzilda sahifa yo'q yoki u hali tayyor emas." to="/" action="Bosh sahifaga qaytish" />
);

/** "Topilmadi" yoki "hali tayyor emas" kabi holatlar uchun sahifa. */
export function MessagePage({ title, text, to, action, children }: Props) {
  return (
    <div className="premium min-h-screen">
      <Header />
      <main className="mx-auto max-w-xl px-5 py-24">
        <h1 className="text-4xl font-extrabold tracking-tight">{title}</h1>
        <p className="mt-3 text-lg leading-relaxed text-[#56617F]">{text}</p>
        {children}
        <Link to={to} className="mt-8 inline-flex h-12 items-center rounded-lg bg-[#2443A8] px-6 font-semibold text-white transition-colors hover:bg-[#14235C]">{action}</Link>
      </main>
    </div>
  );
}
