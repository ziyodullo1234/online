import { CSSProperties, FormEvent, ReactNode, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { Check, CreditCard, Phone, Smartphone } from 'lucide-react';
import { Header } from '../components/Header';
import { MessagePage } from '../components/MessagePage';
import { formatPrice } from '../components/courseMeta';
import { Waiting } from '../components/Waiting';
import { CENTER, makeLayers, starShape } from '../components/rosette';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { Enrollment } from '../lib/supabase';
import { Direction, DIRECTIONS, Logo, PHONE } from './Courses';
import '../styles/premium.css';

// Click yoki Payme bilan shartnoma tuzgach, ular bergan raqamlarni shu yerga yozing.
// To'ldirilgan usul o'zi haqiqiy to'lov sahifasiga o'tkazadi. Maxfiy kalitni (secret key) bu yerga YOZMANG.
const CLICK = { serviceId: '', merchantId: '' };
const PAYME = { merchantId: '' };

const TEL = PHONE.replace(/\s/g, '');

type MethodId = 'click' | 'payme';
const METHODS = [
  { id: 'click', name: 'Click', text: 'Bank kartasi orqali', icon: CreditCard, ready: Boolean(CLICK.serviceId && CLICK.merchantId) },
  { id: 'payme', name: 'Payme', text: 'Mobil ilova orqali', icon: Smartphone, ready: Boolean(PAYME.merchantId) },
] as const;

const METHOD_NAMES: Record<Enrollment['method'], string> = { click: 'Click', payme: 'Payme', free: 'Bepul' };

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
  const { user, ready, book } = useAuth();
  const catalog = useCatalog();
  const navigate = useNavigate();
  // Yozib ulgurmagan bo'lsa, profildagi ism va raqam turadi
  const [typedName, setName] = useState<string | null>(null);
  const [typedPhone, setPhone] = useState<string | null>(null);
  const [method, setMethod] = useState<MethodId>('click');
  const [agreed, setAgreed] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [failures, setFailures] = useState(0);
  const [editing, setEditing] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);

  const direction = DIRECTIONS.find((d) => d.id === courseId);
  if (!direction) {
    return <MessagePage title="Kurs topilmadi" text="Havola eskirgan yoki kurs olib tashlangan bo'lishi mumkin." to="/courses" action="Kurslarni ko'rish" />;
  }
  if (!ready || !catalog.ready) return <Waiting />;

  const saved = user?.enrollments.find((e) => e.course_id === courseId);
  const booking = editing ? undefined : saved;
  const name = typedName ?? saved?.name ?? user?.name ?? '';
  const phone = typedPhone ?? (saved?.phone || user?.phone || '+998 ');
  const title = direction.name;
  const open = catalog.isOpen(courseId);
  const price = booking && booking.status !== 'pending' ? booking.price : catalog.course(courseId)?.price ?? null;
  const isFree = price === 0;
  const chosen = METHODS.find((m) => m.id === method)!;
  const canPay = Boolean(price) && chosen.ready;
  const payable = Boolean(booking?.price) && METHODS.some((m) => m.id === booking?.method && m.ready);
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
    const row = await book({ course: courseId, name: name.trim(), phone, method });
    setProcessing(false);
    if (!row) {
      setFailures((n) => n + 1);
      return;
    }
    setFailures(0);
    setEditing(false);
    // Summa serverdan qaytgan yozuvdan olinadi
    if (row.status === 'pending' && row.price && chosen.ready) {
      window.location.assign(checkoutUrl(method, row.price, String(row.order_no)));
      return;
    }
    if (row.status === 'active' && open) {
      navigate(`/course/${courseId}`);
      return;
    }
    window.scrollTo({ top: 0 });
    window.setTimeout(() => titleRef.current?.focus({ preventScroll: true }), 0);
  };

  const status = booking && {
    pending: { title: "So'rovingiz qabul qilindi", text: `${booking.name}, ${booking.phone} raqamingizga qo'ng'iroq qilib, to'lov va dars vaqtini kelishamiz.` },
    active: { title: open ? 'Kurs siz uchun ochiq' : 'Joyingiz band', text: open ? 'Darslarni istalgan vaqtda, istalgan qurilmadan ko\'rishingiz mumkin.' : "Birinchi dars qo'shilishi bilan kurs shu yerda va profilingizda ochiladi." },
    rejected: { title: "So'rovingiz tasdiqlanmadi", text: "Sababini bilish uchun qo'ng'iroq qiling yoki ma'lumotingizni tekshirib, qayta yuboring." },
  }[booking.status];
  const input = 'y-input h-14 w-full rounded-2xl border-2 bg-white px-5 text-lg transition-[border-color,box-shadow] duration-300';
  const tone = (error?: string) => (error ? 'border-[#C2342B]' : 'border-[#A9B6D3] hover:border-[#6F80AB]');

  const theme = { '--room': direction.room, '--ink': direction.ink } as CSSProperties;
  const phoneTyped = phone.replace(/\D/g, '').length > 3 ? phone : '';
  const rows: [string, string][] = [
    ['Narxi', price === null ? "Tez orada e'lon qilinadi" : formatPrice(price)],
    ...(isFree ? [] : [["To'lov", booking ? METHOD_NAMES[booking.method] : chosen.name] as [string, string]]),
    ...(booking ? [['Buyurtma', String(booking.order_no)] as [string, string]] : []),
  ];

  return (
    <div className="premium min-h-screen" style={{ ...theme, background: 'var(--room)' }}>
      <style>{payStyles}</style>
      <Header />
      <main className="y-page overflow-clip">
        <div className="mx-auto grid max-w-[1440px] lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[1.1fr_1fr] lg:gap-10 lg:px-10 lg:py-8 xl:gap-16">
          <div className="flex justify-center px-5 pb-12 pt-6 sm:pb-16 sm:pt-10 lg:sticky lg:top-16 lg:min-h-[calc(100svh-8rem)] lg:items-center lg:self-start lg:p-0">
            <Ticket
              title={title} direction={direction} rows={rows} order={booking && String(booking.order_no)} sent={Boolean(booking && booking.status !== 'rejected')}
              about={direction.about}
              status={open ? 'Kurs ochiq' : 'Tez orada ochiladi'}
              name={(booking?.name ?? name).trim()} phone={booking?.phone ?? phoneTyped}
            />
          </div>

          <div className="relative flex justify-center rounded-t-[1.75rem] bg-white px-5 pb-14 pt-10 text-[#101B3F] sm:px-10 lg:items-center lg:rounded-[1.75rem] lg:py-12">
            {booking ? (
              <section className="y-swap w-full max-w-[540px]" aria-live="polite">
                <h1 ref={titleRef} tabIndex={-1} className="text-[clamp(2.4rem,4vw,3.75rem)] font-extrabold leading-[1.03] tracking-[-0.04em] outline-none">{status!.title}</h1>
                <p className="mt-5 text-xl leading-relaxed text-[#56617F] [overflow-wrap:anywhere]">{status!.text}</p>
                {booking.status === 'pending' && (
                  <p className="mt-6 rounded-2xl bg-[#FCE5B2] px-6 py-5 text-lg">
                    {payable
                      ? <><strong>To'lov hali tasdiqlanmagan.</strong> Pul yechilgan bo'lsa, qayta to'lamang, bizga qo'ng'iroq qiling.</>
                      : <><strong>To'lov hali qilinmagan.</strong> Hisobingizdan pul yechilmadi.</>}
                  </p>
                )}
                <div className="mt-8 grid gap-3">
                  {booking.status === 'active' && open && <Link to={`/course/${courseId}`} className="y-go flex h-16 items-center justify-center rounded-full px-5 text-lg font-bold">Darslarni ko'rish</Link>}
                  <a href={`tel:${TEL}`} className="flex min-h-16 flex-wrap items-center justify-center gap-x-3 rounded-full bg-[#E3EAF6] px-5 py-2 text-lg font-bold transition-colors duration-300 hover:bg-[#CBD6EA]"><Phone aria-hidden="true" className="h-5 w-5" />Qo'ng'iroq qilish <span className="whitespace-nowrap font-semibold">{PHONE}</span></a>
                </div>
                <div className="mt-7 flex flex-wrap justify-center gap-x-8 gap-y-2 text-lg font-semibold text-[#2443A8]">
                  {booking.status !== 'active' && <button type="button" onClick={() => { setEditing(true); setSubmitted(false); }} className="min-h-11 text-lg font-semibold underline underline-offset-4">{booking.status === 'rejected' ? 'Qayta yuborish' : "Ma'lumotni o'zgartirish"}</button>}
                  <Link to="/courses" className="flex min-h-11 items-center underline underline-offset-4">Boshqa kurslar</Link>
                </div>
              </section>
            ) : (
            <form onSubmit={handleSubmit} noValidate className="w-full max-w-[540px] space-y-7">
              <div>
                <h1 className="text-[clamp(2.4rem,4vw,3.75rem)] font-extrabold leading-[1.03] tracking-[-0.04em]">{open ? 'Kursga yozilish' : 'Ertaroq yozilish'}</h1>
                <p className="mt-3 text-lg text-[#56617F]">{!user ? 'Joyingiz yo\'qolmasligi uchun avval hisobingizga kiring.' : open ? "Ma'lumotlaringizni tekshiring va to'lov usulini tanlang." : 'Kurs ochilishidan oldin joyingizni band qiling.'}</p>
              </div>

              {!user ? (
                <div className="grid gap-3">
                  <Link to={`/register?next=/payment/${courseId}`} className="y-go flex h-16 items-center justify-center rounded-full text-lg font-bold">Hisob ochish</Link>
                  <Link to={`/login?next=/payment/${courseId}`} className="flex h-16 items-center justify-center rounded-full bg-[#E3EAF6] text-lg font-bold transition-colors duration-300 hover:bg-[#CBD6EA]">Hisobim bor, kirish</Link>
                  <p className="mt-3 text-center text-lg text-[#56617F]">Savolingiz bormi? <a href={`tel:${TEL}`} className="whitespace-nowrap font-semibold text-[#2443A8] underline underline-offset-4">{PHONE}</a></p>
                </div>
              ) : <>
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

              {failures > 0 && <p key={failures} role="alert" className="rounded-2xl bg-[#FBE4E1] px-5 py-4 font-medium text-[#8F1F18]">So'rov yuborilmadi. Internetni tekshirib, qayta bosing yoki {PHONE} raqamiga qo'ng'iroq qiling.</p>}
              <button type="submit" disabled={processing} className="y-go flex h-16 w-full items-center justify-center gap-3 rounded-full text-xl font-bold">
                {processing && <span aria-hidden="true" className="y-star y-wait h-6 w-6" style={{ background: 'var(--ink)' }} />}
                {processing ? 'Yuborilmoqda...' : canPay ? `${chosen.name} orqali to'lash` : isFree ? 'Kursga yozilish' : 'Joyni band qilish'}
              </button>
              </>}
            </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
