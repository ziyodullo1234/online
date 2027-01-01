import { useEffect, useRef } from 'react';
import { connected, supabase } from './supabase';

let channels = 0;

/**
 * Jadval o'zgarsa, reload o'zi chaqiriladi: sahifani yangilash shart emas.
 * Jonli aloqa uzilsa ham ortda qolmaydi: oynaga qaytilganda va vaqti-vaqti bilan ham so'raladi.
 */
export function useLive(tables: string, reload: () => unknown, enabled = true) {
  const latest = useRef(reload);
  latest.current = reload;

  useEffect(() => {
    if (!connected || !enabled) return;
    let joined = false;
    let timer = 0;
    let last = Date.now();
    const run = () => {
      last = Date.now();
      void latest.current();
    };
    // Bitta amal bir nechta qatorni o'zgartirishi mumkin, ular bitta so'rovga yig'iladi
    const soon = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(run, 120);
    };
    channels += 1;
    let channel = supabase.channel(`jonli-${channels}`);
    for (const table of tables.split(' ')) channel = channel.on('postgres_changes', { event: '*', schema: 'public', table }, soon);
    channel.subscribe((status) => {
      joined = status === 'SUBSCRIBED';
      if (joined) soon();
    });

    const poll = window.setInterval(() => {
      if (!document.hidden && Date.now() - last > (joined ? 60_000 : 8_000)) run();
    }, 2_000);
    const back = () => { if (!document.hidden && Date.now() - last > 2_000) run(); };
    document.addEventListener('visibilitychange', back);
    window.addEventListener('online', back);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(poll);
      document.removeEventListener('visibilitychange', back);
      window.removeEventListener('online', back);
      void supabase.removeChannel(channel);
    };
  }, [tables, enabled]);
}
