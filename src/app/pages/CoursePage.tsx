import { CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { Check, Lock, Play } from 'lucide-react';
import { toast } from 'sonner';
import { formatPrice } from '../components/courseMeta';
import { Header } from '../components/Header';
import { MessagePage } from '../components/MessagePage';
import { Waiting } from '../components/Waiting';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { LessonVideo, supabase } from '../lib/supabase';
import { videoUrl } from '../lib/video';
import { DIRECTIONS, Logo } from './Courses';
import '../styles/premium.css';

const EASE = 'cubic-bezier(.16, 1, .3, 1)';
const styles = `
.l-page { background: var(--room); color: var(--ink); }
.l-star { clip-path: polygon(50% 0, 64.6% 14.6%, 85.4% 14.6%, 85.4% 35.4%, 100% 50%, 85.4% 64.6%, 85.4% 85.4%, 64.6% 85.4%, 50% 100%, 35.4% 85.4%, 14.6% 85.4%, 14.6% 64.6%, 0 50%, 14.6% 35.4%, 14.6% 14.6%, 35.4% 14.6%); }
.l-panel { background: var(--ink); color: var(--room); }
.l-row { transition: background-color .3s ease, color .3s ease; }
.l-row > .l-star { background: var(--room); color: var(--ink); transition: transform .6s ${EASE}, background-color .3s ease, color .3s ease; }
.l-row:hover > .l-star { transform: rotate(45deg); }
.l-row:hover > .l-star > * { transform: rotate(-45deg); }
.l-row > .l-star > * { transition: transform .6s ${EASE}; }
.l-row[aria-current='true'] { background: var(--room); color: var(--ink); }
.l-row[aria-current='true'] > .l-star { background: var(--ink); color: var(--room); }
.l-go { background: var(--ink); color: var(--room); transition: transform .5s ${EASE}; }
.l-go.is-flip { background: var(--room); color: var(--ink); }
.l-go:hover:not(:disabled) { transform: scale(1.025); }
.l-line { border: 2px solid var(--ink); }
.l-list { scrollbar-width: thin; scrollbar-color: var(--room) transparent; }
.premium .l-page :is(a, button):focus-visible { outline: 3px solid var(--ink); outline-offset: 3px; }
.premium .l-panel :is(a, button):focus-visible { outline-color: var(--room); }
@media (prefers-reduced-motion: no-preference) {
  .l-in { animation: l-in .9s ${EASE} backwards; }
  .l-turn { animation: l-turn 60s linear infinite; }
}
@media (prefers-reduced-motion: reduce) { .l-row, .l-row > .l-star, .l-row > .l-star > *, .l-go { transition: none; } }
@keyframes l-in { from { opacity: 0; transform: translateY(32px); } }
@keyframes l-turn { to { transform: rotate(360deg); } }
`;

/** Kompyuterdan yuklangan video. Havola vaqtincha: muddati tugasa, to'xtagan joyidan yangisi bilan davom etadi. */
function FilePlayer({ path, title }: { path: string; title: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const time = useRef(0);
  const retried = useRef(0);

  const load = useCallback(async () => {
    const next = await videoUrl(path);
    if (next) setUrl(next);
    else setFailed(true);
  }, [path]);
  useEffect(() => { void load(); }, [load]);

  const onError = () => {
    // Bir daqiqa ichida ikkinchi marta xato bersa, demak muammo havolada emas
    if (Date.now() - retried.current < 60_000) return setFailed(true);
    retried.current = Date.now();
    void load();
  };

  if (failed || !url) {
    return (
      <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-5 text-center text-lg font-bold sm:text-2xl">
        {failed ? 'Video ochilmadi' : 'Video yuklanmoqda'}
        {failed && <button type="button" onClick={() => { setFailed(false); setUrl(null); void load(); }} className="l-go is-flip h-12 rounded-full px-6 text-lg">Qayta urinish</button>}
      </div>
    );
  }
  return (
    <video
      src={url} title={title} controls playsInline preload="metadata" controlsList="nodownload" onContextMenu={(e) => e.preventDefault()}
      onLoadedMetadata={(e) => { if (time.current) e.currentTarget.currentTime = time.current; }}
      onTimeUpdate={(e) => { if (e.currentTarget.currentTime) time.current = e.currentTarget.currentTime; }}
      onError={onError} className="absolute inset-0 h-full w-full bg-black object-contain"
    />
  );
}

export function CoursePage() {
  const { courseId = '' } = useParams<{ courseId: string }>();
  const { user, ready, setLessonDone, claimCertificate } = useAuth();
  const catalog = useCatalog();
  const [params, setParams] = useSearchParams();
  // null: videolar hali so'ralmagan
  const [videos, setVideos] = useState<Record<string, LessonVideo> | null>(null);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);

  const direction = DIRECTIONS.find((d) => d.id === courseId);
  const course = catalog.course(courseId);
  const lessons = catalog.lessons(courseId);
  const enrollment = user?.enrollments.find((e) => e.course_id === courseId);
  const member = enrollment?.status === 'active' || Boolean(user?.isAdmin);
  const ids = lessons.map((l) => l.id).join(',');

  useEffect(() => {
    if (!ready || !ids) return;
    let stale = false;
    // Ruxsati yo'q darslarning videosini server umuman qaytarmaydi
    void supabase.from('lesson_videos').select('lesson_id, youtube_id, file_path').in('lesson_id', ids.split(',')).then(({ data, error }) => {
      if (stale) return;
      setFailed(Boolean(error));
      setVideos(Object.fromEntries((data ?? []).map((v) => [v.lesson_id, v])));
    });
    return () => { stale = true; };
  }, [ready, ids, user?.id, member]);

  if (!direction) {
    return <MessagePage title="Kurs topilmadi" text="Havola eskirgan yoki kurs olib tashlangan bo'lishi mumkin." to="/courses" action="Kurslarni ko'rish" />;
  }
  if (!ready || !catalog.ready) return <Waiting />;
  if (catalog.failed) {
    return <MessagePage title="Darslar yuklanmadi" text="Internetni tekshirib, sahifani yangilang." to="/courses" action="Kurslarga qaytish" />;
  }
  if (!lessons.length || (!catalog.isOpen(courseId) && !user?.isAdmin)) {
    return <MessagePage title={`${direction.name} tez orada ochiladi`} text="Darslar tayyorlanmoqda. Joyingizni hozirdan band qilsangiz, ochilishi bilan boshlaysiz." to={`/payment/${courseId}`} action="Ertaroq yozilish" />;
  }

  const isDone = (id: string) => Boolean(user?.completed.includes(id));
  const done = lessons.filter((l) => isDone(l.id)).length;
  const lesson = lessons.find((l) => l.id === params.get('dars')) ?? lessons.find((l) => !isDone(l.id) && (member || l.is_free)) ?? lessons[0];
  const index = lessons.indexOf(lesson);
  const next = lessons[index + 1];
  const video = videos?.[lesson.id];
  const price = course?.price ?? null;
  const waiting = enrollment?.status === 'pending';

  const open = (id: string) => {
    setParams({ dars: id }, { replace: true, preventScrollReset: true });
    document.getElementById('dars')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const toggleDone = async () => {
    setSaving(true);
    const value = !isDone(lesson.id);
    const ok = await setLessonDone(lesson.id, value);
    if (!ok) toast.error("Saqlanmadi. Internetni tekshirib, qayta bosing.");
    else if (value && course?.is_complete && done + 1 === lessons.length && enrollment?.status === 'active') {
      if (await claimCertificate(courseId)) toast.success('Kursni tugatdingiz. Sertifikatingiz tayyor.');
    } else if (value && next) open(next.id);
    setSaving(false);
  };
  const certificate = user?.certificates.some((c) => c.course_id === courseId);

  return (
    <div className="premium min-h-screen" style={{ '--room': direction.room, '--ink': direction.ink, background: 'var(--room)' } as CSSProperties}>
      <style>{styles}</style>
      <Header />
      <main className="l-page">
        <div className="mx-auto max-w-[1360px] px-5 pb-16 pt-8 sm:px-10 lg:pt-10 2xl:max-w-[1600px]">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
            <div>
              <h1 className="text-[clamp(3rem,9vw,7.5rem)] font-extrabold leading-[.95] tracking-[-0.05em]">{direction.name}</h1>
              <p className="mt-3 text-lg font-semibold sm:text-xl">{direction.about}{course?.teacher && `, ustoz ${course.teacher}`}</p>
            </div>
            {user && member && (
              <div className="w-full sm:w-72">
                <p className="text-lg font-bold">{lessons.length} ta darsdan {done} tasi tugadi</p>
                <div className="l-line mt-2 h-5 overflow-hidden rounded-full p-0.5"><div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${(done / lessons.length) * 100}%`, background: 'var(--ink)' }} /></div>
              </div>
            )}
          </div>

          <div className="l-in mt-8 grid items-start gap-5 lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)] lg:gap-7">
            <section id="dars" aria-label="Dars" className="scroll-mt-20">
              <div className="l-panel relative aspect-video overflow-hidden rounded-3xl">
                {video?.file_path ? (
                  <FilePlayer key={video.file_path} path={video.file_path} title={lesson.title} />
                ) : video ? (
                  <iframe
                    key={video.youtube_id} title={lesson.title} className="absolute inset-0 h-full w-full"
                    src={`https://www.youtube-nocookie.com/embed/${video.youtube_id}?rel=0`}
                    allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center p-5 text-center" role="status">
                    <span aria-hidden="true" className="l-star l-turn absolute h-[150%] w-[85%] opacity-10" style={{ background: 'var(--room)' }} />
                    <div className="relative">
                      <span aria-hidden="true" className="l-star mx-auto flex h-16 w-16 items-center justify-center sm:h-28 sm:w-28" style={{ background: 'var(--room)', color: 'var(--ink)' }}>
                        {videos && !failed && !member && !lesson.is_free ? <Lock className="h-6 w-6 sm:h-10 sm:w-10" /> : <Logo direction={direction} className="h-7 w-7 sm:h-12 sm:w-12" />}
                      </span>
                      <p className="mt-3 text-lg font-bold sm:mt-6 sm:text-2xl">
                        {!videos ? 'Video yuklanmoqda' : failed ? 'Video yuklanmadi. Sahifani yangilang.' : member || lesson.is_free ? "Bu darsga video hali qo'shilmagan" : waiting ? "So'rovingiz tasdiqlangach ochiladi" : "Bu dars kursga yozilganlar uchun"}
                      </p>
                    </div>
                  </div>
                )}
              </div>
              <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-2xl font-extrabold leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-3xl">{index + 1}-dars. {lesson.title}</h2>
                {video && user && (
                  <button type="button" disabled={saving} onClick={() => void toggleDone()} aria-pressed={isDone(lesson.id)} className={`flex h-14 shrink-0 items-center justify-center gap-2.5 rounded-full px-7 text-lg font-bold ${isDone(lesson.id) ? 'l-line' : 'l-go'}`}>
                    <Check aria-hidden="true" className="h-5 w-5" strokeWidth={3} />{isDone(lesson.id) ? 'Tugatilgan' : 'Darsni tugatdim'}
                  </button>
                )}
              </div>
            </section>

            <aside className="l-panel rounded-3xl p-3 sm:p-4">
              <h2 className="px-3 pb-2 pt-2 text-2xl font-extrabold tracking-tight">{lessons.length} ta dars</h2>
              <ol className="l-list max-h-[520px] overflow-y-auto">
                {lessons.map((l, i) => {
                  const locked = !member && !l.is_free;
                  return (
                    <li key={l.id}>
                      <button type="button" onClick={() => open(l.id)} aria-current={l.id === lesson.id} className="l-row flex w-full items-center gap-4 rounded-2xl px-3 py-2.5 text-left">
                        <span aria-hidden="true" className="l-star flex h-12 w-12 shrink-0 items-center justify-center font-extrabold">
                          <span>{isDone(l.id) ? <Check className="h-5 w-5" strokeWidth={3.5} /> : locked ? <Lock className="h-4 w-4" strokeWidth={2.5} /> : i + 1}</span>
                        </span>
                        <span className="min-w-0 flex-1 text-lg font-semibold leading-snug [overflow-wrap:anywhere]">{l.title}<span className="sr-only">{isDone(l.id) ? ', tugatilgan' : locked ? ', yopiq' : ''}</span></span>
                        {l.is_free && !member && <span className="flex shrink-0 items-center gap-1.5 text-[15px] font-bold"><Play aria-hidden="true" className="h-3.5 w-3.5" fill="currentColor" />Bepul</span>}
                      </button>
                    </li>
                  );
                })}
              </ol>
              {certificate
                ? <Link to={`/certificate/${courseId}`} className="l-go is-flip mt-3 flex h-16 items-center justify-center rounded-full text-lg font-bold">Sertifikatni ochish</Link>
                : !member && (
                  <div className="px-1 pb-1 pt-4">
                    <p className="px-2 text-lg font-semibold">{price === null ? "Narxi tez orada e'lon qilinadi" : price === 0 ? 'Kurs bepul' : `Butun kurs ${formatPrice(price)}`}</p>
                    <Link to={`/payment/${courseId}`} className="l-go is-flip mt-3 flex h-16 items-center justify-center rounded-full text-lg font-bold">{waiting ? "Arizamni ko'rish" : 'Kursga yozilish'}</Link>
                  </div>
                )}
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}
