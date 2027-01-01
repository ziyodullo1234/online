import { CSSProperties, FormEvent, InputHTMLAttributes, ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { ArrowRight, Award, Check, Download, LogOut, ShieldAlert, Trophy } from 'lucide-react';
import { toast } from 'sonner';
import { CourseRosette } from '../components/CourseRosette';
import { Header } from '../components/Header';
import { Waiting } from '../components/Waiting';
import { useAuth } from '../context/AuthContext';
import { ROBOT_ERROR, useRobotCheck } from '../components/RobotCheck';
import { useCatalog } from '../context/CatalogContext';
import { DIRECTIONS, Logo } from './Courses';
import { Game, GAMES } from './Games';
import { MIN_PASSWORD, passwordProblem } from '../lib/password';
import { CENTER, Layer, makeLayers, paint, paintInk, starShape } from '../components/rosette';
import '../styles/premium.css';

const EASE = 'cubic-bezier(.16, 1, .3, 1)';

const starPoints = (r: number, c: number) =>
  Array.from({ length: 16 }, (_, i) => {
    const radius = i % 2 ? r * 0.7654 : r;
    const angle = (i * Math.PI) / 8 - Math.PI / 2;
    return [(c + radius * Math.cos(angle)).toFixed(2), (c + radius * Math.sin(angle)).toFixed(2)];
  });
const STAR = `polygon(${starPoints(50, 50).map(([x, y]) => `${x}% ${y}%`).join(',')})`;
const tiles = (fill: string, hole: string) => {
  const star = (r: number, color: string) => `<polygon points='${starPoints(r, 48).map((p) => p.join(',')).join(' ')}' fill='${color}'/>`;
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96'>${star(46, fill)}${star(18, hole)}</svg>`)}")`;
};
const LEAF = tiles('#2443A8', '#1A2A6B');
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const profileStyles = `
.p-star { clip-path: ${STAR}; transition: transform .7s ${EASE}, background-color .3s ease; }
.p-step .p-star { background: var(--off); }
.p-step.is-done .p-star { background: var(--ink); }
.p-step.is-next .p-star { background: #F4B942; }
.p-step:hover .p-star { transform: rotate(45deg) scale(1.12); }
.p-step:focus-visible, .p-go:focus-visible { outline: 3px solid currentColor !important; outline-offset: 4px; border-radius: 12px; }
.p-back { position: absolute; transition: transform 1.2s ${EASE}; }
.p-place:hover .p-back, .p-record:hover .p-back { transform: rotate(45deg) scale(1.08); }
.p-meter { transform-origin: left; transition: transform 1.2s ${EASE}; }
.p-input { width: 100%; height: 60px; border-radius: 16px; border: 2px solid #8C99B8; background: #fff; padding: 0 18px; font-size: 18px; font-weight: 600; color: #101B3F; }
.p-input[aria-invalid=true] { border-color: #D6453D; }
.p-arch { clip-path: url(#p-arch-shape); transition: transform .7s ${EASE}; }
.p-cert:hover .p-arch { transform: translateY(-10px); }
.p-cert .p-star { transition: transform 1s ${EASE}; }
.p-cert:hover .p-star { transform: rotate(180deg); }

.p-layer { transform-box: view-box; transform-origin: 200px 200px; transform: rotate(calc(var(--base) + var(--twist, 0deg) * var(--turn))); cursor: pointer; }
.p-layer path { transition: fill .6s ease; }
.p-rosette.has-active .p-layer:not(.is-active) { opacity: .38; }
.p-layer { transition: opacity .3s ease; }
.p-grow { transform-box: view-box; transform-origin: 200px 200px; }
.p-button { transition: transform .5s ${EASE}, background-color .3s ease, color .3s ease; }
.p-button:hover { transform: scale(1.04); }

.p-record { transition: transform .6s ${EASE}, background-color .3s ease; }
.p-record:hover { transform: translateY(-6px); }
.p-record:focus-visible, .p-place:focus-visible { outline: 3px solid #F4B942 !important; outline-offset: 4px; }
.p-place { transition: transform .6s ${EASE}; }
.p-place:hover { transform: translateY(-6px); }
.p-place .p-badge { clip-path: ${STAR}; transition: transform .9s ${EASE}; }
.p-place:hover .p-badge { transform: rotate(90deg) scale(1.08); }

.p-gate-room { clip-path: url(#p-arch-shape); perspective: 1000px; }
.p-leaf { position: absolute; top: 0; bottom: 0; width: 50.3%; background-color: #1A2A6B; background-size: 72px 72px; backface-visibility: hidden; transition: transform 1.6s ${EASE}; }
.p-leaf.is-left { left: 0; transform-origin: left; box-shadow: inset -2px 0 0 #101B4D; background-position: right center; }
.p-leaf.is-right { right: 0; transform-origin: right; box-shadow: inset 2px 0 0 #101B4D; background-position: left center; }
.p-gate.is-in .p-leaf.is-left { transform: rotateY(-58deg); }
.p-gate.is-in .p-leaf.is-right { transform: rotateY(58deg); }
.p-gate.is-in:hover .p-leaf.is-left { transform: rotateY(-80deg); }
.p-gate.is-in:hover .p-leaf.is-right { transform: rotateY(80deg); }

@media (prefers-reduced-motion: no-preference) {
  .p-word { display: inline-block; overflow: hidden; vertical-align: top; max-width: 100%; padding-bottom: .16em; margin-bottom: -.16em; }
  .p-word > span { display: inline-block; animation: p-word 1.1s ${EASE} backwards; }
  .p-fade { animation: p-fade 1s ${EASE} .35s backwards; }
  .p-grow { animation: p-grow 1.5s ${EASE} backwards; }
  .p-games .p-game { opacity: 0; }
  .p-games.is-in .p-game { opacity: 1; animation: p-game .9s ${EASE} backwards; }
  .p-reveal { opacity: 0; transform: translateY(40px); transition: opacity .9s ${EASE}, transform .9s ${EASE}; }
  .p-reveal.is-in { opacity: 1; transform: none; }
}
@media (prefers-reduced-motion: reduce) {
  .p-star, .p-course, .p-course img, .p-bar, .p-arch, .p-leaf, .p-tile, .p-badge, .p-button, .p-record, .p-place, .p-layer, .p-layer path { transition: none !important; }
}
@keyframes p-word { from { transform: translateY(110%) rotate(4deg); } }
@keyframes p-fade { from { opacity: 0; transform: translateY(24px); } }
@keyframes p-game { from { opacity: 0; transform: translateY(60px) scale(.92); } }
@keyframes p-grow { from { opacity: 0; transform: scale(0) rotate(-140deg); } }
`;

/** Element ekranga kirganda bir marta true bo'ladi */
function useInView<T extends HTMLElement>() {
  // Element sahifadan keyinroq chiqishi mumkin (avval hisob yuklanadi), shuning uchun ref o'rniga holat
  const [element, ref] = useState<T | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setInView(true);
      observer.disconnect();
    }, { threshold: 0.12 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return { ref, inView };
}

/** Sonni 0 dan sanab chiqadi */
function CountUp({ value, run = true, delay = 0 }: { value: number; run?: boolean; delay?: number }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!run) return;
    if (prefersReducedMotion()) {
      setShown(value);
      return;
    }
    let frame = 0;
    let start = 0;
    const tick = (now: number) => {
      start ||= now;
      const t = Math.min(1, Math.max(0, (now - start - delay) / 1500));
      setShown(Math.round(value * (1 - (1 - t) ** 4)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, run, delay]);
  return <>{shown}</>;
}

/* ---------- Shaxsiy naqsh: shakli ismdan chiqadi, ranglarini o'yin rekordlari ochadi ---------- */

const downloadRosette = (layers: Layer[], records: Record<string, number>, name: string, initials: string) => {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = '#101B4D';
  ctx.fillRect(0, 0, 1080, 1350);
  const scale = 2.45;
  const spin = (degrees: number) => {
    ctx.setTransform(scale, 0, 0, scale, 540, 560);
    ctx.rotate((degrees * Math.PI) / 180);
    ctx.translate(-CENTER, -CENTER);
  };
  layers.forEach((l) => {
    const lit = records[l.game.id] > 0;
    spin(l.base);
    ctx.fillStyle = lit ? paint(l.game) : l.tone;
    ctx.fill(new Path2D(l.path));
    ctx.fillStyle = lit ? paintInk(l.game) : '#3452BE';
    ctx.fill(new Path2D(l.marks));
  });
  spin(0);
  ctx.fillStyle = '#F4B942';
  ctx.fill(new Path2D(starShape(8, 50, 0.7654)));
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#101B3F';
  ctx.font = '800 76px Onest, Inter, sans-serif';
  ctx.fillText(initials, 540, 587);
  ctx.fillStyle = '#FFFFFF';
  let size = 84;
  do ctx.font = `800 ${size}px Onest, Inter, sans-serif`; while (ctx.measureText(name).width > 960 && (size -= 4) > 24);
  ctx.fillText(name, 540, 1195);
  ctx.fillStyle = '#C9D5F2';
  ctx.font = '600 36px Onest, Inter, sans-serif';
  ctx.fillText("Erkinov O'quv markazi", 540, 1262);
  canvas.toBlob((blob) => {
    if (!blob) return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'mening-naqshim.png';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
};

function Rosette({ layers, records, initials }: { layers: Layer[]; records: Record<string, number>; initials: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const navigate = useNavigate();
  const [active, setActive] = useState<Game | null>(null);
  const lit = layers.filter((l) => records[l.game.id] > 0).length;

  // Qatlamlar kaleydoskopdek buraladi: sichqonchaga, telefonda skrollga qarab
  useEffect(() => {
    const svg = ref.current!;
    if (prefersReducedMotion()) return;
    let frame = 0;
    let goal = 0;
    let twist = 0;
    const tick = () => {
      twist += (goal - twist) * 0.07;
      svg.style.setProperty('--twist', `${twist.toFixed(3)}deg`);
      frame = Math.abs(goal - twist) > 0.02 ? requestAnimationFrame(tick) : 0;
    };
    const aim = (degrees: number) => {
      goal = degrees;
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const onMove = (e: PointerEvent) => { if (e.pointerType === 'mouse' && window.scrollY < window.innerHeight) aim((e.clientX / window.innerWidth - 0.5) * 44); };
    const onScroll = () => { if (window.scrollY < window.innerHeight * 1.3) aim(window.scrollY * 0.07); };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <figure className="mx-auto w-full max-w-[460px] lg:-mr-[5vw] lg:w-[min(52vw,82svh)] lg:max-w-none">
      <svg ref={ref} viewBox="0 0 400 400" role="img" aria-label={`Shaxsiy naqshingiz, 10 ta qatlamdan ${lit} tasi bo'yalgan`} className={`p-rosette block w-full overflow-visible ${active ? 'has-active' : ''}`} onPointerLeave={() => setActive(null)}>
        {layers.map((l, i) => {
          const on = records[l.game.id] > 0;
          return (
            <g key={l.game.id} className="p-grow" style={{ animationDelay: `${0.1 + (layers.length - i) * 0.07}s` }}>
              <g
                className={`p-layer ${active === l.game ? 'is-active' : ''}`}
                style={{ '--base': `${l.base}deg`, '--turn': l.turn } as CSSProperties}
                onPointerEnter={(e) => { if (e.pointerType === 'mouse') setActive(l.game); }}
                onClick={() => (active === l.game ? navigate(`/games?oyin=${l.game.id}`) : setActive(l.game))}
              >
                <path d={l.path} fill={on ? paint(l.game) : l.tone} />
                <path d={l.marks} fill={on ? paintInk(l.game) : '#3452BE'} />
              </g>
            </g>
          );
        })}
        <g className="p-grow pointer-events-none">
          <path d={starShape(8, 50, 0.7654)} fill="#F4B942" />
          <text x="200" y="211" textAnchor="middle" fontSize="31" fontWeight="800" letterSpacing="-1" fill="#101B3F">{initials}</text>
        </g>
      </svg>
      <figcaption className="mt-5 min-h-14 text-center text-lg leading-snug text-[#D5DFF7]" aria-hidden="true">
        {active
          ? <><strong className="text-white">{active.name}</strong>: {records[active.id] > 0 ? `${records[active.id]} ${active.unit}` : "bu qatlam hali bo'yalmagan"}</>
          : `Bu naqsh ismingizdan chiqqan. ${lit === layers.length ? "Barcha qatlamlari bo'yalgan." : `10 ta qatlamdan ${lit} tasi bo'yalgan.`}`}
      </figcaption>
    </figure>
  );
}

/** Naqsh matnga teskari rangda: ustidagi yozuv xiralashmaydi */
const patternColor = (ink: string, room: string) => (ink.toUpperCase() === '#FFFFFF' ? '#0A1236' : room.toUpperCase() === '#F4F7FB' ? '#3158CC' : '#FFFFFF');

/* ---------- Hozirgi qadam: davom etadigan dars, arizaning holati yoki birinchi kurs ---------- */

function NextStep({ room, ink, seed, title, text, children }: { room: string; ink: string; seed: string; title: string; text: string; children: ReactNode }) {
  return (
    <section aria-label="Hozirgi qadam" className="relative z-10 mx-auto -mt-16 max-w-[1360px] px-3 sm:px-10 lg:-mt-20 2xl:max-w-[1600px]">
      <div className="p-fade relative overflow-hidden rounded-[2rem] px-6 py-9 sm:px-12 sm:py-12 lg:rounded-[2.5rem]" style={{ background: room, color: ink, '--ink': ink, '--off': `color-mix(in srgb, ${ink} 24%, ${room})` } as CSSProperties}>
        <span aria-hidden="true" className="absolute -right-32 -top-40 h-[34rem] w-[34rem]" style={{ color: patternColor(ink, room) }}><CourseRosette name={seed} className="h-full w-full" depth={6} /></span>
        <div className="relative">
          <h2 className="max-w-3xl text-[clamp(1.9rem,4.4vw,3.75rem)] font-extrabold leading-[1.05] tracking-[-0.035em]">{title}</h2>
          <p className="mt-3 max-w-xl text-lg font-medium leading-relaxed md:text-xl">{text}</p>
          {children}
        </div>
      </div>
    </section>
  );
}

const STAGES = ['Ariza yuborildi', 'Tasdiqlanadi', 'Darslar ochiladi'];

/* ---------- Ma'lumotlar va parol ---------- */

function TextField({ id, label, error, ...input }: { id: string; label: string; error?: string | null } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-lg font-semibold">{label}</label>
      <input id={id} className="p-input" aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} {...input} />
      {error && <p id={`${id}-error`} role="alert" className="mt-2 font-medium text-[#B02A22]">{error}</p>}
    </div>
  );
}

const saveButton = 'p-button h-14 rounded-full bg-[#2443A8] px-8 text-lg font-bold text-white hover:bg-[#14235C] disabled:opacity-50';

function Details() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const nameError = name.trim().length < 2 ? 'Ismingizni yozing' : null;
  const digits = phone.replace(/\D/g, '').length;
  const phoneError = digits < 9 || digits > 15 ? "Telefon raqamini to'liq yozing" : null;
  const same = name.trim() === user?.name && phone.trim() === user?.phone;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (nameError || phoneError || saving) return;
    setSaving(true);
    const ok = await updateProfile(name.trim(), phone.trim());
    setSaving(false);
    if (ok) toast.success("Ma'lumotlaringiz saqlandi");
    else toast.error("Saqlanmadi. Internetni tekshirib, qayta urinib ko'ring");
  };
  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="space-y-5">
      <h3 className="text-2xl font-extrabold tracking-tight">Ism va telefon</h3>
      <TextField id="profile-name" label="Ism va familiya" autoComplete="name" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} error={tried ? nameError : null} />
      <TextField id="profile-phone" label="Telefon" type="tel" autoComplete="tel" maxLength={40} value={phone} onChange={(e) => setPhone(e.target.value)} error={tried ? phoneError : null} />
      <p className="text-[#56617F]">Yangi sertifikatlarga shu ism yoziladi.</p>
      <button type="submit" disabled={saving || same} className={saveButton}>{saving ? 'Saqlanmoqda...' : 'Saqlash'}</button>
    </form>
  );
}

function PasswordForm() {
  const { user, changePassword, weakPassword } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [error, setError] = useState<{ field: 'current' | 'next'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const robot = useRobotCheck();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const problem = passwordProblem(next, user?.email);
    if (!current) return setError({ field: 'current', text: 'Hozirgi parolingizni yozing' });
    if (problem) return setError({ field: 'next', text: problem });
    if (next === current) return setError({ field: 'next', text: 'Yangi parol eskisidan boshqa bo\'lsin' });
    setError(null);
    const token = robot.take();
    if (token === false) return;
    setSaving(true);
    const result = await changePassword(current, next, token);
    setSaving(false);
    robot.again();
    if (result === 'wrong') setError({ field: 'current', text: "Hozirgi parol noto'g'ri" });
    else if (result === 'robot') toast.error(ROBOT_ERROR);
    else if (result === 'failed') toast.error("Parol almashmadi. Birozdan keyin qayta urinib ko'ring");
    else {
      setCurrent('');
      setNext('');
      toast.success('Parol almashdi. Boshqa qurilmalardagi hisobingiz yopildi');
    }
  };
  return (
    <form id="parol" onSubmit={(e) => void submit(e)} noValidate className="scroll-mt-24 space-y-5">
      <h3 className="text-2xl font-extrabold tracking-tight">Parol</h3>
      {weakPassword && (
        <p className="flex gap-3 rounded-2xl bg-[#FDE9BF] px-5 py-4 font-semibold leading-snug"><ShieldAlert aria-hidden="true" className="h-6 w-6 shrink-0" /> Hozirgi parolingizni topish oson. Shu yerda almashtiring.</p>
      )}
      <input type="text" hidden readOnly autoComplete="username" value={user?.email ?? ''} />
      <TextField id="current-password" label="Hozirgi parol" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} error={error?.field === 'current' ? error.text : null} />
      <TextField id="next-password" label="Yangi parol" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} error={error?.field === 'next' ? error.text : null} />
      <p className="text-[#56617F]">Kamida {MIN_PASSWORD} ta belgi, harf ham bo'lsin.</p>
      {robot.view}
      <button type="submit" disabled={saving || !current || !next} className={saveButton}>{saving ? 'Almashtirilmoqda...' : 'Parolni almashtirish'}</button>
    </form>
  );
}

export function Profile() {
  const { user, ready, logout, weakPassword } = useAuth();
  const { lessons, isOpen } = useCatalog();
  const gamesView = useInView<HTMLElement>();
  const gateView = useInView<HTMLDivElement>();
  const name = user?.name?.trim() || "O'quvchi";
  const { hash } = useLocation();
  const loaded = Boolean(user);
  // Parolni almashtirishga chaqirgan havola shu joyga olib keladi
  useEffect(() => { if (loaded && hash === '#parol') document.getElementById('parol')?.scrollIntoView(); }, [loaded, hash]);
  const layers = useMemo(() => makeLayers(name), [name]);

  if (!ready) return <Waiting />;
  if (!user) return <Navigate to="/login" replace />;
  const { records } = user;

  const places = user.enrollments.flatMap((e) => {
    const d = DIRECTIONS.find((x) => x.id === e.course_id);
    if (!d) return [];
    const list = lessons(d.id);
    const done = list.filter((l) => user.completed.includes(l.id)).length;
    const open = e.status === 'active' && isOpen(d.id);
    return [{ ...d, enrollment: e, list, done, total: list.length, open }];
  })
    // Ochiq kurslar oldinda turadi
    .sort((a, b) => Number(b.open) - Number(a.open));
  const opened = places.filter((c) => c.open);
  const current = opened.find((c) => c.done < c.total);
  const nextLesson = current?.list.find((l) => !user.completed.includes(l.id));
  const waiting = places.find((c) => c.enrollment.status === 'pending') ?? places.find((c) => c.enrollment.status === 'active' && !c.total);
  const certificates = user.certificates.flatMap((c) => {
    const d = DIRECTIONS.find((x) => x.id === c.course_id);
    return d ? [{ ...d, serial: c.serial }] : [];
  });
  const initials = name.split(/\s+/).map((word) => word[0]).slice(0, 2).join('').toUpperCase();
  // Uzun ism satr o'rtasidan bo'linmasligi uchun harf o'lchami eng uzun so'zga moslanadi
  const longest = Math.max(...name.split(/\s+/).map((word) => word.length));
  const played = GAMES.filter((g) => records[g.id] > 0).length;
  const shelf = [...GAMES].sort((a, b) => Number(records[b.id] > 0) - Number(records[a.id] > 0));
  const phone = user.phone;

  return (
    <div className="premium min-h-screen">
      <style>{profileStyles}</style>
      <Header />

      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <clipPath id="p-arch-shape" clipPathUnits="objectBoundingBox">
          <path d="M0 1V.4C0 .24 .26 .15 .5 0C.74 .15 1 .24 1 .4V1Z" />
        </clipPath>
      </svg>

      <section className="relative overflow-hidden bg-[#101B4D] text-white">
        <div className="mx-auto grid max-w-[1360px] items-center gap-x-12 gap-y-8 px-5 pb-28 pt-10 sm:px-10 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[1fr_auto] lg:pb-32 lg:pt-10 2xl:max-w-[1600px]">
          <div className="min-w-0" style={{ containerType: 'inline-size' }}>
            <h1 className="font-extrabold leading-[1] tracking-[-0.045em] [overflow-wrap:anywhere]" style={{ fontSize: `clamp(1.5rem, min(8vw + 1rem, 100cqw / ${(longest * 0.62).toFixed(2)}), 8.5rem)` }}>
              {name.split(/\s+/).map((word, i) => (
                <span key={i}><span className="p-word"><span style={{ animationDelay: `${0.08 + i * 0.1}s` }}>{word}</span></span>{' '}</span>
              ))}
            </h1>
            <div className="p-fade">
              <p className="mt-4 text-lg text-[#C9D5F2] [overflow-wrap:anywhere]">
                {user.email}{phone && <span className="block">{phone}</span>}
              </p>
              {weakPassword && (
                <a href="#parol" className="mt-6 flex max-w-lg gap-3 rounded-2xl bg-[#F4B942] px-5 py-4 text-lg font-bold leading-snug text-[#101B3F]"><ShieldAlert aria-hidden="true" className="mt-0.5 h-6 w-6 shrink-0" /> Parolingizni topish oson. Uni hoziroq almashtiring</a>
              )}
              <div className="mt-8 flex flex-wrap gap-3">
                <button type="button" onClick={() => downloadRosette(layers, records, name, initials)} className="p-button flex h-16 items-center gap-2.5 rounded-full bg-[#23388F] px-7 text-lg font-bold hover:bg-white hover:text-[#101B3F]">
                  <Download aria-hidden="true" className="h-5 w-5" /> Naqshni saqlash
                </button>
              </div>
              <button type="button" onClick={() => void logout()} className="mt-4 flex h-12 items-center gap-2.5 text-lg font-semibold text-[#C9D5F2] underline-offset-4 hover:text-white hover:underline">
                <LogOut aria-hidden="true" className="h-5 w-5" /> Hisobdan chiqish
              </button>
            </div>
          </div>
          <Rosette layers={layers} records={records} initials={initials} />
        </div>
      </section>

      <main className="bg-[#E9EFFA]">
        {current && nextLesson ? (
          <NextStep room={current.room} ink={current.ink} seed={current.name} title={nextLesson.title} text={`${current.name} kursida keyingi darsingiz. ${current.total} ta darsdan ${current.done} tasi tugadi.`}>
            <ol className="mt-8 flex flex-wrap gap-2 sm:gap-3">
              {current.list.slice(0, 24).map((l, i) => {
                const done = user.completed.includes(l.id);
                return (
                  <li key={l.id}>
                    <Link to={`/course/${current.id}?dars=${l.id}`} title={l.title} aria-label={`${i + 1}-dars, ${l.title}${done ? ', tugagan' : ''}`} className={`p-step relative flex h-12 w-12 items-center justify-center text-lg font-extrabold sm:h-16 sm:w-16 ${done ? 'is-done' : l.id === nextLesson.id ? 'is-next' : ''}`}>
                      <span aria-hidden="true" className="p-star absolute inset-0" />
                      <span className="relative" style={{ color: done ? current.room : l.id === nextLesson.id ? '#101B3F' : undefined }}>{done ? <Check aria-hidden="true" className="h-5 w-5" strokeWidth={3.5} /> : i + 1}</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
            <Link to={`/course/${current.id}?dars=${nextLesson.id}`} className="p-button mt-9 inline-flex h-16 items-center gap-3 rounded-full px-9 text-lg font-bold" style={{ background: current.ink, color: current.room }}>Davom ettirish <ArrowRight aria-hidden="true" className="h-5 w-5" /></Link>
          </NextStep>
        ) : waiting ? (
          <NextStep room={waiting.room} ink={waiting.ink} seed={waiting.name} title={`${waiting.name}: ${waiting.enrollment.status === 'pending' ? "arizangiz ko'rib chiqilmoqda" : 'joyingiz band'}`} text={waiting.enrollment.status === 'pending' ? "Tasdiqlanishi bilan darslar shu yerda o'zi chiqadi, sahifani yangilash shart emas." : "Darslar qo'shilishi bilan shu yerda chiqadi."}>
            <ol className="mt-8 flex flex-col gap-4 sm:flex-row sm:gap-10">
              {STAGES.map((stage, i) => {
                const passed = i <= (waiting.enrollment.status === 'pending' ? 0 : 1);
                return (
                  <li key={stage} className={`p-step flex items-center gap-4 text-lg font-bold ${passed ? 'is-done' : ''}`}>
                    <span className="relative flex h-12 w-12 items-center justify-center"><span aria-hidden="true" className="p-star absolute inset-0" /><span className="relative" style={{ color: passed ? waiting.room : undefined }}>{passed ? <Check aria-hidden="true" className="h-5 w-5" strokeWidth={3.5} /> : i + 1}</span></span>
                    {stage}{passed && <span className="sr-only">, bajarildi</span>}
                  </li>
                );
              })}
            </ol>
          </NextStep>
        ) : opened.length ? (
          <NextStep room="#F4B942" ink="#101B3F" seed={name} title="Ochiq darslarning hammasini tugatdingiz" text="Sertifikatni tekshiring yoki yangi kurs tanlang.">
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={`/certificate/${opened[0].id}`} className="p-button inline-flex h-16 items-center rounded-full bg-[#101B4D] px-9 text-lg font-bold text-white">Sertifikatni ochish</Link>
              <Link to="/courses" className="p-button inline-flex h-16 items-center rounded-full bg-white px-9 text-lg font-bold">Kurs tanlash</Link>
            </div>
          </NextStep>
        ) : (
          <NextStep room="#F4B942" ink="#101B3F" seed={name} title="Birinchi kursingizni tanlang" text="Joyingizni oldindan band qilsangiz, ariza va darslaringiz shu yerda turadi.">
            <Link to="/courses" className="p-button mt-8 inline-flex h-16 items-center gap-3 rounded-full bg-[#101B4D] px-9 text-lg font-bold text-white">Kurs tanlash <ArrowRight aria-hidden="true" className="h-5 w-5" /></Link>
          </NextStep>
        )}

        {places.length > 0 && (
          <section aria-labelledby="my-courses" className="mx-auto max-w-[1360px] px-4 pt-20 sm:px-10 lg:pt-28 2xl:max-w-[1600px]">
            <h2 id="my-courses" className="px-1 text-4xl font-extrabold tracking-[-0.03em] md:text-6xl">Kurslarim</h2>
            <ul className="mt-10 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
              {places.map((d) => (
                <li key={d.id} className={places.length === 1 ? 'sm:col-span-2 lg:col-span-3' : ''}>
                  <Link to={d.open ? `/course/${d.id}` : `/payment/${d.id}`} className="p-place relative flex h-full min-h-[250px] flex-col justify-between overflow-hidden rounded-[1.75rem] p-6 sm:min-h-[300px] sm:p-8" style={{ background: d.room, color: d.ink }}>
                    <span aria-hidden="true" className="p-back -right-16 -top-20 h-[21rem] w-[21rem]" style={{ color: patternColor(d.ink, d.room) }}><CourseRosette name={d.name} className="h-full w-full" depth={6} /></span>
                    <span aria-hidden="true" className="absolute right-[3.25rem] top-7 flex h-24 w-24 items-center justify-center"><span className="p-badge absolute inset-0" style={{ background: d.room }} /><Logo direction={d} className="relative h-11 w-11" /></span>
                    <span className="relative text-lg font-bold">{d.open ? 'Ochiq' : d.enrollment.status === 'active' ? 'Joyingiz band' : d.enrollment.status === 'rejected' ? 'Tasdiqlanmadi' : 'Tasdiqlanishi kutilmoqda'}</span>
                    <span className="relative">
                      <span className="block text-4xl font-extrabold leading-none tracking-[-0.04em] sm:text-5xl">{d.name}</span>
                      {d.open
                        ? <>
                          <span className="mt-4 block text-lg font-semibold">{d.total} ta darsdan {d.done} tasi tugadi</span>
                          <span aria-hidden="true" className="mt-3 block h-3 max-w-md overflow-hidden rounded-full" style={{ background: `color-mix(in srgb, ${d.ink} 24%, ${d.room})` }}><span className="p-meter block h-full rounded-full" style={{ background: d.ink, transform: `scaleX(${d.total ? d.done / d.total : 0})` }} /></span>
                        </>
                        : <span className="mt-3 block text-lg font-semibold">{d.enrollment.status === 'rejected' ? 'Arizani qayta yuborish' : `Ariza raqami: ${d.enrollment.order_no}`}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section ref={gamesView.ref} aria-labelledby="my-records" className={`p-games mt-20 overflow-clip bg-[#101B4D] text-white lg:mt-28 ${gamesView.inView ? 'is-in' : ''}`}>
          <div className="mx-auto max-w-[1360px] px-4 py-20 sm:px-10 lg:py-28 2xl:max-w-[1600px]">
            <h2 id="my-records" className="px-1 text-4xl font-extrabold tracking-[-0.03em] md:text-6xl">O'yin rekordlarim</h2>
            <p className="mt-4 max-w-xl px-1 text-lg leading-relaxed text-[#D5DFF7] md:text-xl">
              {played === GAMES.length ? "Naqshingiz to'liq bo'yaldi. Endi rekordlaringizni yangilang." : played ? `${GAMES.length} ta o'yindan ${played} tasida rekordingiz bor. Har biri naqshingizning bitta qatlamini bo'yaydi.` : "Hali rekordingiz yo'q. Har bir rekord naqshingizning bitta qatlamini bo'yaydi."}
            </p>
            <ul className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:mt-12 lg:grid-cols-5">
              {shelf.map((g, i) => {
                const value = records[g.id] ?? 0;
                return (
                  <li key={g.id} className="p-game md:max-lg:last:col-start-2" style={{ animationDelay: `${i * 0.06}s` }}>
                    <Link to={`/games?oyin=${g.id}`} className="p-record relative flex h-[178px] flex-col justify-between overflow-hidden rounded-[1.75rem] p-4 sm:h-[240px] sm:p-6" style={value ? { background: g.id === 'sequence' ? '#2F47A6' : g.room, color: g.ink } : { background: '#1A2A6B', color: '#D5DFF7' }}>
                      <span aria-hidden="true" className="p-back -bottom-20 -right-20 h-60 w-60 sm:h-72 sm:w-72" style={{ color: value ? patternColor(g.ink, g.room) : '#8FB0FF' }}><CourseRosette name={g.name} className="h-full w-full" depth={6} /></span>
                      <span className="relative flex items-start justify-between gap-2">
                        <span className="text-lg font-extrabold leading-tight tracking-tight sm:text-xl">{g.name}</span>
                        <g.icon aria-hidden="true" className="h-7 w-7 shrink-0 max-[359px]:hidden sm:h-8 sm:w-8" strokeWidth={2} />
                      </span>
                      {value > 0
                        ? <span className="relative"><span className={`flex items-center gap-2 font-extrabold leading-none tracking-[-0.04em] ${value > 9999 ? 'text-3xl sm:text-5xl' : 'text-5xl sm:text-6xl'}`}><CountUp value={value} run={gamesView.inView} delay={i * 60 + 200} /></span><span className="mt-1.5 flex items-center gap-1.5 font-semibold sm:text-lg"><Trophy aria-hidden="true" className="h-4 w-4" />{g.unit}</span></span>
                        : <span className="relative text-lg font-semibold">O'ynab ko'rish</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section aria-labelledby="my-certificates" className="overflow-clip">
          {certificates.length > 0 ? (
            <div className="mx-auto max-w-[1360px] px-5 py-20 sm:px-10 lg:py-28">
              <h2 id="my-certificates" className="text-4xl font-extrabold tracking-[-0.03em] md:text-6xl">Sertifikatlarim</h2>
              <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
                {certificates.map((course) => (
                  <Link key={course.id} to={`/certificate/${course.id}`} className="p-cert block rounded-2xl pt-3">
                    <span className="p-arch flex h-[400px] flex-col items-center bg-[#14235C] px-8 pt-24 text-center text-white">
                      <span className="relative flex h-28 w-28 items-center justify-center text-[#101B3F]">
                        <span aria-hidden="true" className="p-star absolute inset-0 bg-[#F4B942]" />
                        <Award aria-hidden="true" className="relative h-12 w-12" strokeWidth={1.75} />
                      </span>
                      <span className="mt-6 text-2xl font-extrabold leading-tight tracking-tight">{course.name}</span>
                      <span className="mt-3 font-semibold text-[#F4B942]">Sertifikatni ochish</span>
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto grid max-w-[1360px] items-end gap-12 px-5 pt-20 sm:px-10 lg:grid-cols-2 lg:pt-28">
              <div className="lg:self-center lg:pb-28">
                <h2 id="my-certificates" className="text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] md:text-6xl">Sertifikatingiz shu eshik ortida</h2>
                <p className="mt-5 max-w-lg text-lg leading-relaxed text-[#56617F] md:text-xl">Kursdagi hamma darsni tugatsangiz, eshik ochiladi va ismingiz yozilgan sertifikat shu yerda turadi.</p>
              </div>
              <div ref={gateView.ref} aria-hidden="true" className={`p-gate mx-auto w-full max-w-[460px] ${gateView.inView ? 'is-in' : ''}`}>
                <div className="p-gate-room h-[440px] bg-[#3158CC] px-3 pt-4 sm:h-[560px] sm:px-4 sm:pt-5">
                  <div className="p-gate-room relative h-full overflow-hidden bg-[#F4B942] text-[#101B3F]">
                    <div className="absolute inset-0 flex flex-col items-center justify-center px-[24%] pt-16 text-center">
                      <Award className="h-20 w-20 sm:h-24 sm:w-24" strokeWidth={1.5} />
                      <span className="mt-4 font-extrabold leading-tight tracking-tight [overflow-wrap:anywhere]" style={{ fontSize: `clamp(.875rem, min(436px, 100vw - 64px) * .5 / ${(longest * 0.62).toFixed(2)}, 1.9rem)` }}>{name}</span>
                      <span className="mt-2 font-semibold">Sertifikat</span>
                    </div>
                    <span className="p-leaf is-left" style={{ backgroundImage: LEAF }} />
                    <span className="p-leaf is-right" style={{ backgroundImage: LEAF }} />
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        <section aria-labelledby="my-details" className="bg-white">
          <div className="mx-auto max-w-[1360px] px-5 py-20 sm:px-10 lg:py-28 2xl:max-w-[1600px]">
            <h2 id="my-details" className="text-4xl font-extrabold tracking-[-0.03em] md:text-6xl">Ma'lumotlarim</h2>
            <div className="mt-10 grid gap-14 lg:grid-cols-2 lg:gap-24">
              <Details key={user.id} />
              <PasswordForm />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
