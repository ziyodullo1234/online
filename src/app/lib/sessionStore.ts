/**
 * Kirish kaliti ikki joyda turadi: localStorage va uning zaxirasi IndexedDB.
 * Brauzer yoki odam localStorage'ni tozalab yuborsa ham, hisob ochiq qoladi.
 * "Chiqish" bosilganda ikkalasidan ham o'chadi. Parol hech qayerda saqlanmaydi.
 */
const TABLE = 'kirish';
let opening: Promise<IDBDatabase> | undefined;
const database = () => (opening ??= new Promise((resolve, reject) => {
  const request = indexedDB.open('hisob', 1);
  request.onupgradeneeded = () => request.result.createObjectStore(TABLE);
  request.onsuccess = () => {
    // Sayt ma'lumotlari butunlay tozalansa, keyingi safar yangidan ochiladi
    request.result.onclose = () => { opening = undefined; };
    resolve(request.result);
  };
  request.onerror = () => reject(request.error);
}));

/** Zaxira ishlamasa (masalan, maxfiy oynada) sayt localStorage bilan davom etadi */
async function backup<T>(mode: IDBTransactionMode, act: (table: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  const work = database().then((db) => new Promise<T>((resolve, reject) => {
    const change = db.transaction(TABLE, mode);
    const request = act(change.objectStore(TABLE));
    change.oncomplete = () => resolve(request.result);
    change.onabort = () => reject(change.error);
  }));
  const late = new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 1500));
  return Promise.race([work, late]).catch(() => null);
}

const front = {
  get: (key: string) => { try { return localStorage.getItem(key); } catch { return null; } },
  set: (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* zaxirada turadi */ } },
  remove: (key: string) => { try { localStorage.removeItem(key); } catch { /* yozilmagan ham */ } },
};
const copied = new Set<string>();

export const sessionStore = {
  async getItem(key: string) {
    const value = front.get(key);
    if (value !== null) {
      // Oldingi versiyada kirganlarning zaxirasi hali yo'q
      if (!copied.has(key)) {
        copied.add(key);
        void backup('readwrite', (table) => table.put(value, key));
      }
      return value;
    }
    const spare = await backup<unknown>('readonly', (table) => table.get(key));
    if (typeof spare !== 'string') return null;
    front.set(key, spare);
    return spare;
  },
  async setItem(key: string, value: string) {
    copied.add(key);
    front.set(key, value);
    await backup('readwrite', (table) => table.put(value, key));
  },
  async removeItem(key: string) {
    front.remove(key);
    await backup('readwrite', (table) => table.delete(key));
  },
};
