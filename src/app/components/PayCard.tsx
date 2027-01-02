import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { formatPrice } from './courseMeta';
import { connected, supabase } from '../lib/supabase';

interface Card { number: string; holder: string; bank: string }

/** Pul o'tkaziladigan karta. Faqat joy band qilgan o'quvchiga keladi. undefined: yuklanmoqda, null: yo'q */
export function usePayCard(wanted: boolean) {
  const [card, setCard] = useState<Card | null | undefined>(undefined);
  useEffect(() => {
    if (!wanted || !connected) return;
    let stale = false;
    let timer = 0;
    // Internet uzilib qolsa, karta o'zi qayta so'raladi: o'quvchi to'lov joyini ko'rmay qolmasin
    const load = async () => {
      const { data, error } = await supabase.from('payment_card').select('number, holder, bank').maybeSingle();
      if (stale) return;
      setCard(data);
      if (error) timer = window.setTimeout(() => void load(), 4000);
    };
    void load();
    return () => { stale = true; window.clearTimeout(timer); };
  }, [wanted]);
  return card;
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');
  useEffect(() => {
    if (state === 'idle') return;
    const id = window.setTimeout(() => setState('idle'), 2000);
    return () => window.clearTimeout(id);
  }, [state]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setState('done');
    } catch { setState('failed'); }
  };
  return (
    <button type="button" onClick={() => void copy()} aria-label={label} className="flex h-12 shrink-0 items-center gap-2 rounded-full px-5 text-base font-bold" style={{ background: 'var(--room)', color: 'var(--ink)' }}>
      {state === 'done' ? <Check aria-hidden="true" className="h-5 w-5" strokeWidth={3} /> : <Copy aria-hidden="true" className="h-5 w-5" />}
      <span aria-live="polite">{state === 'done' ? 'Olindi' : state === 'failed' ? "Qo'lda yozing" : 'Nusxa olish'}</span>
    </button>
  );
}

export function PayCard({ card, amount, order }: { card: Card; amount: number; order: number }) {
  const row = 'flex flex-wrap items-end justify-between gap-x-4 gap-y-3';
  return (
    <section aria-label="To'lov kartasi" className="mt-6">
      <div className="rounded-3xl bg-[#101B4D] p-5 text-white sm:p-7">
        <div className={row}>
          <div>
            <p className="text-base text-[#C3CEE6]">Summa</p>
            <p className="text-2xl font-extrabold tracking-tight sm:text-3xl">{formatPrice(amount)}</p>
          </div>
          <CopyButton value={String(amount)} label="Summadan nusxa olish" />
        </div>
        <div className={`${row} mt-5 border-t-2 border-dashed border-white/20 pt-5`}>
          <div>
            <p className="text-base text-[#C3CEE6]">{card.bank ? `${card.bank} kartasi` : 'Karta raqami'}</p>
            <p className="whitespace-nowrap text-[clamp(1.25rem,5.6vw,1.75rem)] font-extrabold tabular-nums">{card.number.replace(/(\d{4})(?=\d)/g, '$1 ')}</p>
            <p className="text-lg font-semibold">{card.holder}</p>
          </div>
          <CopyButton value={card.number} label="Karta raqamidan nusxa olish" />
        </div>
      </div>
      <p className="mt-4 text-lg leading-relaxed text-[#56617F]">Click, Payme yoki bank ilovangizdan shu kartaga o'tkazing. Keyin qo'ng'iroq qilib, buyurtma raqamingizni ayting: <strong className="text-[#101B3F]">{order}</strong>.</p>
    </section>
  );
}
