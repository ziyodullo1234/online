import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Header } from '../components/Header';
import '../styles/premium.css';

const UPDATED = '2027-yil 1-yanvar';

// O'quv markazi aloqa ma'lumotlari. To'ldirsangiz, sahifa oxirida "Bog'lanish" bo'limi chiqadi.
const CONTACT = {
  telegram: '', // masalan: '@markaz_nomi'
  phone: '', // masalan: '+998 90 123 45 67'
  email: '',
};

interface Section { id: string; title: string; text: string[]; list?: string[] }

const TERMS: Section[] = [
  {
    id: 'umumiy',
    title: 'Umumiy qoida',
    text: ["Bu shartlar Erkinov o'quv markazi saytidan foydalanish tartibini belgilaydi. Ro'yxatdan o'tsangiz, shu shartlarga rozi bo'lasiz. Rozi bo'lmasangiz, ro'yxatdan o'tmang."],
  },
  {
    id: 'hisob',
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
    title: 'Kurslar va darslar',
    text: [
      "Darslar onlayn o'tiladi. Ayrim darslar YouTube yoki Telegram'da ochiladi, u yerda shu xizmatlarning o'z qoidalari ham amal qiladi.",
      "Kurslar yangilanib turadi: yangi darslar qo'shilishi, eskilari o'zgarishi mumkin. \"Tez orada\" deb yozilgan yo'nalishlar hali ochilmagan.",
    ],
  },
  {
    id: 'tolov',
    title: "To'lov va pulni qaytarish",
    text: [
      "Kurs narxi uning sahifasida yozilgan. Bepul kurslar uchun to'lov olinmaydi.",
      "Pullik kurs sizga to'g'ri kelmasa, to'lagan kuningizdan boshlab 7 kun ichida pulni qaytarishni so'rashingiz mumkin.",
      "Hozir saytdagi to'lov sinov rejimida ishlaydi: hisobingizdan pul yechilmaydi va karta ma'lumotlari so'ralmaydi.",
    ],
  },
  {
    id: 'sertifikat',
    title: 'Sertifikat',
    text: ["Sertifikat kursdagi hamma darsni tugatgan o'quvchiga beriladi. Hisobingizdan boshqa odam foydalanib olgan sertifikat bekor qilinishi mumkin."],
  },
  {
    id: 'mumkin-emas',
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
    title: "Shartlar o'zgarsa",
    text: ["Shartlarni yangilasak, yangi matn shu sahifada chiqadi va tepadagi sana o'zgaradi."],
  },
];

const PRIVACY: Section[] = [
  {
    id: 'malumotlar',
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
    title: 'Nima uchun kerak',
    text: ["Bu ma'lumotlar quyidagilar uchun ishlatiladi:"],
    list: [
      'hisobingizga kirishingiz uchun;',
      "o'qish natijangizni ko'rsatish va sertifikatga ismingizni yozish uchun;",
      "o'quv markazi siz bilan kurs bo'yicha bog'lanishi uchun.",
    ],
  },
  {
    id: 'saqlash',
    title: 'Qayerda saqlanadi',
    text: [
      "Hisobingiz, kursga arizalaringiz va o'qish natijalaringiz Supabase xizmatidagi bazamizda saqlanadi, shuning uchun istalgan qurilmadan kira olasiz. Parolingiz u yerda shifrlangan holda turadi, uni biz ham ko'ra olmaymiz. O'yin rekordlaringiz ham hisobingizda turadi. Hisobsiz o'ynasangiz, ular faqat siz foydalanayotgan brauzerda saqlanadi.",
      "Umumiy kompyuterda ishlatgan bo'lsangiz, oxirida hisobdan chiqing. Boshqa saytlarda ishlatadigan parolingizni bu yerda takrorlamang.",
    ],
  },
  {
    id: 'kimga',
    title: 'Kimlarga yuboriladi',
    text: [
      "Ismingiz, emailingiz, telefon raqamingiz, arizalaringiz va o'qish natijalaringizni o'quv markazi adminlari ko'radi. Parolingizni ko'rmaydi.",
      "Ma'lumotlaringizni sotmaymiz va reklama uchun boshqalarga bermaymiz.",
    ],
  },
  {
    id: 'tashqi',
    title: 'Tashqi xizmatlar',
    text: ["Sayt shrifti Google serveridan yuklanadi, bunda Google IP manzilingizni ko'radi. Dars videolari YouTube orqali ko'rsatiladi, ularga YouTube'ning maxfiylik qoidalari amal qiladi.", "Kirish va ro'yxatdan o'tishda robotlarni to'xtatish uchun Cloudflare Turnstile ishlaydi. U IP manzilingiz va brauzeringiz haqidagi texnik ma'lumotni tekshiradi."],
  },
  {
    id: 'ochirish',
    title: "Ma'lumotni o'chirish",
    text: [
      "Brauzer sozlamalaridan shu saytning ma'lumotlarini tozalasangiz, hisobsiz qo'yilgan o'yin rekordlaringiz o'chadi va hisobingizga qayta kirishingiz kerak bo'ladi.",
      "Hisobingiz va undagi hamma ma'lumotni butunlay o'chirish uchun o'quv markaziga murojaat qiling.",
    ],
  },
  {
    id: 'yangilanish',
    title: "Siyosat o'zgarsa",
    text: ["Ma'lumotlardan foydalanish tartibi o'zgarsa, shu sahifani yangilaymiz va tepadagi sanani o'zgartiramiz."],
  },
];

const EASE = 'cubic-bezier(.16, 1, .3, 1)';
const STAR = `polygon(${Array.from({ length: 16 }, (_, i) => {
  const r = i % 2 ? 38.27 : 50;
  return `${(50 + r * Math.cos((i * Math.PI) / 8)).toFixed(2)}% ${(50 + r * Math.sin((i * Math.PI) / 8)).toFixed(2)}%`;
}).join(',')})`;

const legalStyles = `
.l-star { clip-path: ${STAR}; transition: transform .7s ${EASE}, background-color .3s ease; }
.l-link[aria-current] .l-star { background: #F4B942; transform: rotate(180deg) scale(1.5); }
.l-tab { clip-path: url(#l-tab-shape); transition: background-color .4s ease, color .4s ease; }
@media (prefers-reduced-motion: no-preference) {
  html:has(.l-page) { scroll-behavior: smooth; }
  .l-word { display: inline-block; overflow: hidden; vertical-align: top; padding-bottom: .18em; margin-bottom: -.18em; }
  .l-word > span { display: inline-block; animation: l-word 1.1s ${EASE} backwards; }
  .l-fade { animation: l-fade .9s ${EASE} .3s backwards; }
}
@media (prefers-reduced-motion: reduce) { .l-star, .l-tab { transition: none; } }
@keyframes l-word { from { transform: translateY(115%) rotate(3deg); } }
@keyframes l-fade { from { opacity: 0; transform: translateY(24px); } }
`;

const TABS = [
  { to: '/terms', label: 'Foydalanish shartlari' },
  { to: '/privacy', label: 'Maxfiylik siyosati' },
];

function LegalPage({ path, title, intro, sections }: { path: string; title: string; intro: string; sections: Section[] }) {
  const [active, setActive] = useState(sections[0].id);

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [path]);

  // O'qilayotgan bo'lim mundarijada belgilanadi
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => { if (entry.isIntersecting) setActive(entry.target.id); }),
      { rootMargin: '-20% 0px -70% 0px' },
    );
    sections.forEach((s) => { const el = document.getElementById(s.id); if (el) observer.observe(el); });
    return () => observer.disconnect();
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

      <section className="bg-[#101B4D] text-white">
        <svg width="0" height="0" className="absolute" aria-hidden="true">
          <clipPath id="l-tab-shape" clipPathUnits="objectBoundingBox">
            <path d="M0 1V.5C0 .26 .3 .2 .5 0C.7 .2 1 .26 1 .5V1Z" />
          </clipPath>
        </svg>
        <div className="mx-auto max-w-[1160px] px-5 pt-12 sm:px-10 md:pt-20">
          <h1 className="text-[clamp(2.5rem,6.4vw,5.5rem)] font-extrabold leading-[1.03] tracking-[-0.04em]">
            {title.split(' ').map((word, i) => (
              <span key={word}><span className="l-word"><span style={{ animationDelay: `${0.06 + i * 0.1}s` }}>{word}</span></span>{' '}</span>
            ))}
          </h1>
          <div className="l-fade">
            <p className="mt-5 max-w-2xl text-xl leading-relaxed text-[#D5DFF7]">{intro}</p>
            <p className="mt-3 text-[#C9D5F2]">Oxirgi yangilanish: {UPDATED}</p>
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
        <nav aria-label="Mundarija" className="hidden self-start lg:sticky lg:top-24 lg:block">
          {sections.map((s) => (
            <a key={s.id} href={`#${s.id}`} aria-current={active === s.id ? 'true' : undefined} className={`l-link flex min-h-11 items-center gap-4 rounded-lg py-1.5 font-semibold transition-colors duration-300 hover:text-[#2443A8] ${active === s.id ? 'text-[#101B3F]' : 'text-[#56617F]'}`}>
              <span aria-hidden="true" className="l-star h-3 w-3 shrink-0 bg-[#A9B8D6]" />
              {s.title}
            </a>
          ))}
        </nav>

        <div className="l-fade min-w-0 max-w-[68ch] space-y-12">
          {sections.map((s) => (
            <section key={s.id} id={s.id} className="scroll-mt-24">
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{s.title}</h2>
              {s.text.map((t) => <p key={t} className="mt-3 text-lg leading-relaxed text-[#36415F]">{t}</p>)}
              {s.list && (
                <ul className="mt-4 space-y-3">
                  {s.list.map((item) => (
                    <li key={item} className="flex gap-4 text-lg leading-relaxed text-[#36415F]">
                      <span aria-hidden="true" className="l-star mt-2 h-3.5 w-3.5 shrink-0 bg-[#17A3A0]" />
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
          {contacts.length > 0 && (
            <section className="rounded-2xl bg-[#FCE5B2] p-7">
              <h2 className="text-2xl font-extrabold tracking-tight">Bog'lanish</h2>
              {contacts.map((c) => (
                <p key={c.label} className="mt-3 text-lg">{c.label}: <a href={c.href} className="font-bold underline underline-offset-4">{c.value}</a></p>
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
  return <LegalPage key="privacy" path="/privacy" title="Maxfiylik siyosati" intro="Qanday ma'lumot olamiz, u qayerda saqlanadi va kimga yuboriladi." sections={PRIVACY} />;
}
