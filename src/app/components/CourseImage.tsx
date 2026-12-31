import { useState } from 'react';
import { Course, getCategory } from './courseMeta';

/** Rasm yuklanmasa, o'rniga yo'nalish belgisi chiqadi. */
export function CourseImage({ course, className = '' }: { course: Course; className?: string }) {
  const [failed, setFailed] = useState(false);
  const category = getCategory(course.category);

  if (failed || !course.image) {
    return (
      <div className={`flex items-center justify-center text-5xl font-extrabold text-[#101B3F] ${className}`} style={{ background: category?.tint ?? '#DCE6F5' }} aria-hidden="true">
        {category?.glyph ?? course.titleUz.charAt(0)}
      </div>
    );
  }
  return <img src={course.image} alt="" loading="lazy" onError={() => setFailed(true)} className={`object-cover ${className}`} />;
}
