/**
 * F12, o'ng tugma menyusi va "kodni ko'rish" tugmalarini o'chiradi.
 * DIQQAT: bu himoya emas, qiziquvchilarni to'xtatadi xolos. Brauzer menyusidan baribir ochsa bo'ladi.
 * Haqiqiy himoya serverda: kim nimani ko'rishi va yozishini bazadagi RLS qoidalari hal qiladi.
 */
const PANELS = ['KeyI', 'KeyJ', 'KeyC', 'KeyK', 'KeyE'];

export function noInspect() {
  window.addEventListener('keydown', (e) => {
    const main = e.ctrlKey || e.metaKey;
    const panel = main && (e.shiftKey || e.altKey) && PANELS.includes(e.code);
    const source = main && !e.shiftKey && (e.code === 'KeyU' || e.code === 'KeyS');
    if (e.key === 'F12' || panel || source) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
  window.addEventListener('contextmenu', (e) => {
    // Yozish maydonida menyu qoladi: telefon raqami va parolni qo'yish kerak bo'ladi
    if (!(e.target instanceof Element && e.target.closest('input, textarea'))) e.preventDefault();
  });
}
