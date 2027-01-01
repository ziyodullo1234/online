import { ComponentType } from 'react';
import { createBrowserRouter } from 'react-router';
import { NotFound } from './components/MessagePage';
import { Waiting } from './components/Waiting';
import { keepScroll } from './lib/keepScroll';
import { Home } from './pages/Home';
import { Courses } from './pages/Courses';

/** Sahifa kodi faqat ochilganda yuklanadi, shunda saytning birinchi ochilishi yengil bo'ladi */
const page = <K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) => ({
  lazy: async () => ({ Component: (await load())[name] }),
  HydrateFallback: Waiting,
});
const account = {
  login: () => import('./pages/Login'),
  register: () => import('./pages/Register'),
  profile: () => import('./pages/Profile'),
  course: () => import('./pages/CoursePage'),
  payment: () => import('./pages/Payment'),
  games: () => import('./pages/Games'),
};
const legal = () => import('./pages/Legal');

export const router = createBrowserRouter([
  { path: '/', Component: Home },
  { path: '/courses', Component: Courses },
  { path: '/login', ...page(account.login, 'Login') },
  { path: '/register', ...page(account.register, 'Register') },
  { path: '/forgot-password', ...page(() => import('./pages/ForgotPassword'), 'ForgotPassword') },
  { path: '/profile', ...page(account.profile, 'Profile') },
  { path: '/course/:courseId', ...page(account.course, 'CoursePage') },
  { path: '/admin', ...page(() => import('./pages/AdminGate'), 'AdminGate') },
  { path: '/payment', ...page(account.payment, 'Payment') },
  { path: '/payment/:courseId', ...page(account.payment, 'Payment') },
  { path: '/certificate/:courseId', ...page(() => import('./pages/Certificate'), 'Certificate') },
  { path: '/games', ...page(account.games, 'Games') },
  { path: '/terms', ...page(legal, 'Terms') },
  { path: '/privacy', ...page(legal, 'Privacy') },
  // Ro'yxatda yo'q har qanday manzil shu yerga tushadi. Doim oxirida tursin.
  { path: '*', Component: NotFound },
]);

keepScroll();

// Brauzer bo'shagach qolgan sahifalarni oldindan oladi: bosilganda kutish bo'lmaydi
let warming = false;
window.addEventListener('load', () => window.setTimeout(() => {
  warming = true;
  void Promise.allSettled(Object.values(account).map((load) => load())).then(() => { warming = false; });
}, 2500), { once: true });

// Yangi versiya chiqqanda ochiq turgan oynada eski fayllar topilmaydi: sahifa bir marta yangilanadi
window.addEventListener('vite:preloadError', (event) => {
  const last = Number(sessionStorage.getItem('yangilandi') ?? 0);
  if (warming || Date.now() - last < 30_000) return;
  event.preventDefault();
  sessionStorage.setItem('yangilandi', String(Date.now()));
  window.location.reload();
});
