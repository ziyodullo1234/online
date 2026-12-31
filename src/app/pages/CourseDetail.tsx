import { Link, useParams } from 'react-router';
import { Check, Send, Youtube } from 'lucide-react';
import { Header } from '../components/Header';
import { CourseImage } from '../components/CourseImage';
import { MessagePage } from '../components/MessagePage';
import { courses, formatNumber, formatPrice, getCategory, getCourseLink, getLevelName } from '../components/courseMeta';
import '../styles/premium.css';

export function CourseDetail() {
  const { courseId } = useParams<{ courseId: string }>();
  const course = courses.find((c) => c.id === courseId);

  if (!course) {
    return <MessagePage title="Kurs topilmadi" text="Havola eskirgan yoki kurs olib tashlangan bo'lishi mumkin." to="/courses" action="Kurslarni ko'rish" />;
  }

  const link = getCourseLink(course);
  const facts = [
    ["Yo'nalish", getCategory(course.category)?.name ?? course.category],
    ['Daraja', getLevelName(course.level)],
    ['Ustoz', course.instructor],
    ['Davomiyligi', course.duration],
    ["O'quvchilar", formatNumber(course.students)],
    ['Reyting', String(course.rating)],
  ].filter(([, value]) => value);

  return (
    <div className="premium min-h-screen">
      <Header />

      <section className="bg-[#14235C] text-white">
        <div className="mx-auto grid max-w-[1360px] items-center gap-10 px-5 py-12 sm:px-10 lg:grid-cols-2 lg:gap-16 lg:py-16">
          <div>
            <h1 className="text-4xl font-extrabold leading-[1.08] tracking-[-0.03em] md:text-6xl">{course.titleUz}</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-[#C9D5F2]">{course.descriptionUz}</p>
            <p className="mt-7 text-3xl font-extrabold">{formatPrice(course.price)}</p>
            {link ? (
              <a href={link.url} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex h-14 items-center gap-2.5 rounded-lg bg-[#F4B942] px-7 font-bold text-[#101B3F] transition-colors hover:bg-white">
                {link.kind === 'telegram' ? <Send className="h-5 w-5" /> : <Youtube className="h-5 w-5" />}
                {link.label}
              </a>
            ) : (
              <p className="mt-5 inline-block rounded-lg bg-[#2443A8] px-5 py-3.5 font-semibold">Darslar tayyorlanmoqda, tez orada qo'shiladi</p>
            )}
          </div>
          <CourseImage course={course} className="aspect-[16/10] w-full rounded-2xl" />
        </div>
      </section>

      <main className="mx-auto grid max-w-[1360px] gap-12 px-5 py-14 sm:px-10 lg:grid-cols-[1fr_340px] lg:gap-16">
        <div className="space-y-12">
          {!!course.whatWillLearn?.length && (
            <section>
              <h2 className="text-3xl font-extrabold tracking-tight">Nimani o'rganasiz</h2>
              <ul className="mt-5 grid gap-x-8 gap-y-3.5 sm:grid-cols-2">
                {course.whatWillLearn.map((item) => (
                  <li key={item} className="flex gap-3 text-lg leading-snug"><Check className="mt-0.5 h-5 w-5 shrink-0 text-[#0B7673]" strokeWidth={3} />{item}</li>
                ))}
              </ul>
            </section>
          )}
          {course.outcome && (
            <section className="rounded-2xl bg-[#FCE5B2] p-7">
              <h2 className="text-2xl font-bold">Kursni tugatgach</h2>
              <p className="mt-2 text-lg leading-relaxed">{course.outcome}</p>
            </section>
          )}
          {!!course.requirements?.length && (
            <section>
              <h2 className="text-2xl font-bold">Talablar</h2>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-lg text-[#56617F]">
                {course.requirements.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </section>
          )}
          <Link to="/courses" className="inline-block py-2 font-semibold text-[#2443A8] underline decoration-2 underline-offset-4 hover:text-[#101B3F]">Boshqa kurslarni ko'rish</Link>
        </div>

        <aside className="order-first lg:order-none">
          <h2 className="text-xl font-bold">Kurs haqida</h2>
          <dl className="mt-2 divide-y divide-[#DAE2F0]">
            {facts.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-3.5">
                <dt className="text-[#56617F]">{label}</dt>
                <dd className="text-right font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </main>
    </div>
  );
}
