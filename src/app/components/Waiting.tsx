import { Header } from './Header';
import '../styles/premium.css';

/** Serverdan javob kelguncha turadigan sahifa */
export function Waiting() {
  return (
    <div className="premium min-h-screen">
      <style>{`.wait-star { clip-path: polygon(50% 0, 64.6% 14.6%, 85.4% 14.6%, 85.4% 35.4%, 100% 50%, 85.4% 64.6%, 85.4% 85.4%, 64.6% 85.4%, 50% 100%, 35.4% 85.4%, 14.6% 85.4%, 14.6% 64.6%, 0 50%, 14.6% 35.4%, 14.6% 14.6%, 35.4% 14.6%); animation: wait-in .4s .25s backwards, wait-spin 1.6s linear infinite; } @keyframes wait-in { from { opacity: 0; } } @keyframes wait-spin { to { transform: rotate(360deg); } }`}</style>
      <Header />
      <main role="status" className="flex min-h-[70vh] items-center justify-center">
        <span aria-hidden="true" className="wait-star h-14 w-14 bg-[#2443A8]" />
        <span className="sr-only">Yuklanmoqda</span>
      </main>
    </div>
  );
}
