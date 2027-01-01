/**
 * Sahifa yangilansa, odam o'qib turgan joyiga qaytadi. Brauzerning o'zi buni har doim ham uddalay olmaydi:
 * sahifa kodi va ma'lumotlari keyinroq kelgani uchun boshida sahifa hali kalta bo'ladi.
 */
const KEY = 'turgan-joy';
const place = () => location.pathname + location.search;

export function keepScroll() {
  let y = 0;
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as { at: string; y: number } | null;
    const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    if (saved?.at === place() && entry?.type === 'reload' && !location.hash) y = saved.y;
  } catch { /* boshidan ochiladi */ }
  window.addEventListener('pagehide', () => {
    try { sessionStorage.setItem(KEY, JSON.stringify({ at: place(), y: Math.round(window.scrollY) })); } catch { /* saqlanmaydi */ }
  });
  if (!(y > 0)) return;

  const at = place();
  const until = performance.now() + 5000;
  const inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
  let over = false;
  const stop = () => {
    over = true;
    inputs.forEach((name) => window.removeEventListener(name, stop));
  };
  // Odam o'zi sura boshlasa, unga xalaqit bermaydi
  inputs.forEach((name) => window.addEventListener(name, stop, { passive: true }));
  const look = () => {
    if (over) return;
    if (place() !== at || performance.now() > until) return stop();
    if (document.documentElement.scrollHeight - window.innerHeight >= y - 2) {
      window.scrollTo({ top: y, behavior: 'instant' });
      return stop();
    }
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}
