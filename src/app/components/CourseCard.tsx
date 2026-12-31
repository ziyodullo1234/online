import { Link } from 'react-router';
import { Clock, Send, Star, Users, Youtube } from 'lucide-react';
import { Course, formatNumber, formatPrice, getCategory, getCourseLink, getLevelName } from './courseMeta';
import { CourseImage } from './CourseImage';
import '../styles/premium.css';

const detailsClass = 'flex h-11 items-center rounded-lg border border-[#C3CEE3] px-4 text-sm font-semibold transition-colors hover:border-[#2443A8] hover:text-[#2443A8]';

interface Props {
  course: Course;
  /** Berilmasa, "Batafsil" kurs sahifasiga olib boradi. */
  onOpen?: (course: Course) => void;
  layout?: 'grid' | 'list';
}

export function CourseCard({ course, onOpen, layout = 'grid' }: Props) {
  const category = getCategory(course.category);
  const link = getCourseLink(course);
  const isList = layout === 'list';

  return (
    <article className={`flex overflow-hidden rounded-2xl border border-[#DAE2F0] bg-white ${isList ? 'flex-col sm:flex-row' : 'h-full flex-col'}`}>
      <CourseImage course={course} className={isList ? 'h-44 w-full sm:h-auto sm:min-h-[200px] sm:w-60 sm:shrink-0' : 'aspect-[16/10] w-full'} />

      <div className="flex min-w-0 flex-1 flex-col p-5">
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span className="rounded-md px-2 py-0.5 font-semibold" style={{ background: category?.tint ?? '#DCE6F5' }}>
            {category?.short ?? course.category}
          </span>
          <span className="text-[#56617F]">{getLevelName(course.level)}</span>
        </div>

        <h3 className="text-xl font-bold leading-snug tracking-tight">{course.titleUz}</h3>
        <p className="mt-1.5 line-clamp-2 text-[15px] leading-relaxed text-[#56617F]">{course.descriptionUz}</p>

        <div className="mb-5 mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#56617F]">
          <span className="flex items-center gap-1.5"><Star className="h-4 w-4 fill-[#F4B942] text-[#F4B942]" aria-label="Reyting" />{course.rating}</span>
          <span className="flex items-center gap-1.5"><Users className="h-4 w-4" aria-label="O'quvchilar" />{formatNumber(course.students)}</span>
          <span className="flex items-center gap-1.5"><Clock className="h-4 w-4" aria-label="Davomiyligi" />{course.duration}</span>
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
          <span className={`text-lg font-bold ${course.price === 0 ? 'text-[#0B7673]' : ''}`}>{formatPrice(course.price)}</span>
          <div className="flex gap-2">
            {onOpen ? (
              <button type="button" onClick={() => onOpen(course)} aria-label={`${course.titleUz}: batafsil`} className={detailsClass}>Batafsil</button>
            ) : (
              <Link to={`/course/${course.id}`} aria-label={`${course.titleUz}: batafsil`} className={detailsClass}>Batafsil</Link>
            )}
            {link ? (
              <a href={link.url} target="_blank" rel="noopener noreferrer" className="flex h-11 items-center gap-2 rounded-lg bg-[#2443A8] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#14235C]">
                {link.kind === 'telegram' ? <Send className="h-4 w-4" /> : <Youtube className="h-4 w-4" />}
                {link.short}
              </a>
            ) : (
              <span className="flex h-11 items-center whitespace-nowrap rounded-lg bg-[#EAEFF7] px-4 text-sm font-semibold text-[#56617F]">Tez orada</span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
