import { useEffect, useRef, useState } from 'react';

const PREFIX = 'qoralama:';

/** useState kabi, lekin sahifa yangilansa ham qiymat joyida qoladi. Oyna yopilsa o'chadi. Parol uchun ishlatmang. */
export function useDraft<T extends string | number | null>(name: string, initial: T) {
  const key = PREFIX + name;
  const first = useRef(initial);
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = sessionStorage.getItem(key);
      return saved === null ? initial : JSON.parse(saved) as T;
    } catch { return initial; }
  });
  useEffect(() => {
    try {
      if (value === first.current) sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, JSON.stringify(value));
    } catch { /* saqlanmasa ham yozish davom etadi */ }
  }, [key, value]);
  return [value, setValue] as const;
}

/** Hisobga kirilganda yoki chiqilganda: keyingi odamga oldingisining yozganlari qolmasin */
export function clearDrafts() {
  try {
    for (const key of Object.keys(sessionStorage)) if (key.startsWith(PREFIX)) sessionStorage.removeItem(key);
  } catch { /* saqlash yopiq */ }
}
