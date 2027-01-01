import { ReactNode } from 'react';
import { Link } from 'react-router';
import { Header } from './Header';
import { Glaze, STAR, TileWall } from './TileWall';
import '../styles/premium.css';

interface Props { title: string; text: string; to: string; action: string; children?: ReactNode }

const GLAZES: Glaze[] = [
  { rest: '#1A2A6B', gem: '#101B4D', lit: '#2443A8', ink: '#F4B942' },
  { rest: '#14235C', gem: '#1F3382', lit: '#F4F7FB', ink: '#2443A8' },
  { rest: '#1F3382', gem: '#14235C', lit: '#17A3A0', ink: '#101B4D' },
];

const styles = `
.m-star { clip-path: ${STAR}; }
@media (prefers-reduced-motion: no-preference) {
  .m-fallen { animation: m-fall 1.3s cubic-bezier(.34, 1.3, .5, 1) .35s backwards; }
}
@keyframes m-fall { from { transform: translate(-96px, -14px) rotate(0deg); } }
`;

/** Ro'yxatda yo'q har qanday manzil */
export const NotFound = () => (
  <MessagePage title="Sahifa topilmadi" text="Havola noto'g'ri yozilgan yoki sahifa ko'chirilgan bo'lishi mumkin." to="/" action="Bosh sahifaga qaytish" />
);

/** "Topilmadi" kabi holatlar: devordan bitta koshin tushib qolgan. */
export function MessagePage({ title, text, to, action, children }: Props) {
  return (
    <div className="premium relative min-h-screen bg-[#101B4D]">
      <style>{styles}</style>
      <TileWall glazes={GLAZES} lit={2} />
      <Header />
      <main className="pointer-events-none relative z-10 flex min-h-[calc(100svh-4rem)] items-center justify-center px-5 py-12">
        <div className="pointer-events-auto w-full max-w-[600px] rounded-[2rem] bg-white px-6 py-10 text-center text-[#101B3F] sm:px-12 sm:py-14">
          <div aria-hidden="true" className="mx-auto mb-8 flex w-fit items-center">
            <span className="m-star flex h-24 w-24 items-center justify-center bg-[#D5DFF0]"><span className="m-star h-20 w-20 bg-white" /></span>
            <span className="m-fallen m-star mt-8 flex h-20 w-20 rotate-[28deg] items-center justify-center bg-[#F4B942]"><span className="m-star h-8 w-8 bg-[#101B4D]" /></span>
          </div>
          <h1 className="text-[clamp(2.2rem,6vw,3.5rem)] font-extrabold leading-[1.05] tracking-[-0.035em]">{title}</h1>
          <p className="mx-auto mt-4 max-w-[28rem] text-lg leading-relaxed text-[#56617F]">{text}</p>
          {children}
          <Link to={to} className="mt-8 inline-flex h-16 items-center rounded-full bg-[#2443A8] px-9 text-lg font-bold text-white transition-colors duration-300 hover:bg-[#14235C]">{action}</Link>
        </div>
      </main>
    </div>
  );
}
