import { CSSProperties, FormEvent, ReactNode, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Check, CreditCard, MessageSquare, Phone, Smartphone } from 'lucide-react';
import { Header } from '../components/Header';
import { CourseImage } from '../components/CourseImage';
import { MessagePage } from '../components/MessagePage';
import { courses, formatPrice, getLevelName } from '../components/courseMeta';
import { useAuth } from '../context/AuthContext';
import { CourseGate, DIRECTIONS, PHONE } from './Courses';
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

interface Booking { order: string; course: string; name: string; phone: string; method: string; price: number | null; at: string }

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
.premium .y-input:focus-visible { outline: none; border-color: #2443A8; box-shadow: 0 0 0 4px #C9D7F7; }
.y-method { transition: background-color .4s ease, border-color .4s ease, color .4s ease, transform .6s ${EASE}; }
.y-method:hover { transform: translateY(-4px); }
.y-mark { transition: transform .5s ${EASE}; }
@media (prefers-reduced-motion: no-preference) {
  .y-rise { animation: y-rise 1s ${EASE} backwards; }
}
@media (prefers-reduced-motion: reduce) { .y-method, .y-mark { transition: none; } }
@keyframes y-rise { from { opacity: 0; transform: translateY(32px); } }
`;
const rise = (delay: number): CSSProperties => ({ animationDelay: `${delay}s` });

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
  const [sent, setSent] = useState(false);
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
    const delivered = await notifyTelegram(next);
    if (canPay) {
      window.location.assign(checkoutUrl(method, price, next.order));
      return;
    }
    if (!alive.current) return;
    setSent(delivered);
    setBooking(next);
    setProcessing(false);
    window.scrollTo({ top: 0 });
    window.setTimeout(() => titleRef.current?.focus({ preventScroll: true }), 0);
  };

  const facts = [
    ['Kurs', direction?.about ?? getLevelName(course!.level)],
    ['Holati', direction ? 'Tez orada ochiladi' : course!.duration],
  ].filter(([, value]) => value);

  const smsText = booking && `Assalomu alaykum! ${booking.course} kursiga ertaroq yozildim. Ism: ${booking.name}. Buyurtma: ${booking.order}`;
  const input = 'y-input h-14 w-full rounded-2xl border-2 bg-white px-5 text-lg transition-[border-color,box-shadow] duration-300';
  const tone = (error?: string) => (error ? 'border-[#C2342B]' : 'border-[#A9B6D3] hover:border-[#6F80AB]');

  return (
    <div className="premium min-h-screen">
      <style>{payStyles}</style>
      <Header />
      <main className="grid lg:min-h-[calc(100vh-4rem)] lg:grid-cols-[1.25fr_1fr]">
        <aside className="overflow-clip bg-[#101B4D] text-white lg:order-2">
          <div className="mx-auto grid max-w-[600px] grid-cols-[136px_1fr] items-center gap-x-6 px-5 py-8 sm:grid-cols-[200px_1fr] sm:gap-x-10 sm:px-10 lg:sticky lg:flex lg:max-w-[460px] lg:flex-col lg:top-16 lg:min-h-[calc(100vh-4rem)] lg:items-stretch lg:justify-center lg:py-12">
            <div className="y-rise row-span-2 w-full lg:mx-auto lg:w-[240px]">
              {direction ? <CourseGate direction={direction} open={Boolean(booking) || agreed} /> : <CourseImage course={course!} className="h-36 w-full rounded-2xl lg:h-44" />}
            </div>
            <h2 className="y-rise self-end text-3xl sm:text-4xl lg:mt-6 lg:self-auto lg:text-center font-extrabold tracking-[-0.03em]" style={rise(0.1)}>{title}</h2>
            <dl className="y-rise mt-2 space-y-3 self-start lg:mt-6 lg:self-auto lg:text-lg" style={rise(0.18)}>
              {facts.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4"><dt className="hidden text-[#B9C7EE] lg:block">{label}</dt><dd className="font-semibold lg:text-right">{value}</dd></div>
              ))}
              {booking && <div className="flex flex-wrap justify-between gap-x-4"><dt className="text-[#B9C7EE]">Buyurtma raqami</dt><dd className="font-semibold tabular-nums">{booking.order}</dd></div>}
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-t-2 border-dashed border-[#3F56A8] pt-3 lg:pt-5">
                <dt>Narxi</dt>
                <dd className={`font-extrabold tracking-tight text-[#F4B942] lg:text-right ${price === null ? 'lg:text-lg' : 'text-2xl lg:text-3xl'}`}>{price === null ? "Tez orada e'lon qilinadi" : formatPrice(price)}</dd>
              </div>
            </dl>
          </div>
        </aside>

        <div className="flex justify-center px-5 py-12 sm:px-10 lg:items-center lg:py-16">
          {booking ? (
            <section className="w-full max-w-[600px]" aria-live="polite">
              <h1 ref={titleRef} tabIndex={-1} className="y-rise text-[clamp(2.6rem,5vw,4.5rem)] font-extrabold leading-[1.03] tracking-[-0.04em] outline-none">
                {sent ? "So'rovingiz yuborildi" : "Yozilishga bir qadam qoldi"}
              </h1>
              <p className="y-rise mt-5 text-xl leading-relaxed text-[#56617F]" style={rise(0.08)}>
                {sent
                  ? `${booking.name}, ${booking.phone} raqamingizga qo'ng'iroq qilib, to'lov va dars vaqtini kelishamiz.`
                  : `${booking.name}, joyingizni tasdiqlash uchun bizga SMS yuboring yoki qo'ng'iroq qiling. To'lovni ham shunda kelishamiz.`}
              </p>
              <p className="y-rise mt-6 rounded-2xl bg-[#FCE5B2] px-6 py-5 text-lg" style={rise(0.14)}><strong>To'lov hali qilinmagan.</strong> Hisobingizdan pul yechilmadi.</p>
              <div className="y-rise mt-8 flex flex-col gap-3 sm:flex-row" style={rise(0.2)}>
                <a href={`sms:${TEL}?body=${encodeURIComponent(smsText!)}`} className="flex h-16 items-center sm:flex-1 justify-center gap-3 rounded-full bg-[#2443A8] px-6 text-lg font-bold text-white transition-colors duration-300 hover:bg-[#14235C]"><MessageSquare aria-hidden="true" className="h-5 w-5" />SMS yuborish</a>
                <a href={`tel:${TEL}`} className="flex h-16 items-center sm:flex-1 justify-center gap-3 rounded-full bg-[#F4B942] px-6 text-lg font-bold transition-colors duration-300 hover:bg-[#14235C] hover:text-white"><Phone aria-hidden="true" className="h-5 w-5" />Qo'ng'iroq qilish</a>
              </div>
              <p className="y-rise mt-5 text-center text-2xl font-extrabold tracking-tight tabular-nums" style={rise(0.26)}>{PHONE}</p>
              <div className="y-rise mt-8 flex flex-wrap justify-center gap-x-8 gap-y-2 text-lg font-semibold text-[#2443A8]" style={rise(0.32)}>
                <button type="button" onClick={() => { setBooking(null); setSubmitted(false); }} className="min-h-11 underline underline-offset-4">Ma'lumotni o'zgartirish</button>
                <Link to="/courses" className="flex min-h-11 items-center underline underline-offset-4">Boshqa kurslar</Link>
              </div>
            </section>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="w-full max-w-[600px] space-y-7">
              <div className="y-rise">
                <h1 className="text-[clamp(2.6rem,5vw,4.5rem)] font-extrabold leading-[1.03] tracking-[-0.04em]">{direction ? 'Ertaroq yozilish' : isFree ? 'Kursga yozilish' : "Kurs uchun to'lov"}</h1>
                <p className="mt-3 text-lg text-[#56617F]">{direction ? "Kurs ochilishidan oldin joyingizni band qiling." : "Ma'lumotlaringizni kiriting va to'lov usulini tanlang."}</p>
              </div>

              <div className="y-rise grid gap-5 sm:grid-cols-2" style={rise(0.08)}>
                <TextField id="name" label="Ismingiz" error={submitted ? errors.name : ''}>
                  <input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={submitted && !!errors.name} aria-describedby="name-error" className={`${input} ${tone(submitted ? errors.name : '')}`} />
                </TextField>
                <TextField id="phone" label="Telefon raqam" error={submitted ? errors.phone : ''}>
                  <input id="phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => handlePhone(e.target.value)} aria-invalid={submitted && !!errors.phone} aria-describedby="phone-error" className={`${input} ${tone(submitted ? errors.phone : '')}`} />
                </TextField>
              </div>

              {!isFree && (
                <fieldset className="y-rise" style={rise(0.16)}>
                  <legend className="mb-2 font-semibold">To'lov usuli</legend>
                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    {METHODS.map(({ id, name: label, text, icon: Icon }) => {
                      const selected = method === id;
                      return (
                        <label key={id} className={`y-method relative cursor-pointer rounded-3xl border-2 p-5 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#17A3A0] sm:p-6 ${selected ? 'border-[#2443A8] bg-[#2443A8] text-white' : 'border-[#A9B6D3] bg-white'}`}>
                          <input type="radio" name="method" value={id} checked={selected} onChange={() => setMethod(id)} className="sr-only" />
                          <span aria-hidden="true" className={`y-mark absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-[#F4B942] text-[#101B3F] ${selected ? '' : 'scale-0 -rotate-90'}`}><Check className="h-4 w-4" strokeWidth={3.5} /></span>
                          <Icon aria-hidden="true" className="h-9 w-9" strokeWidth={1.75} />
                          <span className="mt-7 block text-3xl font-extrabold tracking-tight">{label}</span>
                          <span className={`mt-1 block ${selected ? 'text-[#D5DFF7]' : 'text-[#56617F]'}`}>{text}</span>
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

              <div className="y-rise" style={rise(0.24)}>
                <div className="flex items-start gap-3 text-lg">
                  <input id="agree" type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} aria-invalid={submitted && !agreed} aria-describedby="agree-error" className="mt-0.5 h-6 w-6 shrink-0 accent-[#2443A8]" />
                  <span><label htmlFor="agree" className="cursor-pointer">Shartlarga roziman.</label>{' '}<Link to="/terms" target="_blank" className="text-[#2443A8] underline underline-offset-4">Foydalanish shartlari</Link></span>
                </div>
                {submitted && errors.agree && <p id="agree-error" role="alert" className="ml-9 mt-1 font-medium text-[#B02A22]">{errors.agree}</p>}
              </div>

              {course && isFree && !user ? (
                <Link to="/login" className="flex h-16 items-center justify-center rounded-full bg-[#2443A8] text-lg font-bold text-white transition-colors duration-300 hover:bg-[#14235C]">Hisobga kirib yozilish</Link>
              ) : (
                <button type="submit" disabled={processing} className="y-rise h-16 w-full rounded-full bg-[#2443A8] text-xl font-bold text-white transition-colors duration-300 hover:bg-[#14235C] disabled:bg-[#14235C]" style={rise(0.3)}>
                  {processing ? 'Yuborilmoqda...' : canPay ? `${chosen.name} orqali to'lash` : isFree ? 'Kursga yozilish' : 'Joyni band qilish'}
                </button>
              )}
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
