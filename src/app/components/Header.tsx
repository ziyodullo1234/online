import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import '../styles/premium.css';

const EASE = 'cubic-bezier(.16, 1, .3, 1)';

const STAR = `polygon(${Array.from({ length: 16 }, (_, i) => {
  const r = i % 2 ? 38.27 : 50;
  return `${(50 + r * Math.cos((i * Math.PI) / 8)).toFixed(2)}% ${(50 + r * Math.sin((i * Math.PI) / 8)).toFixed(2)}%`;
}).join(',')})`;

const headerStyles = `
.site-header { font-family: 'Onest', system-ui, sans-serif; transition: transform .6s ${EASE}, box-shadow .4s ease; }
.site-header :is(a, button):focus-visible { outline: 3px solid #F4B942; outline-offset: 2px; }
.site-header button { cursor: pointer; }
.brand-star { clip-path: ${STAR}; transition: transform .9s ${EASE}; }
.brand:hover .brand-star { transform: rotate(135deg); }
.nav-arch { clip-path: url(#nav-arch-shape); transition: transform .6s ${EASE}, width .6s ${EASE}, opacity .3s ease; }
.menu-bar { transition: transform .45s ${EASE}; }
.mobile-menu { clip-path: inset(0 0 100% 0); visibility: hidden; transition: clip-path .6s ${EASE}, visibility 0s .6s; }
.mobile-menu.is-open { clip-path: inset(0); visibility: visible; transition: clip-path .6s ${EASE}, visibility 0s; }
@media (prefers-reduced-motion: no-preference) {
  .mobile-menu.is-open .menu-item { animation: menu-item .8s ${EASE} backwards; }
}
@media (prefers-reduced-motion: reduce) {
  .site-header, .brand-star, .nav-arch, .menu-bar, .mobile-menu, .mobile-menu.is-open { transition: none; }
}
@keyframes menu-item { from { opacity: 0; transform: translateY(40px); } }
`;

export function Header() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [visible, setVisible] = useState(true);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const [arch, setArch] = useState({ left: 0, width: 0 });
  const navRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  const links = [
    { to: '/', label: 'Bosh sahifa', active: pathname === '/' },
    { to: '/courses', label: 'Kurslar', active: pathname.startsWith('/course') },
    { to: '/games', label: "O'yinlar", active: pathname.startsWith('/games') },
    ...(user ? [{ to: '/profile', label: 'Profil', active: pathname.startsWith('/profile') }] : []),
    ...(user?.isAdmin ? [{ to: '/admin', label: 'Admin', active: pathname.startsWith('/admin') }] : []),
  ];
  const target = hovered ?? links.find((l) => l.active)?.to ?? null;
  const initials = (user?.name ?? '').trim().split(/\s+/).map((n: string) => n[0] ?? '').slice(0, 2).join('').toUpperCase();

  // Pastga tushganda yashirinadi, tepaga qaytganda chiqadi
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = Math.max(0, window.scrollY);
      setScrolled(y > 8);
      if (y < 64) setVisible(true);
      else if (Math.abs(y - last) > 4) setVisible(y < last);
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { setMenuOpen(false); }, [pathname]);

  // Menyu ochiqligida sahifa siljimaydi, Escape menyuni yopadi
  useEffect(() => {
    if (!menuOpen) return;
    const desktop = window.matchMedia('(min-width: 768px)');
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setMenuOpen(false);
      toggleRef.current?.focus();
    };
    const onResize = () => { if (desktop.matches) setMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    desktop.addEventListener('change', onResize);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', onKey);
      desktop.removeEventListener('change', onResize);
    };
  }, [menuOpen]);

  // Ark tanlangan (yoki ustiga borilgan) bo'lim tagiga suriladi
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const measure = () => {
      const link = nav.querySelector<HTMLElement>(`[data-to="${target}"]`);
      if (!link) return;
      const next = { left: link.offsetLeft, width: link.offsetWidth };
      setArch((old) => (old.left === next.left && old.width === next.width ? old : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [target, links.length]);

  return (
    <>
      <style>{headerStyles}</style>
      <div className="h-16" />
      <header
        onFocus={() => setVisible(true)}
        className="site-header fixed inset-x-0 top-0 z-50 bg-[#101B4D] text-white"
        style={{
          transform: visible || menuOpen ? 'none' : 'translateY(-150%)',
          boxShadow: scrolled && !menuOpen ? '0 16px 40px -20px rgba(8, 14, 45, .8)' : 'none',
        }}
      >
        <svg width="0" height="0" className="absolute" aria-hidden="true">
          <clipPath id="nav-arch-shape" clipPathUnits="objectBoundingBox">
            <path d="M0 1.01V.5C0 .26 .28 .2 .5 0C.72 .2 1 .26 1 .5V1.01Z" />
          </clipPath>
        </svg>

        <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-6 px-5 sm:px-10">
          <Link to="/" className="brand flex shrink-0 items-center gap-3 rounded-lg">
            <span className="relative flex h-11 w-11 items-center justify-center">
              <span aria-hidden="true" className="brand-star absolute inset-0 bg-[#F4B942]" />
              <span aria-hidden="true" className="relative text-lg font-extrabold leading-none text-[#101B3F]">E</span>
            </span>
            <span className="leading-tight">
              <span className="block text-lg font-extrabold tracking-tight">Erkinov</span>
              <span className="block text-[13px] text-[#C9D5F2]">O'quv markazi</span>
            </span>
          </Link>

          <nav ref={navRef} aria-label="Asosiy menyu" onMouseLeave={() => setHovered(null)} className="relative hidden h-16 md:flex">
            <span
              aria-hidden="true"
              className="nav-arch absolute bottom-0 left-0 h-[58px] bg-[#2F55C8]"
              style={{ width: arch.width, transform: `translateX(${arch.left}px) translateY(${target ? 0 : 100}%)`, opacity: target ? 1 : 0 }}
            />
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                data-to={l.to}
                aria-current={l.active ? 'page' : undefined}
                onMouseEnter={() => setHovered(l.to)}
                className={`whitespace-nowrap relative flex items-center px-2.5 pt-3 font-semibold min-[860px]:px-5 transition-colors duration-300 lg:px-7 ${target === l.to ? 'text-white' : 'text-[#C9D5F2]'}`}
              >
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="hidden shrink-0 items-center gap-2 md:flex">
            {user ? (
              <>
                <Link to="/profile" aria-label={`${user.name}, profil`} className="flex h-11 items-center gap-3 rounded-full pr-1 transition-colors duration-300 hover:bg-[#1D2D6E] lg:pr-5">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#17A3A0] font-bold text-[#0A1236]">{initials}</span>
                  <span className="hidden max-w-[150px] truncate font-semibold lg:block">{user.name}</span>
                </Link>
                <button type="button" onClick={logout} aria-label="Chiqish" title="Chiqish" className="flex h-11 w-11 items-center justify-center rounded-full text-[#C9D5F2] transition-colors duration-300 hover:bg-[#1D2D6E] hover:text-white">
                  <LogOut className="h-5 w-5" />
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="flex h-11 items-center rounded-full px-4 font-semibold transition-colors duration-300 hover:bg-[#1D2D6E]">Kirish</Link>
                <Link to="/register" className="flex h-11 items-center whitespace-nowrap rounded-full bg-[#F4B942] px-5 font-bold text-[#101B3F] transition-colors duration-300 hover:bg-white">Ro'yxatdan o'tish</Link>
              </>
            )}
          </div>

          <button
            ref={toggleRef}
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? 'Menyuni yopish' : 'Menyuni ochish'}
            className="relative h-11 w-11 shrink-0 rounded-full bg-[#1D2D6E] md:hidden"
          >
            <span className="menu-bar absolute left-3 top-[21px] h-0.5 w-5 rounded bg-white" style={{ transform: menuOpen ? 'rotate(45deg)' : 'translateY(-4px)' }} />
            <span className="menu-bar absolute left-3 top-[21px] h-0.5 w-5 rounded bg-white" style={{ transform: menuOpen ? 'rotate(-45deg)' : 'translateY(4px)' }} />
          </button>
        </div>

        <div id="mobile-menu" className={`mobile-menu absolute inset-x-0 top-full flex h-[calc(100dvh-4rem)] flex-col justify-between overflow-y-auto bg-[#101B4D] px-5 pb-8 pt-6 md:hidden ${menuOpen ? 'is-open' : ''}`}>
          <nav aria-label="Mobil menyu">
            {links.map((l, i) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setMenuOpen(false)}
                aria-current={l.active ? 'page' : undefined}
                className={`menu-item block py-3 text-[2.5rem] font-extrabold leading-tight tracking-tight ${l.active ? 'text-[#F4B942]' : 'text-white'}`}
                style={{ animationDelay: `${0.08 + i * 0.06}s` }}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="menu-item mt-8" style={{ animationDelay: '.34s' }}>
            {user ? (
              <div className="flex items-center gap-4">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#17A3A0] text-lg font-bold text-[#0A1236]">{initials}</span>
                <span className="min-w-0 flex-1 truncate text-lg font-bold">{user.name}</span>
                <button type="button" onClick={() => { setMenuOpen(false); logout(); }} className="flex h-14 items-center gap-2 rounded-full bg-[#1D2D6E] px-6 font-bold">
                  <LogOut className="h-5 w-5" />
                  Chiqish
                </button>
              </div>
            ) : (
              <div className="grid gap-3">
                <Link to="/register" onClick={() => setMenuOpen(false)} className="flex h-14 items-center justify-center rounded-full bg-[#F4B942] text-lg font-bold text-[#101B3F]">Ro'yxatdan o'tish</Link>
                <Link to="/login" onClick={() => setMenuOpen(false)} className="flex h-14 items-center justify-center rounded-full bg-[#1D2D6E] text-lg font-bold">Kirish</Link>
              </div>
            )}
          </div>
        </div>
      </header>
    </>
  );
}
