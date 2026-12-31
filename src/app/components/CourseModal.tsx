import { useEffect, useRef } from 'react';
import { Check, Send, X, Youtube } from 'lucide-react';
import { Course, formatNumber, formatPrice, getCategory, getCourseLink, getLevelName } from './courseMeta';
import { CourseImage } from './CourseImage';

export function CourseModal({ course, onClose }: { course: Course; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const link = getCourseLink(course);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, []);

  const facts = [
    ['Yo\'nalish', getCategory(course.category)?.name ?? course.category],
    ['Daraja', getLevelName(course.level)],
    ['Davomiyligi', course.duration],
    ["O'quvchilar", formatNumber(course.students)],
    ['Reyting', String(course.rating)],
  ];

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
      aria-labelledby="course-dialog-title"
      className="course-dialog max-h-[90vh] w-[calc(100%-2rem)] max-w-4xl overflow-y-auto rounded-2xl"
    >
      <div className="relative">
        <CourseImage course={course} className="h-48 w-full md:h-64" />
        <button type="button" autoFocus onClick={() => ref.current?.close()} aria-label="Yopish" className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#101B3F] hover:bg-[#F4B942]">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="grid gap-8 p-6 md:grid-cols-[1fr_260px] md:p-9">
        <div className="space-y-7">
          <div>
            <h2 id="course-dialog-title" className="text-3xl font-extrabold leading-tight tracking-tight">{course.titleUz}</h2>
            <p className="mt-3 leading-relaxed text-[#56617F]">{course.descriptionUz}</p>
          </div>

          {!!course.whatWillLearn?.length && (
            <div>
              <h3 className="mb-3 text-lg font-bold">Nimani o'rganasiz</h3>
              <ul className="grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
                {course.whatWillLearn.map((item) => (
                  <li key={item} className="flex gap-2.5 text-[15px] leading-snug">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0B7673]" strokeWidth={3} />{item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {course.outcome && (
            <div className="rounded-xl bg-[#FCE5B2] p-5">
              <h3 className="mb-1 text-lg font-bold">Kursni tugatgach</h3>
              <p className="text-[15px] leading-relaxed">{course.outcome}</p>
            </div>
          )}

          {!!course.requirements?.length && (
            <div>
              <h3 className="mb-2 text-lg font-bold">Talablar</h3>
              <ul className="list-disc space-y-1 pl-5 text-[15px] text-[#56617F]">
                {course.requirements.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          )}
        </div>

        <aside>
          <p className={`text-2xl font-extrabold ${course.price === 0 ? 'text-[#0B7673]' : ''}`}>{formatPrice(course.price)}</p>
          {link ? (
            <a href={link.url} target="_blank" rel="noopener noreferrer" className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#2443A8] px-4 py-3 text-center font-semibold text-white transition-colors hover:bg-[#14235C]">
              {link.kind === 'telegram' ? <Send className="h-4 w-4 shrink-0" /> : <Youtube className="h-5 w-5 shrink-0" />}
              {link.label}
            </a>
          ) : (
            <p className="mt-4 rounded-lg bg-[#EAEFF7] px-4 py-3 text-center font-semibold text-[#56617F]">Darslar tayyorlanmoqda</p>
          )}
          <dl className="mt-5 divide-y divide-[#DAE2F0] text-sm">
            {facts.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-3">
                <dt className="text-[#56617F]">{label}</dt>
                <dd className="text-right font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </div>
    </dialog>
  );
}
