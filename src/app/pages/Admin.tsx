import { CSSProperties, FormEvent, ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { ArrowDown, ArrowUp, Check, ExternalLink, FileVideo, Pencil, Phone, Search, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useLive } from '../lib/live';
import { formatPrice } from '../components/courseMeta';
import { Header } from '../components/Header';
import { Waiting } from '../components/Waiting';
import { useCatalog } from '../context/CatalogContext';
import { CourseState, Enrollment, Lesson, LessonVideo, supabase, youtubeId } from '../lib/supabase';
import { MAX_FILE, megabytes, prepareVideo, removeVideo, STORAGE_LIMIT, uploadVideo, VideoError, VideoProblem } from '../lib/video';
import { Direction, DIRECTIONS, Logo } from './Courses';
import '../styles/premium.css';

const EASE = 'cubic-bezier(.16, 1, .3, 1)';
const styles = `
.ad-star { clip-path: polygon(50% 0, 64.6% 14.6%, 85.4% 14.6%, 85.4% 35.4%, 100% 50%, 85.4% 64.6%, 85.4% 85.4%, 64.6% 85.4%, 50% 100%, 35.4% 85.4%, 14.6% 85.4%, 14.6% 64.6%, 0 50%, 14.6% 35.4%, 14.6% 14.6%, 35.4% 14.6%); }
.ad-pick .ad-star { transition: transform .6s ${EASE}; }
.ad-pick[aria-pressed='true'] .ad-star { transform: rotate(45deg); }
.ad-pick .ad-star > * { transition: transform .6s ${EASE}; }
.ad-pick[aria-pressed='true'] .ad-star > * { transform: rotate(-45deg); }
.ad-dial { scrollbar-width: none; }
.ad-dial::-webkit-scrollbar { display: none; }
.ad-drop { border: 2px dashed #A9B6D3; transition: background-color .3s ease, border-color .3s ease; }
.ad-drop:hover, .ad-drop.is-over { background: #E9EFFA; border-color: #2443A8; }
.ad-drop:focus-within { border-color: #2443A8; box-shadow: 0 0 0 4px #C9D7F7; }
.ad-drop.is-over .ad-star { transform: rotate(45deg) scale(1.1); }
.ad-drop .ad-star { transition: transform .6s ${EASE}; }
.ad-drop.is-over .ad-star > * { transform: rotate(-45deg); }
.ad-switch { transition: background-color .3s ease; }
.ad-switch > span { transition: transform .4s ${EASE}; }
.premium .ad-input:focus-visible { outline: none; border-color: #2443A8; box-shadow: 0 0 0 4px #C9D7F7; }
@media (prefers-reduced-motion: reduce) { .ad-pick .ad-star, .ad-pick .ad-star > *, .ad-switch, .ad-switch > span { transition: none; } }
`;
const input = 'ad-input h-14 w-full rounded-2xl border-2 border-[#A9B6D3] bg-white px-5 text-lg transition-[border-color,box-shadow] duration-300 placeholder:text-[#6B7591] hover:border-[#6F80AB]';
const primary = 'flex h-14 items-center justify-center gap-2 rounded-full bg-[#2443A8] px-7 text-lg font-bold text-white transition-colors duration-300 hover:bg-[#14235C] disabled:bg-[#C3CEE6] disabled:text-[#3C4868]';
const quiet = 'flex h-14 items-center justify-center gap-2 rounded-full bg-[#E3EAF6] px-7 text-lg font-bold transition-colors duration-300 hover:bg-[#CBD6EA] disabled:text-[#56617F]';
const iconButton = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors duration-300 hover:bg-[#E3EAF6] disabled:opacity-30';

const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const when = (iso: string) => {
  const d = new Date(iso);
  return `${d.getDate()}-${MONTHS[d.getMonth()]}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
const failed = () => toast.error("Saqlanmadi. Internetni tekshirib, qayta urinib ko'ring.");

const TABS = [
  { id: 'arizalar', name: 'Arizalar' },
  { id: 'darslar', name: 'Kurslar va darslar' },
  { id: 'oquvchilar', name: "O'quvchilar" },
] as const;

export function Admin() {
  const catalog = useCatalog();
  const { weakPassword } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((t) => t.id === params.get('bolim'))?.id ?? 'arizalar';
  const requests = useRequests();
  const fresh = requests.rows?.filter((r) => r.status === 'pending').length ?? 0;

  if (!catalog.ready) return <Waiting />;

  return (
    <div className="premium min-h-screen" style={{ background: '#E9EFFA' }}>
      <style>{styles}</style>
      <Header />
      <div className="bg-[#101B4D] text-white">
        <div className="mx-auto max-w-[1360px] px-5 pt-8 sm:px-10 lg:pt-12">
          <h1 className="text-4xl font-extrabold tracking-[-0.04em] sm:text-6xl">Boshqaruv</h1>
          <nav aria-label="Bo'limlar" className="ad-dial -mx-5 mt-7 flex gap-1 overflow-x-auto px-5 sm:mx-0 sm:px-0">
            {TABS.map((t) => (
              <button key={t.id} type="button" aria-current={tab === t.id ? 'page' : undefined} onClick={() => setParams({ bolim: t.id })} className={`h-14 shrink-0 rounded-t-2xl px-5 text-lg font-bold transition-colors duration-300 sm:px-7 ${tab === t.id ? 'bg-[#E9EFFA] text-[#101B3F]' : 'text-[#D5DFF7] hover:bg-[#1D2D6E]'}`}>{t.name}{t.id === 'arizalar' && fresh > 0 && <span className="ml-2.5 inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-[#F4B942] px-2 text-base tabular-nums text-[#101B3F]"><span className="sr-only">, yangi: </span>{fresh}</span>}</button>
            ))}
          </nav>
        </div>
      </div>
      <main className="mx-auto max-w-[1360px] px-5 pb-24 pt-8 sm:px-10 lg:pt-10">
        {weakPassword && <Link to="/profile#parol" className="mb-6 block rounded-3xl bg-[#F4B942] px-6 py-5 text-lg font-bold">Admin parolini topish oson, o'quvchilar ma'lumoti xavf ostida. <span className="underline underline-offset-4">Hozir almashtiring</span></Link>}
        {tab === 'arizalar' ? <Requests {...requests} /> : tab === 'darslar' ? <Content /> : <Students />}
      </main>
    </div>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-3xl bg-white px-6 py-14 text-center text-lg text-[#56617F]">{children}</p>;
}

function CourseStar({ direction, size = 'h-14 w-14' }: { direction: Direction; size?: string }) {
  return (
    <span aria-hidden="true" className={`ad-star flex shrink-0 items-center justify-center ${size}`} style={{ background: direction.room, color: direction.ink }}>
      <Logo direction={direction} className="h-[42%] w-[42%]" />
    </span>
  );
}

/* ---------- Arizalar ---------- */

const STATUS = {
  pending: { name: 'Yangi', color: 'bg-[#FCE5B2]' },
  active: { name: 'Tasdiqlangan', color: 'bg-[#C5EBE8]' },
  rejected: { name: 'Rad etilgan', color: 'bg-[#FBD9D5]' },
} as const;
const METHODS = { click: 'Click', payme: 'Payme', free: 'Bepul' };
type Status = Enrollment['status'];

const courseName = (id: string) => DIRECTIONS.find((d) => d.id === id)?.name ?? id;

/** Arizalar hamma bo'limda jonli turadi: yangisi kelsa, admin darslar bo'limida bo'lsa ham biladi */
function useRequests() {
  const [rows, setRows] = useState<Enrollment[] | null>(null);
  const [broken, setBroken] = useState(false);
  const known = useRef<Map<string, Status> | null>(null);
  const turn = useRef(0);

  const load = useCallback(async () => {
    const mine = ++turn.current;
    const { data, error } = await supabase.from('enrollments').select('*').order('created_at', { ascending: false }).limit(1000);
    if (mine !== turn.current) return;
    if (!data || error) return setBroken(!known.current);
    setBroken(false);
    const fresh = known.current ? (data as Enrollment[]).filter((r) => r.status === 'pending' && !known.current!.has(r.id)) : [];
    known.current = new Map((data as Enrollment[]).map((r) => [r.id, r.status]));
    setRows(data);
    for (const r of fresh.slice(0, 3)) toast(`Yangi ariza: ${r.name}, ${courseName(r.course_id)}`, { duration: 10_000 });
  }, []);
  useEffect(() => { void load(); }, [load]);
  useLive('enrollments', load);

  /** Tugma bosilishi bilan ekranda o'zgaradi, server rad etsa joyiga qaytadi */
  const change = async (row: Enrollment, status: Status) => {
    const put = (value: Status) => setRows((old) => old && old.map((r) => (r.id === row.id ? { ...r, status: value } : r)));
    turn.current += 1; // yo'lda kelayotgan eski javob yangi holatni bosib ketmasin
    put(status);
    const { data, error } = await supabase.from('enrollments').update({ status }).eq('id', row.id).select('id');
    if (error || !data.length) {
      put(row.status);
      return failed();
    }
    void load();
    return true;
  };
  return { rows, broken, load, change };
}

function Requests({ rows, broken, load, change: save }: ReturnType<typeof useRequests>) {
  const catalog = useCatalog();
  const [filter, setFilter] = useState<Status>('pending');
  const [busy, setBusy] = useState('');

  const change = async (row: Enrollment, status: Status) => {
    setBusy(row.id);
    const ok = await save(row, status);
    setBusy('');
    if (!ok) return;
    if (status !== 'active') toast.success(status === 'rejected' ? 'Ariza rad etildi' : 'Ariza yangilar qatoriga qaytdi');
    else if (catalog.lessons(row.course_id).length) toast.success(`${row.name} darslarni hozir ko'ra oladi`);
    else toast.success(`${row.name} tasdiqlandi. ${courseName(row.course_id)} kursiga dars qo'shsangiz, unda darrov chiqadi.`, { duration: 8_000 });
  };

  if (broken) return <Empty>Arizalar yuklanmadi. <button type="button" onClick={() => void load()} className="font-semibold text-[#2443A8] underline underline-offset-4">Qayta yuklash</button></Empty>;
  if (!rows) return <Empty>Yuklanmoqda</Empty>;
  const shown = rows.filter((r) => r.status === filter);

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(STATUS) as Status[]).map((s) => (
          <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(s)} className={`h-12 rounded-full px-5 text-lg font-semibold transition-colors duration-300 ${filter === s ? 'bg-[#101B4D] text-white' : 'bg-white hover:bg-[#CBD6EA]'}`}>
            {STATUS[s].name} <span className="tabular-nums">{rows.filter((r) => r.status === s).length}</span>
          </button>
        ))}
      </div>
      <div className="mt-5">
        {!shown.length ? <Empty>{filter === 'pending' ? "Yangi ariza yo'q. O'quvchi kursga yozilsa, shu yerda chiqadi." : "Bu yerda hali hech narsa yo'q."}</Empty> : (
          <ul className="grid gap-3">
            {shown.map((r) => {
              const d = DIRECTIONS.find((x) => x.id === r.course_id);
              return (
                <li key={r.id} className="grid items-center gap-x-6 gap-y-4 rounded-3xl bg-white p-4 sm:p-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1.1fr)_auto]">
                  <div className="flex items-center gap-4">
                    {d && <CourseStar direction={d} />}
                    <div className="min-w-0">
                      <p className="text-xl font-extrabold leading-tight tracking-tight [overflow-wrap:anywhere]">{r.name}</p>
                      <a href={`tel:${r.phone.replace(/[^\d+]/g, '')}`} className="mt-1 inline-flex items-center gap-2 text-lg font-semibold text-[#2443A8] underline-offset-4 hover:underline"><Phone aria-hidden="true" className="h-4 w-4" />{r.phone}</a>
                    </div>
                  </div>
                  <div>
                    <p className="text-lg font-bold">{d?.name ?? r.course_id}, {r.price === null ? "narxi e'lon qilinmagan" : formatPrice(r.price)}</p>
                    <p className="text-[#56617F]">{METHODS[r.method]}, buyurtma {r.order_no}, {when(r.created_at)}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {r.status !== 'active' && <button type="button" disabled={busy === r.id} onClick={() => void change(r, 'active')} className={`${primary} flex-1`}><Check aria-hidden="true" className="h-5 w-5" strokeWidth={3} />Tasdiqlash</button>}
                    {r.status === 'pending' && <button type="button" disabled={busy === r.id} onClick={() => void change(r, 'rejected')} className={`${quiet} flex-1`}>Rad etish</button>}
                    {r.status === 'active' && <button type="button" disabled={busy === r.id} onClick={() => void change(r, 'pending')} className={`${quiet} flex-1`}>Kursni yopish</button>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}

/* ---------- Kurslar va darslar ---------- */

function Content() {
  const catalog = useCatalog();
  const [params, setParams] = useSearchParams();
  const direction = DIRECTIONS.find((d) => d.id === params.get('kurs')) ?? DIRECTIONS[0];
  const course = catalog.course(direction.id);

  return (
    <>
      <div role="group" aria-label="Kursni tanlang" className="ad-dial -mx-5 flex gap-1 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {DIRECTIONS.map((d) => (
          <button key={d.id} type="button" aria-pressed={d.id === direction.id} onClick={() => setParams({ bolim: 'darslar', kurs: d.id })} className={`ad-pick flex w-[100px] shrink-0 flex-col items-center rounded-2xl px-1 py-3 transition-colors duration-300 ${d.id === direction.id ? 'bg-white' : 'hover:bg-[#DCE5F5]'}`}>
            <CourseStar direction={d} />
            <span className="mt-2 text-[15px] font-bold">{d.name}</span>
            <span className="text-[13px] text-[#56617F]">{catalog.course(d.id)?.is_open ? 'Ochiq' : 'Yopiq'}, {catalog.lessons(d.id).length} dars</span>
          </button>
        ))}
      </div>
      {course
        ? (
          <div key={direction.id} className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-7">
            <Lessons direction={direction} lessons={catalog.lessons(direction.id)} />
            <Settings direction={direction} course={course} count={catalog.lessons(direction.id).length} />
          </div>
        )
        : <div className="mt-6"><Empty>Bu kurs bazada topilmadi. Supabase'dagi courses jadvaliga "{direction.id}" qatorini qo'shing.</Empty></div>}
    </>
  );
}

function Switch({ checked, disabled, onChange, title, text }: { checked: boolean; disabled?: boolean; onChange: (value: boolean) => void; title: string; text: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)} className="flex w-full items-center justify-between gap-5 rounded-2xl py-3 text-left disabled:opacity-60">
      <span><span className="block text-lg font-bold">{title}</span><span className="block leading-snug text-[#56617F]">{text}</span></span>
      <span aria-hidden="true" className={`ad-switch h-9 w-16 shrink-0 rounded-full p-1 ${checked ? 'bg-[#0B7673]' : 'bg-[#8C99B8]'}`}><span className="block h-7 w-7 rounded-full bg-white" style={{ transform: checked ? 'translateX(28px)' : 'none' }} /></span>
    </button>
  );
}

function Settings({ direction, course, count }: { direction: Direction; course: CourseState; count: number }) {
  const { reload } = useCatalog();
  const [price, setPrice] = useState(course.price === null ? '' : String(course.price));
  const [teacher, setTeacher] = useState(course.teacher);
  const [videos, setVideos] = useState(course.video_count ? String(course.video_count) : '');
  const [busy, setBusy] = useState(false);
  const digits = price.replace(/\D/g, '');
  const value = digits ? Number(digits) : null;
  const changed = value !== course.price || teacher.trim() !== course.teacher || Number(videos) !== (course.video_count ?? 0);

  const save = async (patch: Partial<CourseState>, message: string) => {
    setBusy(true);
    const { data, error } = await supabase.from('courses').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', course.id).select('id');
    if (!error && data.length) {
      await reload();
      toast.success(message);
    } else failed();
    setBusy(false);
  };

  return (
    <section aria-labelledby="settings" className="rounded-3xl bg-white p-5 sm:p-7 lg:sticky lg:top-20">
      <h2 id="settings" className="text-2xl font-extrabold tracking-tight">{direction.name} sozlamalari</h2>
      {count > 0 && <Link to={`/course/${direction.id}`} className="mt-2 inline-flex items-center gap-2 font-semibold text-[#2443A8] underline-offset-4 hover:underline"><ExternalLink aria-hidden="true" className="h-4 w-4" />Kurs sahifasini ko'rish</Link>}
      <div className="mt-3">
        <Switch
          checked={course.is_open} disabled={busy || (!count && !course.is_open)} title="Kurs ochiq"
          text={!count ? "Avval kamida bitta dars qo'shing" : course.is_open ? 'Saytda hammaga ochiq turibdi' : "Darslarni faqat siz tasdiqlagan o'quvchilar ko'radi."}
          onChange={(v) => void save({ is_open: v }, v ? 'Kurs ochildi' : 'Kurs yopildi')}
        />
        <Switch
          checked={course.is_complete} disabled={busy || (!count && !course.is_complete)} title="Hamma dars qo'shilgan"
          text="Yoqilsa, kursni tugatganlar sertifikat oladi"
          onChange={(v) => void save({ is_complete: v }, v ? 'Sertifikat yoqildi' : "Sertifikat o'chirildi")}
        />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void save({ price: value, teacher: teacher.trim(), video_count: Number(videos) }, 'Saqlandi'); }} className="mt-4 grid gap-4">
        <div>
          <label htmlFor="price" className="mb-2 block font-semibold">Narxi, so'm</label>
          <input id="price" inputMode="numeric" autoComplete="off" value={digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} onChange={(e) => setPrice(e.target.value.replace(/\D/g, '').slice(0, 9))} placeholder="450 000" aria-describedby="price-note" className={input} />
          <p id="price-note" className="mt-2 text-[15px] text-[#56617F]">{value === null ? "Bo'sh tursa, saytda \"Telefonda aytiladi\" chiqadi" : value === 0 ? "0 bo'lsa, kurs hammaga bepul" : `Saytda ${formatPrice(value)} deb chiqadi`}</p>
        </div>
        <div>
          <label htmlFor="videos" className="mb-2 block font-semibold">Kursda nechta video bor</label>
          <input id="videos" inputMode="numeric" autoComplete="off" value={videos} onChange={(e) => setVideos(e.target.value.replace(/\D/g, '').slice(0, 3))} placeholder="40" aria-describedby="videos-note" className={input} />
          <p id="videos-note" className="mt-2 text-[15px] text-[#56617F]">{Number(videos) > count ? `Saytda "${Number(videos)} ta video" deb chiqadi. Hozir ${count} tasi yuklangan, tasdiqlangan o'quvchi faqat shularni ko'radi.` : count ? `Saytda "${count} ta video" deb chiqadi, shuncha dars yuklangan.` : "Yozsangiz, kurslar sahifasida ko'rinadi"}</p>
        </div>
        <div>
          <label htmlFor="teacher" className="mb-2 block font-semibold">Ustoz</label>
          <input id="teacher" autoComplete="off" maxLength={120} value={teacher} onChange={(e) => setTeacher(e.target.value)} placeholder="Ism va familiya" className={input} />
        </div>
        <button type="submit" disabled={busy || !changed} className={primary}>Saqlash</button>
      </form>
    </section>
  );
}

function Lessons({ direction, lessons }: { direction: Direction; lessons: Lesson[] }) {
  const { reload } = useCatalog();
  const [videos, setVideos] = useState<Record<string, LessonVideo>>({});
  const [working, setWorking] = useState(false);
  const [used, setUsed] = useState<number | null>(null);
  const [editing, setEditing] = useState<Lesson | null>(null);
  const [removing, setRemoving] = useState('');
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);
  const ids = lessons.map((l) => l.id).join(',');

  const loadVideos = useCallback(async () => {
    const space = supabase.rpc('video_storage_used').then(({ data }) => { if (typeof data === 'number') setUsed(data); });
    if (ids) {
      const { data } = await supabase.from('lesson_videos').select('lesson_id, youtube_id, file_path').in('lesson_id', ids.split(','));
      if (data) setVideos(Object.fromEntries(data.map((v) => [v.lesson_id, v])));
    }
    await space;
  }, [ids]);
  useEffect(() => { void loadVideos(); }, [loadVideos]);

  const move = async (index: number, step: number) => {
    const order = lessons.map((l) => l.id);
    [order[index], order[index + step]] = [order[index + step], order[index]];
    setBusy(true);
    const { error } = await supabase.rpc('reorder_lessons', { p_course: direction.id, p_ids: order });
    if (error) failed();
    else await reload();
    setBusy(false);
  };

  const remove = async (lesson: Lesson) => {
    setBusy(true);
    // Fayl nomi bazadan so'raladi: ekrandagi ro'yxat hali yuklanmagan bo'lsa ham omborda ortiqcha fayl qolmaydi
    const video = await supabase.from('lesson_videos').select('file_path').eq('lesson_id', lesson.id).maybeSingle();
    const { data, error } = video.error ? video : await supabase.from('lessons').delete().eq('id', lesson.id).select('id');
    if (error || !data || (Array.isArray(data) && !data.length)) failed();
    else {
      if (editing?.id === lesson.id) setEditing(null);
      if (video.data?.file_path) await removeVideo(video.data.file_path);
      await reload();
      toast.success("Dars o'chirildi");
    }
    setRemoving('');
    setBusy(false);
  };

  const edit = (lesson: Lesson) => {
    setEditing(lesson);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className="grid gap-5">
      <div ref={formRef}>
        <LessonForm
          key={editing ? `${editing.id}-${editing.id in videos}` : 'new'} direction={direction} lesson={editing} video={editing ? videos[editing.id] : undefined} number={lessons.length + 1} used={used} onBusy={setWorking}
          onCancel={() => setEditing(null)}
          onSaved={async () => { setEditing(null); await Promise.all([reload(), loadVideos()]); }}
        />
      </div>
      {!lessons.length ? <Empty>{direction.name} kursida hali dars yo'q. Birinchisini yuqoridan qo'shing.</Empty> : (
        <section aria-labelledby="lessons" className="rounded-3xl bg-white p-3 sm:p-4">
          <h2 id="lessons" className="px-3 pb-2 pt-2 text-2xl font-extrabold tracking-tight">{lessons.length} ta dars</h2>
          <ol>
            {lessons.map((l, i) => (
              <li key={l.id} className={`flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl p-3 ${editing?.id === l.id ? 'bg-[#E3EAF6]' : ''}`}>
                <Thumb id={videos[l.id]?.youtube_id} direction={direction} className="w-28 sm:w-36" />
                <div className="min-w-[9rem] flex-1">
                  <p className="text-lg font-bold leading-snug [overflow-wrap:anywhere]">{i + 1}. {l.title}</p>
                  <p className="text-[#56617F]">{videos[l.id]?.file_path ? 'Yuklangan fayl' : videos[l.id] ? 'YouTube' : "Video yo'q"}{l.is_free && <span className="font-semibold text-[#0B7673]">, hammaga bepul</span>}</p>
                </div>
                {removing === l.id ? (
                  <div className="flex items-center gap-2">
                    <button type="button" disabled={busy} onClick={() => void remove(l)} className="h-11 rounded-full bg-[#B02A22] px-5 font-bold text-white transition-colors hover:bg-[#8F1F18]">O'chirish</button>
                    <button type="button" onClick={() => setRemoving('')} className="h-11 rounded-full bg-[#E3EAF6] px-5 font-bold transition-colors hover:bg-[#CBD6EA]">Qolsin</button>
                  </div>
                ) : (
                  <div className="flex">
                    <button type="button" disabled={busy || working || i === 0} onClick={() => void move(i, -1)} aria-label={`${l.title}: yuqoriga`} title="Yuqoriga" className={iconButton}><ArrowUp className="h-5 w-5" /></button>
                    <button type="button" disabled={busy || working || i === lessons.length - 1} onClick={() => void move(i, 1)} aria-label={`${l.title}: pastga`} title="Pastga" className={iconButton}><ArrowDown className="h-5 w-5" /></button>
                    <button type="button" disabled={busy || working} onClick={() => edit(l)} aria-label={`${l.title}: o'zgartirish`} title="O'zgartirish" className={iconButton}><Pencil className="h-5 w-5" /></button>
                    <button type="button" disabled={busy || working} onClick={() => setRemoving(l.id)} aria-label={`${l.title}: o'chirish`} title="O'chirish" className={`${iconButton} text-[#B02A22]`}><Trash2 className="h-5 w-5" /></button>
                  </div>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}

/** Videoning YouTube'dagi rasmi, bo'lmasa kurs belgisi */
function Thumb({ id, direction, className }: { id?: string | null; direction: Direction; className: string }) {
  return (
    <span className={`relative flex aspect-video shrink-0 items-center justify-center overflow-hidden rounded-xl ${className}`} style={{ background: direction.room, color: direction.ink } as CSSProperties}>
      <Logo direction={direction} className="h-1/2 w-1/2" />
      {id && <img src={`https://i.ytimg.com/vi/${id}/mqdefault.jpg`} alt="" loading="lazy" onError={(e) => { e.currentTarget.hidden = true; }} className="absolute inset-0 h-full w-full object-cover" />}
    </span>
  );
}

interface LessonFormProps {
  direction: Direction;
  lesson: Lesson | null;
  video?: LessonVideo;
  number: number;
  /** Omborda band joy, bayt. null: hali noma'lum */
  used: number | null;
  onBusy: (busy: boolean) => void;
  onCancel: () => void;
  onSaved: () => Promise<void>;
}

const PROBLEMS: Record<Exclude<VideoProblem, 'cancelled'>, string> = {
  unreadable: "Bu faylni ochib bo'lmadi. MP4, MOV, MKV yoki WebM videoni tanlang.",
  too_long: "Video juda uzun, 50 MB ga sifatli sig'maydi. Uni 20 daqiqadan qisqa qismlarga bo'ling yoki YouTube'ga yuklab, havolasini qo'ying.",
  unsupported: "Brauzer bu videoni siqa olmadi. Chrome yoki Edge'ning yangi versiyasida urinib ko'ring yoki YouTube havolasini qo'ying.",
  upload_failed: "Video yuklanmadi. Internetni va ombordagi bo'sh joyni tekshirib, qayta urinib ko'ring.",
};

function LessonForm({ direction, lesson, video, number, used, onBusy, onCancel, onSaved }: LessonFormProps) {
  const [title, setTitle] = useState(lesson?.title ?? '');
  const [source, setSource] = useState<'file' | 'youtube'>(video?.youtube_id ? 'youtube' : 'file');
  const [link, setLink] = useState(video?.youtube_id ? `https://youtu.be/${video.youtube_id}` : '');
  const [file, setFile] = useState<File | null>(null);
  const [free, setFree] = useState(lesson?.is_free ?? false);
  const [submitted, setSubmitted] = useState(false);
  const [over, setOver] = useState(false);
  const [problem, setProblem] = useState('');
  const [stage, setStage] = useState<{ name: string; part: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const abort = useRef<AbortController | null>(null);

  const id = youtubeId(link);
  const kept = source === 'file' && !file ? video?.file_path ?? null : null;
  const titleError = submitted && !title.trim() ? 'Dars nomini yozing' : '';
  const linkError = link.trim() && !id ? "Bu YouTube videosining havolasi emas. Videoni ochib, \"Ulashish\" tugmasidan nusxa oling." : submitted && !id ? 'Video havolasini kiriting' : '';
  const fileError = problem || (submitted && !file && !kept ? 'Video faylni tanlang' : '');

  // Boshqa kurs yoki bo'limga o'tilsa, yuklash to'xtaydi
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    onBusy(busy);
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [busy, onBusy]);

  const choose = (next?: File) => {
    if (!next) return;
    setProblem('');
    setFile(next);
    if (!title.trim()) setTitle(next.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim().slice(0, 200));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (!title.trim() || (source === 'youtube' ? !id : !file && !kept)) {
      document.getElementById(!title.trim() ? 'lesson-title' : source === 'youtube' ? 'lesson-link' : 'lesson-file')?.focus();
      return;
    }
    const controller = new AbortController();
    abort.current = controller;
    setBusy(true);
    setProblem('');
    let uploaded: string | null = null;
    try {
      if (source === 'file' && file) {
        setStage({ name: 'Video tekshirilmoqda', part: 0 });
        const ready = await prepareVideo(file, (part) => setStage({ name: 'Video siqilmoqda', part }), controller.signal);
        setStage({ name: 'Yuklanmoqda', part: 0 });
        uploaded = await uploadVideo(ready, (part) => setStage({ name: 'Yuklanmoqda', part }), controller.signal);
      }
      const path = source === 'file' ? uploaded ?? kept : null;
      const { error } = await supabase.rpc('save_lesson', { p_id: lesson?.id ?? null, p_course: direction.id, p_title: title.trim(), p_youtube: source === 'youtube' ? id : null, p_free: free, p_file: path });
      if (error) {
        if (uploaded) await removeVideo(uploaded);
        failed();
      } else {
        // Almashtirilgan eski fayl joy egallab turmasin
        if (video?.file_path && video.file_path !== path) await removeVideo(video.file_path);
        await onSaved();
        toast.success(lesson ? 'Dars saqlandi' : "Dars qo'shildi");
        if (!lesson) {
          setTitle('');
          setLink('');
          setFile(null);
          setFree(false);
          setSubmitted(false);
          titleRef.current?.focus({ preventScroll: true });
        }
      }
    } catch (error) {
      const kind = error instanceof VideoError ? error.problem : 'upload_failed';
      if (kind !== 'cancelled') setProblem(PROBLEMS[kind]);
    }
    setStage(null);
    setBusy(false);
  };

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="rounded-3xl bg-white p-5 sm:p-7">
      <h2 className="text-2xl font-extrabold tracking-tight">{lesson ? "Darsni o'zgartirish" : "Yangi dars qo'shish"}</h2>
      <fieldset disabled={busy} className="mt-5 grid min-w-0 gap-5">
        <div>
          <label htmlFor="lesson-title" className="mb-2 block font-semibold">Dars nomi</label>
          <input ref={titleRef} id="lesson-title" autoComplete="off" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={lesson ? '' : `${number}-dars mavzusi`} aria-invalid={!!titleError} aria-describedby="lesson-title-error" className={input} />
          {titleError && <p id="lesson-title-error" className="mt-2 font-medium text-[#B02A22]">{titleError}</p>}
        </div>
        <div>
          <div role="group" aria-label="Video qayerdan" className="grid grid-cols-2 gap-1 rounded-full bg-[#E3EAF6] p-1 sm:w-96">
            {([['file', 'Kompyuterdan'], ['youtube', 'YouTube']] as const).map(([value, name]) => (
              <button key={value} type="button" aria-pressed={source === value} onClick={() => setSource(value)} className={`h-12 rounded-full text-lg font-bold transition-colors duration-300 ${source === value ? 'bg-[#101B4D] text-white' : 'hover:bg-[#CBD6EA]'}`}>{name}</button>
            ))}
          </div>
          {source === 'file' ? (
            <>
              <label
                onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
                onDrop={(e) => { e.preventDefault(); setOver(false); if (!busy) choose(e.dataTransfer.files[0]); }}
                className={`ad-drop mt-3 flex items-center gap-5 rounded-3xl p-5 sm:p-7 ${busy ? '' : 'cursor-pointer'} ${over ? 'is-over' : ''}`}
              >
                <input id="lesson-file" type="file" accept="video/*,.mkv" aria-describedby="lesson-file-note" onChange={(e) => { choose(e.target.files?.[0]); e.target.value = ''; }} className="sr-only" />
                <span aria-hidden="true" className="ad-star flex h-20 w-20 shrink-0 items-center justify-center" style={{ background: direction.room, color: direction.ink }}>{file || kept ? <FileVideo className="h-8 w-8" /> : <Upload className="h-8 w-8" />}</span>
                <span className="min-w-0">
                  <span className="block text-lg font-bold leading-snug [overflow-wrap:anywhere]">{file ? file.name : kept ? 'Yuklangan video turibdi' : 'Videoni shu yerga tashlang yoki tanlang'}</span>
                  <span id="lesson-file-note" className="mt-1 block leading-snug text-[#56617F]">
                    {file ? `${megabytes(file.size)}${file.size > MAX_FILE ? ", yuklashdan oldin o'zi siqiladi" : ''}` : kept ? 'Almashtirish uchun yangi faylni tanlang' : '50 MB dan kattasi yuklashdan oldin shu kompyuterda siqiladi'}
                  </span>
                </span>
              </label>
              {fileError && <p role="alert" className="mt-2 font-medium text-[#B02A22]">{fileError}</p>}
              {used !== null && (
                <div className="mt-4">
                  <div className="h-2 overflow-hidden rounded-full bg-[#E3EAF6]"><div className={`h-full rounded-full ${used > STORAGE_LIMIT * 0.85 ? 'bg-[#B02A22]' : 'bg-[#17A3A0]'}`} style={{ width: `${Math.min(100, (used / STORAGE_LIMIT) * 100)}%` }} /></div>
                  <p className="mt-2 text-[15px] text-[#56617F]">Videolar ombori: 1 GB dan {megabytes(used)} band{used > STORAGE_LIMIT * 0.85 && ". Joy tugayapti, yangi darslarni YouTube orqali qo'shing."}</p>
                </div>
              )}
            </>
          ) : (
            <div className="mt-3 grid gap-5 sm:grid-cols-[minmax(0,1fr)_220px] sm:gap-6">
              <div>
                <label htmlFor="lesson-link" className="mb-2 block font-semibold">YouTube havolasi</label>
                <input id="lesson-link" type="url" inputMode="url" autoComplete="off" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://youtu.be/..." aria-invalid={!!linkError} aria-describedby="lesson-link-error" className={input} />
                {linkError && <p id="lesson-link-error" className="mt-2 font-medium text-[#B02A22]">{linkError}</p>}
              </div>
              <Thumb key={id} id={id} direction={direction} className="w-full self-start" />
            </div>
          )}
        </div>
        <Switch checked={free} onChange={setFree} disabled={busy} title="Hammaga bepul" text="Yozilmagan odam ham shu darsni ko'ra oladi" />
      </fieldset>
      {stage ? (
        <div className="mt-4 rounded-3xl bg-[#101B4D] p-5 text-white sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <p role="status" className="text-lg font-bold">{stage.name}</p>
            <p className="text-3xl font-extrabold tabular-nums tracking-tight">{Math.round(stage.part * 100)}%</p>
          </div>
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-[#2A3A80]"><div className="h-full rounded-full bg-[#F4B942] transition-[width] duration-300" style={{ width: `${stage.part * 100}%` }} /></div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[#D5DFF7]">Tugaguncha bu sahifadan chiqmang</p>
            <button type="button" onClick={() => abort.current?.abort()} className="h-11 rounded-full bg-[#2A3A80] px-5 font-bold transition-colors hover:bg-[#3A4C9C]">To'xtatish</button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="submit" disabled={busy} className={primary}>{busy ? 'Saqlanmoqda...' : lesson ? 'Saqlash' : "Darsni qo'shish"}</button>
          {lesson && <button type="button" disabled={busy} onClick={onCancel} className={quiet}>Bekor qilish</button>}
        </div>
      )}
    </form>
  );
}

/* ---------- O'quvchilar ---------- */

interface Student { id: string; name: string; phone: string; email: string; created_at: string }

function Students() {
  const [rows, setRows] = useState<Student[] | null>(null);
  const [total, setTotal] = useState(0);
  const [courses, setCourses] = useState<Record<string, string[]>>({});
  const [broken, setBroken] = useState(false);
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    const [p, e] = await Promise.all([
      supabase.from('profiles').select('id, name, phone, email, created_at', { count: 'exact' }).order('created_at', { ascending: false }).limit(1000),
      supabase.from('enrollments').select('user_id, course_id').eq('status', 'active').limit(1000),
    ]);
    if (!p.data || !e.data) return setBroken(true);
    setBroken(false);
    const map: Record<string, string[]> = {};
    for (const row of e.data) (map[row.user_id] ??= []).push(DIRECTIONS.find((d) => d.id === row.course_id)?.name ?? row.course_id);
    setCourses(map);
    setRows(p.data);
    setTotal(p.count ?? p.data.length);
  }, []);
  useEffect(() => { void load(); }, [load]);

  useLive('profiles enrollments', load);

  if (broken && !rows) return <Empty>O'quvchilar yuklanmadi. <button type="button" onClick={() => void load()} className="font-semibold text-[#2443A8] underline underline-offset-4">Qayta yuklash</button></Empty>;
  if (!rows) return <Empty>Yuklanmoqda</Empty>;
  const text = query.trim().toLowerCase();
  const digits = text.replace(/\D/g, '');
  const shown = rows.filter((s) => !text || `${s.name} ${s.email}`.toLowerCase().includes(text) || (digits.length > 2 && s.phone.replace(/\D/g, '').includes(digits)));

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-extrabold tracking-tight">{total} ta hisob</h2>
        <div className="relative w-full sm:w-96">
          <Search aria-hidden="true" className="absolute left-5 top-[18px] h-5 w-5 text-[#56617F]" />
          <input type="search" aria-label="Ism, telefon yoki email bo'yicha qidirish" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ism, telefon yoki email" className={`${input}`} style={{ paddingLeft: 52 }} />
        </div>
      </div>
      <div className="mt-5">
        {!shown.length ? <Empty>{rows.length ? 'Bunday o\'quvchi topilmadi.' : "Hali hech kim ro'yxatdan o'tmagan."}</Empty> : (
          <ul className="divide-y-2 divide-[#E9EFFA] overflow-hidden rounded-3xl bg-white">
            {shown.map((s) => (
              <li key={s.id} className="grid gap-x-6 gap-y-1 px-5 py-4 sm:px-7 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1.2fr)_minmax(0,1fr)] md:items-center">
                <div><p className="text-lg font-bold [overflow-wrap:anywhere]">{s.name || 'Ismsiz'}</p><p className="text-[#56617F]">{when(s.created_at)}</p></div>
                <div className="text-lg"><a href={`tel:${s.phone.replace(/[^\d+]/g, '')}`} className="font-semibold text-[#2443A8] underline-offset-4 hover:underline">{s.phone}</a><p className="text-base text-[#56617F] [overflow-wrap:anywhere]">{s.email}</p></div>
                <p className="font-semibold">{courses[s.id]?.join(', ') ?? <span className="font-normal text-[#56617F]">Kursi yo'q</span>}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="mt-5 text-[#56617F]">Yangi admin qo'shish saytda yo'q, bu xavfsizlik uchun. U <Link to="https://supabase.com/dashboard" target="_blank" className="text-[#2443A8] underline underline-offset-4">Supabase</Link> orqali qilinadi.</p>
    </>
  );
}
