import { useCallback, useEffect, useRef, useState } from 'react';

// Cloudflare Turnstile'ning ochiq kaliti (Site Key). Ochiq turishi mumkin.
// DIQQAT: Secret Key bu yerga yozilmaydi, u faqat Supabase sozlamasida turadi.
// Bo'sh bo'lsa, tekshiruv ko'rinmaydi.
const TURNSTILE_KEY = '';

const siteKey: string = import.meta.env.VITE_TURNSTILE_KEY || TURNSTILE_KEY;
const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

interface Turnstile {
  render: (box: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
}

let loading: Promise<Turnstile> | null = null;
const loadTurnstile = () => {
  loading ??= new Promise<Turnstile>((resolve, reject) => {
    const fail = (script: HTMLScriptElement) => { loading = null; script.remove(); reject(new Error('turnstile')); };
    const script = document.createElement('script');
    script.src = SCRIPT;
    script.async = true;
    script.onload = () => {
      const api = (window as unknown as { turnstile?: Turnstile }).turnstile;
      if (api) resolve(api); else fail(script);
    };
    script.onerror = () => fail(script);
    document.head.append(script);
  });
  return loading;
};

export const ROBOT_ERROR = "Robot emasligingiz tasdiqlanmadi. Belgini qayta bosib, yana urinib ko'ring.";

/**
 * "Robot emasman" tekshiruvi. Javobni Supabase serveri tekshiradi, shuning uchun saytni chetlab ham o'tib bo'lmaydi.
 * box: formaga qo'yiladigan quti. take(): yuborishdan oldin chaqiriladi, false bo'lsa foydalanuvchi hali tasdiqlamagan.
 */
export function useRobotCheck() {
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'broken'>('loading');
  const [missing, setMissing] = useState(false);
  const token = useRef('');
  const broken = useRef(false);
  const widget = useRef<{ api: Turnstile; id: string } | null>(null);

  useEffect(() => {
    if (!box) return;
    let gone = false;
    token.current = '';
    broken.current = false;
    setState('loading');
    const fail = () => { token.current = ''; broken.current = true; setState('broken'); };
    loadTurnstile().then((api) => {
      if (gone) return;
      const clear = () => { token.current = ''; };
      const id = api.render(box, {
        sitekey: siteKey,
        theme: 'light',
        // Keng ko'rinishga kamida 300 px kerak
        size: box.clientWidth >= 300 ? 'flexible' : 'compact',
        callback: (value: string) => { token.current = value; broken.current = false; setState('ready'); setMissing(false); },
        'expired-callback': clear,
        'timeout-callback': clear,
        'error-callback': () => { fail(); return true; },
      });
      widget.current = { api, id };
      setState('ready');
    }).catch(() => { if (!gone) fail(); });
    return () => {
      gone = true;
      if (widget.current) widget.current.api.remove(widget.current.id);
      widget.current = null;
    };
  }, [box]);

  /** Bitta tasdiq bir marta ishlaydi: olingach, keyingisi uchun yangisi so'raladi */
  const take = useCallback((): string | undefined | false => {
    if (!siteKey) return undefined;
    const value = token.current;
    // Tekshiruvning o'zi ochilmasa, kirishni sayt to'smaydi: o'tkazish-o'tkazmaslikni server hal qiladi
    if (!value && broken.current) return undefined;
    if (!value) { setMissing(true); return false; }
    token.current = '';
    return value;
  }, []);
  const again = useCallback(() => {
    token.current = '';
    if (widget.current) widget.current.api.reset(widget.current.id);
  }, []);

  const view = siteKey ? (
    <div role="group" aria-label="Robot emasligingizni tasdiqlash">
      <div ref={setBox} className="min-h-[65px]" />
      {(missing || state === 'broken') && (
        <p role="alert" className="mt-2 font-medium text-[#B02A22]">
          {state === 'broken'
            ? "Robot tekshiruvi ochilmadi. Internetni tekshirib, sahifani yangilang."
            : 'Avval robot emasligingizni tasdiqlang.'}
        </p>
      )}
    </div>
  ) : null;

  return { view, take, again };
}
