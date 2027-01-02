import { CSSProperties, ReactNode, useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  Award, BookOpen, CircleAlert, CreditCard, Database, Eye, FileText, Globe, KeyRound, ListChecks, LockKeyhole, LucideIcon,
  Mail, Phone, RefreshCw, ScrollText, Target, Trash2, Trophy, UserRound,
} from 'lucide-react';
import { Header } from '../components/Header';
import { PHONE, tiles } from './Courses';
import '../styles/premium.css';

const UPDATED = '2027-yil 1-yanvar';

// O'quv markazi aloqa ma'lumotlari. To'ldirsangiz, sahifa oxirida "Bog'lanish" bo'limi chiqadi.
const CONTACT = {
  telegram: '', // masalan: '@markaz_nomi'
  phone: PHONE,
  email: '',
};

interface Section { id: string; title: string; icon: LucideIcon; text: string[]; list?: string[]; pledge?: string }

const TERMS: Section[] = [
  {
    id: 'umumiy',
    icon: ScrollText,
    title: 'Umumiy qoida',
    text: ["Bu shartlar Erkinov o'quv markazi saytidan foydalanish tartibini belgilaydi. Ro'yxatdan o'tsangiz, shu shartlarga rozi bo'lasiz. Rozi bo'lmasangiz, ro'yxatdan o'tmang."],
  },
  {
    id: 'hisob',
    icon: UserRound,
    title: 'Hisobingiz',
    text: ["Kursga yozilish va natijalarni saqlash uchun hisob ochiladi."],
    list: [
      "Ism, email va telefon raqamingizni to'g'ri yozing. Sertifikatga hisobingizdagi ism chiqadi.",
      'Parolingizni hech kimga bermang.',
      'Bitta hisobdan bir kishi foydalanadi.',
    ],
  },
  {
    id: 'kurslar',
    icon: BookOpen,
    title: 'Kurslar va darslar',
    text: [
      "Darslar onlayn o'tiladi. Ayrim darslar YouTube yoki Telegram'da ochiladi, u yerda shu xizmatlarning o'z qoidalari ham amal qiladi.",
      "Kurslar yangilanib turadi: yangi darslar qo'shilishi, eskilari o'zgarishi mumkin. Yopiq kurs to'lov tasdiqlangach ochiladi.",
    ],
  },
  {
    id: 'tolov',
    icon: CreditCard,
    title: "To'lov va pulni qaytarish",
    text: [
      "Kurs narxi uning sahifasida yozilgan. Bepul kurslar uchun to'lov olinmaydi.",
      "Pullik kurs sizga to'g'ri kelmasa, to'lagan kuningizdan boshlab 7 kun ichida pulni qaytarishni so'rashingiz mumkin.",
      "Joyingizni band qilgach, kurs pulini saytda ko'rsatilgan kartaga o'tkazasiz. Sayt sizning kartangiz ma'lumotlarini so'ramaydi va hisobingizdan o'zi pul yechmaydi.",
    ],
  },
  {
    id: 'sertifikat',
    icon: Award,
    title: 'Sertifikat',
    text: ["Sertifikat kursdagi hamma darsni tugatgan o'quvchiga beriladi. Hisobingizdan boshqa odam foydalanib olgan sertifikat bekor qilinishi mumkin."],
  },
  {
    id: 'mumkin-emas',
    icon: CircleAlert,
    title: 'Nimalar mumkin emas',
    text: ['Saytdan foydalanganda quyidagilar taqiqlanadi:'],
    list: [
      "dars materiallarini ruxsatsiz ko'chirib tarqatish yoki sotish;",
      "boshqa odamning hisobiga kirishga urinish;",
      "sharhlarda haqorat, reklama yoki yolg'on ma'lumot yozish;",
      "saytning ishlashiga xalaqit berish.",
    ],
  },
  {
    id: 'ozgarish',
    icon: RefreshCw,
    title: "Shartlar o'zgarsa",
    text: ["Shartlarni yangilasak, yangi matn shu sahifada chiqadi va tepadagi sana o'zgaradi."],
  },
];

const PRIVACY: Section[] = [
  {
    id: 'malumotlar',
    icon: ListChecks,
    title: "Qanday ma'lumot olamiz",
    text: ["Faqat o'zingiz yozgan va o'qish davomida paydo bo'lgan ma'lumotlardan foydalanamiz:"],
    list: [
      'ism, email, telefon raqam va parol;',
      "yozilgan kurslaringiz, tugatgan darslaringiz va sertifikatlaringiz;",
      "aqliy o'yinlardagi rekordlaringiz.",
    ],
  },
  {
    id: 'maqsad',
    icon: Target,
    title: 'Nima uchun kerak',
    text: ["Bu ma'lumotlar quyidagilar uchun ishlatiladi:"],
    list: [
      'hisobingizga kirishingiz uchun;',
      "o'qish natijangizni ko'rsatish va sertifikatga ismingizni yozish uchun;",
      "o'quvchilar reytingini tuzish uchun;",
      "o'quv markazi siz bilan kurs bo'yicha bog'lanishi uchun.",
    ],
  },
  {
    id: 'saqlash',
    icon: Database,
    title: 'Qayerda saqlanadi',
    text: [
      "Hisobingiz, kursga arizalaringiz va o'qish natijalaringiz Supabase xizmatidagi bazamizda saqlanadi, shuning uchun istalgan qurilmadan kira olasiz. Parolingiz u yerda shifrlangan holda turadi, uni biz ham ko'ra olmaymiz. O'yin rekordlaringiz ham hisobingizda turadi. Hisobsiz o'ynasangiz, ular faqat siz foydalanayotgan brauzerda saqlanadi.",
      "Umumiy kompyuterda ishlatgan bo'lsangiz, oxirida hisobdan chiqing. Boshqa saytlarda ishlatadigan parolingizni bu yerda takrorlamang.",
    ],
  },
  {
    id: 'kimga',
    icon: Eye,
    title: 'Kimlarga yuboriladi',
    text: [
      "Ismingiz, emailingiz, telefon raqamingiz, arizalaringiz va o'qish natijalaringizni o'quv markazi adminlari ko'radi. Parolingizni ko'rmaydi.",
      "Saytga kirgan boshqa o'quvchilar profildagi reytingda qisqa ismingizni (masalan, Dilnoza K.), o'rningizni, kurslaringiz va tugatgan darslaringiz sonini ko'radi. Qaysi kurslarda o'qishingiz, to'liq ismingiz, telefoningiz va emailingiz ularga ko'rinmaydi. Reytingda turishni xohlamasangiz, bizga yozing, sizni undan olib tashlaymiz.",
    ],
    pledge: "Ma'lumotlaringizni sotmaymiz va reklama uchun boshqalarga bermaymiz.",
  },
  {
    id: 'tashqi',
    icon: Globe,
    title: 'Tashqi xizmatlar',
    text: ["Sayt shrifti Google serveridan yuklanadi, bunda Google IP manzilingizni ko'radi. Dars videolari YouTube orqali ko'rsatiladi, ularga YouTube'ning maxfiylik qoidalari amal qiladi."],
  },
  {
    id: 'ochirish',
    icon: Trash2,
    title: "Ma'lumotni o'chirish",
    text: [
      "Brauzer sozlamalaridan shu saytning ma'lumotlarini tozalasangiz, hisobsiz qo'yilgan o'yin rekordlaringiz o'chadi va hisobingizga qayta kirishingiz kerak bo'ladi.",
      "Hisobingiz va undagi hamma ma'lumotni butunlay o'chirish uchun o'quv markaziga murojaat qiling.",
    ],
  },
  {
    id: 'yangilanish',
    icon: RefreshCw,
    title: "Siyosat o'zgarsa",
    text: ["Ma'lumotlardan foydalanish tartibi o'zgarsa, shu sahifani yangilaymiz va tepadagi sanani o'zgartiramiz."],
  },
];

const EASE = 'cubic-bezier(.16, 1, .3, 1)';
const STAR = `polygon(${Array.from({ length: 16 }, (_, i) => {
  const r = i % 2 ? 38.27 : 50;
  return `${(50 + r * Math.cos((i * Math.PI) / 8)).toFixed(2)}% ${(50 + r * Math.sin((i * Math.PI) / 8)).toFixed(2)}%`;
}).join(',')})`;

const NIGHT = tiles('#14215A', '#101B4D');

const legalStyles = `
.l-star { clip-path: ${STAR}; transition: transform .7s ${EASE}, background-color .3s ease; }
.l-link[aria-current] .l-star { background: #F4B942; transform: rotate(180deg) scale(1.5); }
/* Mundarijadagi ip: o'qilgan joygacha to'ladi */
.l-thread { transform-origin: top; transform: scaleY(var(--read)); transition: transform .9s ${EASE}; }
/* Bo'lim belgisi: o'qilayotgani yonadi */
.l-mark { position: relative; display: flex; align-items: center; justify-content: center; color: #2443A8; transition: color .4s ease; }
.l-mark::before { content: ''; position: absolute; inset: 0; clip-path: ${STAR}; background: #D9E3F8; transition: transform 1s ${EASE}, background-color .4s ease; }
.l-mark > svg { position: relative; }
.is-read .l-mark { color: #101B3F; }
.is-read .l-mark::before { background: #F4B942; transform: rotate(90deg); }
/* Koshin ikki yuzli: biri ma'lumot, biri qulf */
.l-tile { perspective: 700px; }
.l-flip { position: relative; display: block; aspect-ratio: 1; transform-style: preserve-3d; transition: transform .9s ${EASE} calc(var(--n) * 55ms); }
.l-tile.is-locked .l-flip { transform: rotateY(180deg); }
.l-face { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; backface-visibility: hidden; -webkit-backface-visibility: hidden; clip-path: ${STAR}; }
.l-face.is-back { transform: rotateY(180deg); }
.l-name { transition: color .5s ease calc(var(--n) * 55ms + .2s); }
.l-viewer { transition: background-color .3s ease, color .3s ease; }
.l-tab { clip-path: url(#l-tab-shape); transition: background-color .4s ease, color .4s ease; }
@media (prefers-reduced-motion: no-preference) {
  html:has(.l-page) { scroll-behavior: smooth; }
  .l-word { display: inline-block; overflow: hidden; vertical-align: top; padding-bottom: .18em; margin-bottom: -.18em; }
  .l-word > span { display: inline-block; animation: l-word 1.1s ${EASE} backwards; }
  .l-tile { animation: l-set 1s ${EASE} calc(.35s + var(--n) * 60ms) backwards; }
  .l-fade { animation: l-fade .9s ${EASE} .3s backwards; }
}
@media (prefers-reduced-motion: reduce) { .l-star, .l-tab, .l-thread, .l-mark, .l-mark::before, .l-flip, .l-name, .l-viewer { transition: none; } }
@keyframes l-word { from { transform: translateY(115%) rotate(3deg); } }
@keyframes l-set { from { opacity: 0; transform: scale(.3) rotate(-90deg); } }
@keyframes l-fade { from { opacity: 0; transform: translateY(24px); } }
`;

const TABS = [
  { to: '/terms', label: 'Foydalanish shartlari' },
  { to: '/privacy', label: 'Maxfiylik siyosati' },
];

/* ---------- Kim nimani ko'radi ---------- */

// Bazadagi ruxsatlar bilan bir xil bo'lsin: u yerda o'zgarsa, bu yerda ham o'zgartiring
const DATA: { name: string; icon: LucideIcon; color: string; ink: string }[] = [
  { name: 'Ism', icon: UserRound, color: '#F4B942', ink: '#101B3F' },
  { name: 'Email', icon: Mail, color: '#8FB0FF', ink: '#101B3F' },
  { name: 'Telefon', icon: Phone, color: '#1FB5B0', ink: '#101B3F' },
  { name: 'Parol', icon: KeyRound, color: '#FFFFFF', ink: '#101B3F' },
  { name: 'Arizalar', icon: FileText, color: '#FFFFFF', ink: '#101B3F' },
  { name: 'Darslar', icon: BookOpen, color: '#FF8F6B', ink: '#101B3F' },
  { name: 'Sertifikat', icon: Award, color: '#F4B942', ink: '#101B3F' },
  { name: 'Rekordlar', icon: Trophy, color: '#C9D8FB', ink: '#101B3F' },
];
const VIEWERS = [
  { name: 'Siz', hidden: ['Parol'], note: "Hisobingizga kirib, hammasini ko'rasiz. Parol sizga ham ko'rsatilmaydi, uni faqat almashtirish mumkin." },
  { name: 'Admin', hidden: ['Parol', 'Rekordlar'], note: "Admin panelda kursga oid ma'lumotlaringiz ko'rinadi. Parolingiz ko'rinmaydi." },
  { name: "Boshqa o'quvchilar", hidden: DATA.map((d) => d.name).filter((n) => n !== 'Ism' && n !== 'Darslar'), note: "Reytingda qisqa ismingiz, masalan Dilnoza K., hamda kurslaringiz va tugatgan darslaringiz soni ko'rinadi. Qolgani yopiq." },
];

function WhoSees() {
  const [viewer, setViewer] = useState(VIEWERS[0]);
  return (
    <section aria-labelledby="who-sees" className="mx-auto w-full max-w-[520px] lg:mx-0">
      <h2 id="who-sees" className="l-fade text-2xl font-extrabold tracking-tight sm:text-3xl">Kim nimani ko'radi</h2>
      <div role="group" aria-labelledby="who-sees" className="l-fade mt-4 flex flex-wrap gap-2">
        {VIEWERS.map((v) => (
          <button key={v.name} type="button" aria-pressed={v === viewer} onClick={() => setViewer(v)} className={`l-viewer min-h-11 rounded-full px-4 font-bold sm:px-5 ${v === viewer ? 'bg-[#F4B942] text-[#101B3F]' : 'bg-[#2443A8] text-white hover:bg-[#3158CC]'}`}>{v.name}</button>
        ))}
      </div>
      <ul className="mt-6 grid grid-cols-4 gap-x-2 gap-y-4 sm:gap-x-4">
        {DATA.map((d, i) => {
          const locked = viewer.hidden.includes(d.name);
          return (
            <li key={d.name} className={`l-tile text-center ${locked ? 'is-locked' : ''}`} style={{ '--n': i } as CSSProperties}>
              <span aria-hidden="true" className="l-flip">
                <span className="l-face" style={{ background: d.color, color: d.ink }}><d.icon className="h-[32%] w-[32%]" strokeWidth={2.2} /></span>
                <span className="l-face is-back bg-[#2A3F92] text-[#D5DFF7]"><LockKeyhole className="h-[30%] w-[30%]" strokeWidth={2.2} /></span>
              </span>
              <span className={`l-name mt-2 block text-[clamp(.8125rem,3.6vw,1.0625rem)] font-bold leading-tight ${locked ? 'text-[#AEBFE8]' : 'text-white'}`}>{d.name}<span className="sr-only">: {locked ? "ko'rinmaydi" : "ko'rinadi"}</span></span>
            </li>
          );
        })}
      </ul>
      <p aria-live="polite" className="l-fade mt-5 min-h-[5.25rem] text-lg leading-relaxed text-[#D5DFF7] sm:min-h-14">{viewer.note}</p>
    </section>
  );
}

/* ---------- Sahifa ---------- */

function LegalPage({ path, title, intro, sections, aside }: { path: string; title: string; intro: string; sections: Section[]; aside?: ReactNode }) {
  const [active, setActive] = useState(sections[0].id);

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [path]);

  // O'qilayotgan bo'lim mundarijada belgilanadi
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => { if (entry.isIntersecting) setActive(entry.target.id); }),
      { rootMargin: '-20% 0px -70% 0px' },
    );
    sections.forEach((s) => { const el = document.getElementById(s.id); if (el) observer.observe(el); });
    // Oxirgi bo'lim ekran tepasigacha chiqolmaydi: sahifa tugasa, o'sha belgilanadi
    const onScroll = () => {
      if (window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) setActive(sections[sections.length - 1].id);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { observer.disconnect(); window.removeEventListener('scroll', onScroll); };
  }, [sections]);

  const contacts = [
    CONTACT.telegram && { label: 'Telegram', value: CONTACT.telegram, href: `https://t.me/${CONTACT.telegram.replace('@', '')}` },
    CONTACT.phone && { label: 'Telefon', value: CONTACT.phone, href: `tel:${CONTACT.phone.replace(/[^+\d]/g, '')}` },
    CONTACT.email && { label: 'Email', value: CONTACT.email, href: `mailto:${CONTACT.email}` },
  ].filter((c) => !!c);

  return (
    <div className="premium l-page min-h-screen">
      <style>{legalStyles}</style>
      <Header />

      <section className="overflow-hidden bg-[#101B4D] text-white" style={{ backgroundImage: NIGHT, backgroundSize: '120px', backgroundPosition: 'center top' }}>
        <svg width="0" height="0" className="absolute" aria-hidden="true">
          <clipPath id="l-tab-shape" clipPathUnits="objectBoundingBox">
            <path d="M0 1V.5C0 .26 .3 .2 .5 0C.7 .2 1 .26 1 .5V1Z" />
          </clipPath>
        </svg>
        <div className="mx-auto max-w-[1160px] px-5 pt-12 sm:px-10 md:pt-16">
          <div className={aside ? 'grid items-center gap-12 lg:grid-cols-[1fr_minmax(0,500px)] lg:gap-16' : 'md:pt-4'}>
            <div>
              <h1 className={`font-extrabold leading-[1.03] tracking-[-0.04em] ${aside ? 'text-[clamp(2.75rem,6.4vw,5.75rem)]' : 'text-[clamp(2.5rem,6.4vw,5.5rem)]'}`}>
                {title.split(' ').map((word, i) => (
                  <span key={word}><span className="l-word"><span style={{ animationDelay: `${0.06 + i * 0.1}s` }}>{word}</span></span>{' '}</span>
                ))}
              </h1>
              <div className="l-fade">
                <p className="mt-5 max-w-2xl text-xl leading-relaxed text-[#D5DFF7]">{intro}</p>
                <p className="mt-3 text-[#C9D5F2]">Oxirgi yangilanish: {UPDATED}</p>
              </div>
            </div>
            {aside}
          </div>
          <div className="l-fade">
            <nav aria-label="Hujjatlar" className="mt-10 flex gap-2">
              {TABS.map((t) => (
                <Link key={t.to} to={t.to} replace aria-current={t.to === path ? 'page' : undefined} className={`l-tab flex h-[76px] flex-1 items-center justify-center px-3 pt-5 text-center font-bold leading-tight sm:flex-none sm:px-10 sm:text-lg ${t.to === path ? 'bg-[#F4F7FB] text-[#101B3F]' : 'bg-[#2443A8] text-white hover:bg-[#3158CC]'}`}>
                  {t.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </section>

      <main className="mx-auto grid max-w-[1160px] gap-12 px-5 py-14 sm:px-10 lg:grid-cols-[270px_1fr] lg:gap-20 lg:py-20">
        <nav aria-label="Mundarija" className="relative hidden self-start lg:sticky lg:top-24 lg:block">
          <span aria-hidden="true" className="absolute bottom-[22px] left-[5px] top-[22px] w-0.5 bg-[#D3DEF3]"><span className="l-thread block h-full bg-[#F4B942]" style={{ '--read': sections.findIndex((s) => s.id === active) / (sections.length - 1) } as CSSProperties} /></span>
          {sections.map((s) => (
            <a key={s.id} href={`#${s.id}`} aria-current={active === s.id ? 'true' : undefined} className={`l-link relative flex min-h-11 items-center gap-4 rounded-lg py-1.5 font-semibold transition-colors duration-300 hover:text-[#2443A8] ${active === s.id ? 'text-[#101B3F]' : 'text-[#56617F]'}`}>
              <span aria-hidden="true" className="l-star h-3 w-3 shrink-0 bg-[#A9B8D6]" />
              {s.title}
            </a>
          ))}
        </nav>

        <div className="l-fade min-w-0 max-w-[72ch] space-y-14 lg:space-y-16">
          {sections.map((s) => (
            <section key={s.id} id={s.id} className={`scroll-mt-24 sm:grid sm:grid-cols-[4rem_1fr] sm:gap-x-6 ${active === s.id ? 'is-read' : ''}`}>
              <span aria-hidden="true" className="l-mark mb-4 h-14 w-14 sm:mb-0 sm:h-16 sm:w-16"><s.icon className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={2.2} /></span>
              <div className="sm:pt-3">
                <h2 className="text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-4xl">{s.title}</h2>
                {s.text.map((t) => <p key={t} className="mt-4 text-lg leading-relaxed text-[#36415F]">{t}</p>)}
                {s.list && (
                  <ul className="mt-5 space-y-3">
                    {s.list.map((item) => (
                      <li key={item} className="flex gap-4 text-lg leading-relaxed text-[#36415F]">
                        <span aria-hidden="true" className="l-star mt-2 h-3.5 w-3.5 shrink-0 bg-[#17A3A0]" />
                        {item}
                      </li>
                    ))}
                  </ul>
                )}
                {s.pledge && <p className="mt-7 rounded-2xl bg-[#F4B942] p-6 text-2xl font-extrabold leading-snug tracking-tight text-[#101B3F] sm:p-8 sm:text-3xl">{s.pledge}</p>}
              </div>
            </section>
          ))}
          {contacts.length > 0 && (
            <section className="rounded-2xl bg-[#101B4D] p-7 text-white sm:p-9">
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Savolingiz bo'lsa</h2>
              {contacts.map((c) => (
                <p key={c.label} className="mt-3 text-lg text-[#D5DFF7]">{c.label}: <a href={c.href} className="inline-block whitespace-nowrap py-1.5 text-xl font-bold text-white underline decoration-[#F4B942] decoration-2 underline-offset-4">{c.value}</a></p>
              ))}
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

export function Terms() {
  return <LegalPage key="terms" path="/terms" title="Foydalanish shartlari" intro="Saytda o'qish, kursga yozilish, to'lov va sertifikat qoidalari." sections={TERMS} />;
}

export function Privacy() {
  return <LegalPage key="privacy" path="/privacy" title="Maxfiylik siyosati" intro="Qanday ma'lumot olamiz, u qayerda saqlanadi va kimga yuboriladi." sections={PRIVACY} aside={<WhoSees />} />;
}
