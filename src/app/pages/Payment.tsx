import { CSSProperties, FormEvent, ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { Check, CreditCard, MessageSquare, Phone, Smartphone } from 'lucide-react';
import { Header } from '../components/Header';
import { MessagePage } from '../components/MessagePage';
import { courses, formatPrice, getLevelName } from '../components/courseMeta';
import { CENTER, makeLayers, starShape } from '../components/rosette';
import { useAuth } from '../context/AuthContext';
import { Direction, DIRECTIONS, Logo, PHONE } from './Courses';
import '../styles/premium.css';

// Click yoki Payme bilan shartnoma tuzgach, ular bergan raqamlarni shu yerga yozing.
// To'ldirilgan usul o'zi haqiqiy to'lov sahifasiga o'tkazadi. Maxfiy kalitni (secret key) bu yerga YOZMANG.
const CLICK = { serviceId: '', merchantId: '' };
const PAYME = { merchantId: '' };

// Yangi yozilganlar haqida Telegramga xabar. Register sahifasidagi sozlama bilan bir xil.
const BOT_TOKEN = import.meta.env.VITE_TELEGRAM_BOT_TOKEN;
const CHAT_ID = import.meta.env.VITE_TELEGRAM_CHAT_ID;

const BOOKINGS_KEY = 'lms_bookings';
const TEL = PHONE.replace(/\s/g, '');

type MethodId = 'click' | 'payme';
const METHODS = [
  { id: 'click', name: 'Click', text: 'Bank kartasi orqali', icon: CreditCard, ready: Boolean(CLICK.serviceId && CLICK.merchantId) },
  { id: 'payme', name: 'Payme', text: 'Mobil ilova orqali', icon: Smartphone, ready: Boolean(PAYME.merchantId) },
] as const;

interface Booking { order: string; course: string; name: string; phone: string; method: string; price: number | null; at: string;
  /** Xabar o'quv markaziga yetib borgan */
  sent?: boolean;
  /** Click yoki Payme sahifasiga o'tkazilgan. To'langan-to'lanmaganini faqat server biladi. */
  redirected?: boolean;
}

const readBookings = (): Record<string, Booking> => {
  try {
    return JSON.parse(localStorage.getItem(BOOKINGS_KEY) ?? '{}') ?? {};
  } catch {
    return {};
  }
};
const saveBooking = (courseId: string, booking: Booking) => {
  try {
    localStorage.setItem(BOOKINGS_KEY, JSON.stringify({ ...readBookings(), [courseId]: booking }));
  } catch { /* saqlab bo'lmasa ham davom etadi */ }
};

/** Click yoki Payme to'lov sahifasining manzili */
const checkoutUrl = (method: MethodId, amount: number, order: string) => {
  const back = window.location.href;
  if (method === 'click') {
    const query = new URLSearchParams({ service_id: CLICK.serviceId, merchant_id: CLICK.merchantId, amount: String(amount), transaction_param: order, return_url: back });
    return `https://my.click.uz/services/pay?${query}`;
  }
  // Payme summani tiyinda oladi
  return `https://checkout.paycom.uz/${btoa(`m=${PAYME.merchantId};ac.order_id=${order};a=${amount * 100};c=${back}`)}`;
};

/** Xabar yetib borgan bo'lsagina true */
async function notifyTelegram(b: Booking) {
  if (!BOT_TOKEN || !CHAT_ID) return false;
  const price = b.price === null ? "e'lon qilinmagan" : formatPrice(b.price);
  const text = `🎓 Kursga ertaroq yozilish\n\n📚 Kurs: ${b.course}\n👤 Ism: ${b.name}\n📱 Telefon: ${b.phone}\n💳 Usul: ${b.method}\n💰 Narx: ${price}\n🧾 Raqam: ${b.order}\n\nTo'lov hali tasdiqlanmagan.`;
  try {
    const response = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: CHAT_ID, text }),
      signal: AbortSignal.timeout(8000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

const formatPhone = (value: string) => {
  if (!value.startsWith('+998')) return value;
  const d = value.replace(/\D/g, '').slice(3, 12);
  return ['+998', d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7)].filter(Boolean).join(' ');
};
const isPhone = (value: string) => {
  const digits = value.replace(/\D/g, '');
  return digits.startsWith('998') ? digits.length === 12 : digits.length >= 9;
};

const EASE = 'cubic-bezier(.16, 1, .3, 1)';
const payStyles = `
.y-page { background: var(--room); color: var(--ink); }
.y-star { clip-path: polygon(50% 0, 64.6% 14.6%, 85.4% 14.6%, 85.4% 35.4%, 100% 50%, 85.4% 64.6%, 85.4% 85.4%, 64.6% 85.4%, 50% 100%, 35.4% 85.4%, 14.6% 85.4%, 14.6% 64.6%, 0 50%, 14.6% 35.4%, 14.6% 14.6%, 35.4% 14.6%); }

.y-ticket { container-type: inline-size; color: var(--room); }
.y-part { background: var(--ink); padding: clamp(1.35rem, 6cqw, 2.5rem); mask-composite: intersect; }
.y-top { border-radius: 1.75rem 1.75rem 0 0; mask-image: radial-gradient(circle 15px at 0 100%, #0000 96%, #000), radial-gradient(circle 15px at 100% 100%, #0000 96%, #000); }
.y-stub { border-radius: 0 0 1.75rem 1.75rem; mask-image: radial-gradient(circle 15px at 0 0, #0000 96%, #000), radial-gradient(circle 15px at 100% 0, #0000 96%, #000); transform-origin: 0 0; transition: transform 1s ${EASE} .15s; }
.y-stub::before { content: ''; position: absolute; top: -1.5px; left: 26px; right: 26px; border-top: 3px dashed var(--room); }
.y-ticket.is-torn .y-stub { transform: translateY(16px) rotate(2.2deg); }
.y-title { font-size: min(6.5rem, calc(88cqw / (var(--len) * .58))); }
.y-phone { font-size: clamp(1rem, 5.6cqw, 1.5rem); }
.y-seal { right: clamp(1.1rem, 5cqw, 2.25rem); top: 1.4rem; width: 6rem; height: 6rem; }
@media (min-width: 640px) { .y-seal { top: auto; bottom: 2.25rem; width: 11rem; height: 11rem; } }
.y-blank { display: block; height: 1.5em; border-bottom: 2px dashed currentColor; opacity: .55; }
.y-layer { transform-box: view-box; transform-origin: 200px 200px; transition: transform 1.1s ${EASE}; }
.y-layer path { transition: d .8s ${EASE}; }

.premium .y-input:focus-visible { outline: none; border-color: #2443A8; box-shadow: 0 0 0 4px #C9D7F7; }
.y-method { transition: background-color .4s ease, border-color .4s ease, color .4s ease; }
.y-method.is-on { background: var(--room); border-color: var(--room); color: var(--ink); }
.y-mark { background: var(--ink); color: var(--room); transition: transform .5s ${EASE}; }
.y-go { background: var(--room); color: var(--ink); transition: transform .5s ${EASE}; }
.y-go:hover:not(:disabled) { transform: scale(1.025); }

@media (prefers-reduced-motion: no-preference) {
  .y-print { animation: y-print 1.5s cubic-bezier(.3, .7, .2, 1) backwards; }
  .y-stamp { animation: y-stamp .6s cubic-bezier(.6, 0, .3, 1.25) .55s backwards; }
  .y-swap { animation: y-swap .8s ${EASE} backwards; }
  .y-wait { animation: y-wait 1.1s linear infinite; }
}
@media (prefers-reduced-motion: reduce) { .y-stub, .y-layer, .y-layer path, .y-method, .y-mark, .y-go { transition: none; } }
@keyframes y-print { from { transform: translateY(calc(-100% - 80px)); } }
@keyframes y-stamp { from { opacity: 0; transform: scale(3) rotate(-50deg); } }
@keyframes y-swap { from { opacity: 0; transform: translateX(40px); } }
@keyframes y-wait { to { transform: rotate(360deg); } }
`;

const CORE = starShape(8, 74, 0.7654);

/** Muhr: ismdan chiqadigan naqsh, profildagi bilan bir xil shaklda, chipta rangida */
function Seal({ seed, typed, done, sent }: { seed: string; typed: number; done: boolean; sent: boolean }) {
  const text = seed.trim();
  const layers = useMemo(() => makeLayers(text || 'erkinov').slice(0, 6), [text]);
  const initials = text.split(/\s+/).map((word) => word[0] ?? '').slice(0, 2).join('').toUpperCase() || 'E';
  return (
    <svg viewBox="0 0 400 400" aria-hidden="true" className={`block h-full w-full overflow-visible ${done ? 'y-stamp' : ''}`}>
      {layers.map((l, i) => (
        <g key={i} className="y-layer" style={{ transform: `rotate(${(l.base + (typed * 6 + (done ? 45 : 0)) * l.turn).toFixed(1)}deg)` }}>
          <path d={l.path} fill={i % 2 ? 'var(--ink)' : 'var(--room)'} style={{ d: `path("${l.path}")` } as CSSProperties} />
        </g>
      ))}
      <path d={CORE} fill="var(--room)" />
      {sent
        ? <path d="M168 202l22 22 44-46" fill="none" stroke="var(--ink)" strokeWidth="15" />
        : <text x={CENTER} y="217" textAnchor="middle" fontSize="48" fontWeight="800" letterSpacing="-2" fill="var(--ink)">{initials}</text>}
    </svg>
  );
}

interface TicketProps {
  title: string;
  about: string;
  status: string;
  direction?: Direction;
  name: string;
  phone: string;
  rows: [string, string][];
  /** Berilsa, chipta yirtiladi va muhr uriladi */
  order?: string;
  /** So'rov yetib borgan: muhrda belgi chiqadi */
  sent?: boolean;
}

function Ticket({ title, about, status, direction, name, phone, rows, order, sent = false }: TicketProps) {
  const filled = (value: string) => value || <span className="y-blank"><span className="sr-only">kiritilmagan</span></span>;
  return (
    <section aria-label="Chiptangiz" className="y-print w-full max-w-[600px]">
      <div className={`y-ticket ${order ? 'is-torn' : ''}`}>
        <div className="y-part y-top">
          <div className="flex items-start justify-between gap-4">
            <p className="pt-1 text-lg font-semibold leading-snug sm:text-xl">{about}<br />{status}</p>
            <span className="y-star flex h-20 w-20 shrink-0 items-center justify-center sm:h-28 sm:w-28" style={{ background: 'var(--room)', color: 'var(--ink)' }}>
              {direction ? <Logo direction={direction} className="h-9 w-9 sm:h-12 sm:w-12" /> : <span aria-hidden="true" className="text-4xl font-extrabold">{title[0]}</span>}
            </span>
          </div>
          <h2 className="y-title mt-3 font-extrabold leading-[1.02] tracking-[-0.045em] sm:mt-10" style={{ '--len': Math.min(16, Math.max(6, title.length)) } as CSSProperties}>{title}</h2>
        </div>
        <div className="y-part y-stub relative">
          <dl className="grid gap-3 sm:gap-4 sm:pr-48">
            <div className="pr-24 sm:pr-0"><dt className="text-[15px]">Ism</dt><dd className="text-xl font-extrabold leading-snug [overflow-wrap:anywhere] sm:text-2xl">{filled(name)}</dd></div>
            <div className="pr-24 sm:pr-0"><dt className="text-[15px]">Telefon</dt><dd className="y-phone whitespace-nowrap font-extrabold leading-snug">{filled(phone)}</dd></div>
            <div className="flex flex-wrap gap-x-6 gap-y-3 sm:gap-x-8">
              {rows.map(([label, value]) => <div key={label}><dt className="text-[15px]">{label}</dt><dd className="text-[17px] font-bold sm:text-lg">{value}</dd></div>)}
            </div>
          </dl>
          <div className="y-seal absolute"><Seal key={order ?? 'form'} seed={name} typed={name.length + phone.length} done={Boolean(order)} sent={sent} /></div>
        </div>
      </div>
    </section>
  );
}

function TextField({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block font-semibold">{label}</label>
      {children}
      {error && <p id={`${id}-error`} className="mt-2 font-medium text-[#B02A22]">{error}</p>}
    </div>
  );
}

export function Payment() {
  const { courseId = '' } = useParams<{ courseId: string }>();
  if (!courseId) return <Navigate to="/courses" replace />;
  // Boshqa kursga o'tilganda forma yangidan boshlanadi
  return <PaymentForm key={courseId} courseId={courseId} />;
}

function PaymentForm({ courseId }: { courseId: string }) {
  const { user, enrollCourse } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone || '+998 ');
  const [method, setMethod] = useState<MethodId>('click');
  const [agreed, setAgreed] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [booking, setBooking] = useState<Booking | null>(() => readBookings()[courseId] ?? null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  const direction = DIRECTIONS.find((d) => d.id === courseId);
  const course = direction ? undefined : courses.find((c) => c.id === courseId);
  if (!direction && !course) {
    return <MessagePage title="Kurs topilmadi" text="Havola eskirgan yoki kurs olib tashlangan bo'lishi mumkin." to="/courses" action="Kurslarni ko'rish" />;
  }

  const title = direction?.name ?? course!.titleUz;
  const price = direction ? direction.price ?? null : course!.price;
  const isFree = price === 0;
  const chosen = METHODS.find((m) => m.id === method)!;
  const canPay = !isFree && price !== null && chosen.ready;
  const errors = {
    name: name.trim().length < 2 ? 'Ismingizni kiriting' : '',
    phone: isPhone(phone) ? '' : "Raqamni to'liq kiriting, masalan +998 90 123 45 67",
    agree: agreed ? '' : 'Davom etish uchun shartlarga rozilik bildiring',
  };

  const handlePhone = (value: string) => setPhone(value.length > phone.length && value.startsWith(phone) ? formatPhone(value) : value);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (processing) return;
    setSubmitted(true);
    const wrong = (['name', 'phone', 'agree'] as const).find((key) => errors[key]);
    if (wrong) {
      document.getElementById(wrong)?.focus();
      return;
    }

    setProcessing(true);
    // Tayyor bepul kurs darhol ochiladi
    if (course && isFree && user) {
      enrollCourse(course.id);
      navigate(`/course/${course.id}`);
      return;
    }

    const next: Booking = {
      order: Date.now().toString().slice(-8),
      course: title,
      name: name.trim(),
      phone,
      method: isFree ? 'bepul' : chosen.name,
      price,
      at: new Date().toISOString(),
    };
    saveBooking(courseId, next);
    next.sent = await notifyTelegram(next);
    next.redirected = canPay;
    saveBooking(courseId, next);
    if (canPay) {
      window.location.assign(checkoutUrl(method, price, next.order));
      return;
    }
    if (!alive.current) return;
    setBooking(next);
    setProcessing(false);
    window.scrollTo({ top: 0 });
    window.setTimeout(() => titleRef.current?.focus({ preventScroll: true }), 0);
  };

  const smsText = booking && `Assalomu alaykum! ${booking.course} kursiga ertaroq yozildim. Ism: ${booking.name}. Buyurtma: ${booking.order}`;
  const input = 'y-input h-14 w-full rounded-2xl border-2 bg-white px-5 text-lg transition-[border-color,box-shadow] duration-300';
  const tone = (error?: string) => (error ? 'border-[#C2342B]' : 'border-[#A9B6D3] hover:border-[#6F80AB]');

  const theme = { '--room': direction?.room ?? '#2443A8', '--ink': direction?.ink ?? '#FFFFFF' } as CSSProperties;
  const phoneTyped = phone.replace(/\D/g, '').length > 3 ? phone : '';
  const rows: [string, string][] = [
    ['Narxi', price === null ? "Tez orada e'lon qilinadi" : formatPrice(price)],
    ...(isFree ? [] : [["To'lov", booking?.method ?? chosen.name] as [string, string]]),
    ...(booking ? [['Buyurtma', booking.order] as [string, string]] : []),
  ];

  return (
    <div className="premium min-h-screen" style={{ ...theme, background: 'var(--room)' }}>
      <style>{payStyles}</style>
      <Header />
      <main className="y-page overflow-clip">
        <div className="mx-auto grid max-w-[1440px] lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[1.1fr_1fr] lg:gap-10 lg:px-10 lg:py-8 xl:gap-16">
          <div className="flex justify-center px-5 pb-12 pt-6 sm:pb-16 sm:pt-10 lg:sticky lg:top-16 lg:min-h-[calc(100svh-8rem)] lg:items-center lg:self-start lg:p-0">
            <Ticket
              title={title} direction={direction} rows={rows} order={booking?.order} sent={booking?.sent}
              about={direction?.about ?? getLevelName(course!.level)}
              status={direction ? 'Tez orada ochiladi' : course!.duration}
              name={(booking?.name ?? name).trim()} phone={booking?.phone ?? phoneTyped}
            />
          </div>

          <div className="relative flex justify-center rounded-t-[1.75rem] bg-white px-5 pb-14 pt-10 text-[#101B3F] sm:px-10 lg:items-center lg:rounded-[1.75rem] lg:py-12">
            {booking ? (
              <section className="y-swap w-full max-w-[540px]" aria-live="polite">
                <h1 ref={titleRef} tabIndex={-1} className="text-[clamp(2.4rem,4vw,3.75rem)] font-extrabold leading-[1.03] tracking-[-0.04em] outline-none">
                  {booking.sent ? "So'rovingiz yuborildi" : 'Yozilishga bir qadam qoldi'}
                </h1>
                <p className="mt-5 text-xl leading-relaxed text-[#56617F] [overflow-wrap:anywhere]">
                  {booking.sent
                    ? `${booking.name}, ${booking.phone} raqamingizga qo'ng'iroq qilib, to'lov va dars vaqtini kelishamiz.`
                    : `${booking.name}, joyingizni tasdiqlash uchun bizga SMS yuboring yoki qo'ng'iroq qiling. To'lovni ham shunda kelishamiz.`}
                </p>
                <p className="mt-6 rounded-2xl bg-[#FCE5B2] px-6 py-5 text-lg">
                  {booking.redirected
                    ? <><strong>To'lov holati hali tasdiqlanmagan.</strong> Pul yechilgan bo'lsa, qayta to'lamang, bizga qo'ng'iroq qiling.</>
                    : <><strong>To'lov hali qilinmagan.</strong> Hisobingizdan pul yechilmadi.</>}
                </p>
                <div className="mt-8 grid gap-3 sm:grid-cols-2">
                  <a href={`sms:${TEL}?body=${encodeURIComponent(smsText!)}`} className="y-go flex h-16 items-center justify-center gap-3 rounded-full px-5 text-lg font-bold"><MessageSquare aria-hidden="true" className="h-5 w-5" />SMS yuborish</a>
                  <a href={`tel:${TEL}`} className="flex h-16 items-center justify-center gap-3 rounded-full bg-[#E3EAF6] px-5 text-lg font-bold transition-colors duration-300 hover:bg-[#CBD6EA]"><Phone aria-hidden="true" className="h-5 w-5" />Qo'ng'iroq qilish</a>
                </div>
                <p className="mt-5 text-center text-2xl font-extrabold tracking-tight tabular-nums">{PHONE}</p>
                <div className="mt-7 flex flex-wrap justify-center gap-x-8 gap-y-2 text-lg font-semibold text-[#2443A8]">
                  <button type="button" onClick={() => { setBooking(null); setSubmitted(false); }} className="min-h-11 text-lg font-semibold underline underline-offset-4">Ma'lumotni o'zgartirish</button>
                  <Link to="/courses" className="flex min-h-11 items-center underline underline-offset-4">Boshqa kurslar</Link>
                </div>
              </section>
            ) : (
            <form onSubmit={handleSubmit} noValidate className="w-full max-w-[540px] space-y-7">
              <div>
                <h1 className="text-[clamp(2.4rem,4vw,3.75rem)] font-extrabold leading-[1.03] tracking-[-0.04em]">{direction ? 'Ertaroq yozilish' : isFree ? 'Kursga yozilish' : "Kurs uchun to'lov"}</h1>
                <p className="mt-3 text-lg text-[#56617F]">{direction ? "Kurs ochilishidan oldin joyingizni band qiling." : "Ma'lumotlaringizni kiriting va to'lov usulini tanlang."}</p>
              </div>

              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <TextField id="name" label="Ismingiz" error={submitted ? errors.name : ''}>
                  <input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={submitted && !!errors.name} aria-describedby="name-error" className={`${input} ${tone(submitted ? errors.name : '')}`} />
                </TextField>
                <TextField id="phone" label="Telefon raqam" error={submitted ? errors.phone : ''}>
                  <input id="phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => handlePhone(e.target.value)} aria-invalid={submitted && !!errors.phone} aria-describedby="phone-error" className={`${input} ${tone(submitted ? errors.phone : '')}`} />
                </TextField>
              </div>

              {!isFree && (
                <fieldset>
                  <legend className="mb-2 font-semibold">To'lov usuli</legend>
                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    {METHODS.map(({ id, name: label, text, icon: Icon }) => {
                      const selected = method === id;
                      return (
                        <label key={id} className={`y-method relative cursor-pointer rounded-2xl border-2 p-4 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#17A3A0] sm:p-5 ${selected ? 'is-on' : 'border-[#A9B6D3] bg-white hover:border-[#6F80AB]'}`}>
                          <input type="radio" name="method" value={id} checked={selected} onChange={() => setMethod(id)} className="sr-only" />
                          <span aria-hidden="true" className={`y-mark absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full ${selected ? '' : 'scale-0 -rotate-90'}`}><Check className="h-4 w-4" strokeWidth={3.5} /></span>
                          <Icon aria-hidden="true" className="h-9 w-9" strokeWidth={1.75} />
                          <span className="mt-5 block text-2xl sm:text-3xl font-extrabold tracking-tight">{label}</span>
                          <span className={`mt-1 block ${selected ? '' : 'text-[#56617F]'}`}>{text}</span>
                        </label>
                      );
                    })}
                  </div>
                  {!canPay && (
                    <p className="mt-4 rounded-2xl bg-[#FCE5B2] px-6 py-5 leading-relaxed">
                      <strong>Hozir pul yechilmaydi.</strong> Joyingizni band qilasiz, {price === null ? "narx e'lon qilingach" : 'keyin'} to'lovni siz bilan kelishamiz.
                    </p>
                  )}
                </fieldset>
              )}

              <div>
                <div className="flex items-start gap-3 text-lg">
                  <input id="agree" type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} aria-invalid={submitted && !agreed} aria-describedby="agree-error" className="mt-0.5 h-6 w-6 shrink-0 accent-[#2443A8]" />
                  <span><label htmlFor="agree" className="cursor-pointer text-lg font-normal">Shartlarga roziman.</label>{' '}<Link to="/terms" target="_blank" className="text-[#2443A8] underline underline-offset-4">Foydalanish shartlari</Link></span>
                </div>
                {submitted && errors.agree && <p id="agree-error" role="alert" className="ml-9 mt-1 font-medium text-[#B02A22]">{errors.agree}</p>}
              </div>

              {course && isFree && !user ? (
                <Link to="/login" className="y-go flex h-16 items-center justify-center rounded-full text-lg font-bold">Hisobga kirib yozilish</Link>
              ) : (
                <button type="submit" disabled={processing} className="y-go flex h-16 w-full items-center justify-center gap-3 rounded-full text-xl font-bold">
                  {processing && <span aria-hidden="true" className="y-star y-wait h-6 w-6" style={{ background: 'var(--ink)' }} />}
                  {processing ? 'Yuborilmoqda...' : canPay ? `${chosen.name} orqali to'lash` : isFree ? 'Kursga yozilish' : 'Joyni band qilish'}
                </button>
              )}
            </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
