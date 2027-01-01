import { CSSProperties, PointerEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { ArrowRight, Check, Download, ImageDown } from 'lucide-react';
import { toast } from 'sonner';
import { Header } from '../components/Header';
import { CertificateData, drawCertificate, formatDate, formatSerial, H, RINGS, SCALE, W } from '../components/certificateImage';
import { MessagePage } from '../components/MessagePage';
import { Waiting } from '../components/Waiting';
import { makeLayers, starShape } from '../components/rosette';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { DIRECTIONS, tiles } from './Courses';
import '../styles/premium.css';

const EASE = 'cubic-bezier(.16, 1, .3, 1)';

const LEAF = tiles('#2443A8', '#1A2A6B');
// .premium o'z fonini beradi, shuning uchun to'q fon aynan style orqali qo'yiladi
const NIGHT_WALL = { backgroundColor: '#101B4D', backgroundImage: tiles('#14215A', '#101B4D'), backgroundSize: '120px', backgroundPosition: 'center top' };
const STAR = `polygon(${Array.from({ length: 16 }, (_, i) => {
  const r = i % 2 ? 38.27 : 50;
  return `${(50 + r * Math.cos((i * Math.PI) / 8)).toFixed(2)}% ${(50 + r * Math.sin((i * Math.PI) / 8)).toFixed(2)}%`;
}).join(',')})`;
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Sahna vaqtlari, soniya: eshik ochiladi, keyin muhr yig'iladi
const OPEN_AT = 0.5;
const SEAL_AT = 2.1;
const LAYER_GAP = 0.13;
const SEALED_AT = SEAL_AT + LAYER_GAP * 10 + 0.5;

const styles = `
.c-stage { perspective: 1800px; }
.c-paper { transform: rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)); transition: transform .5s ${EASE}; box-shadow: 0 50px 90px -40px #050A24; }
.c-leaf { position: absolute; top: 0; bottom: 0; width: 50.2%; background-color: #1A2A6B; background-image: ${LEAF}; background-size: clamp(40px, 8vw, 96px) auto; pointer-events: none; z-index: 2; backface-visibility: hidden; }
.c-leaf.is-left { left: 0; transform-origin: left; background-position: right center; border-right: 3px solid #F4B942; }
.c-leaf.is-right { right: 0; transform-origin: right; background-position: left center; border-left: 3px solid #F4B942; }
/* Muhr qog'ozdagi joyiga aniq tushadi: markazi 944 x 430, diametri 424 (1188 x 840 dan) */
.c-seal { position: absolute; left: ${((944 - 212) / W) * 100}%; top: ${((430 - 212) / H) * 100}%; width: ${(424 / W) * 100}%; aspect-ratio: 1; border-radius: 50%; cursor: pointer; }
.c-seal:focus-visible { outline: 4px solid #F4B942; outline-offset: 4px; }
.c-layer { transform-box: view-box; transform-origin: 200px 200px; transform: rotate(var(--turn)); transition: transform 1.5s ${EASE} calc(var(--k) * 35ms); }
.c-seal.is-spun .c-layer { transform: rotate(calc(var(--turn) + var(--way) * 360deg)); }
.c-spark { position: absolute; left: 50%; top: 50%; width: var(--s); height: var(--s); margin: calc(var(--s) / -2); clip-path: ${STAR}; background: var(--c); opacity: 0; pointer-events: none; }
/* Hali olinmagan: eshik tugatilgan darslarga qarab ochiladi */
.c-wait .c-leaf { transition: transform 2s ${EASE} .5s; }
.c-wait .c-leaf.is-left { transform: rotateY(calc(var(--gap) * -1deg)); }
.c-wait .c-leaf.is-right { transform: rotateY(calc(var(--gap) * 1deg)); }
.c-lesson { clip-path: ${STAR}; }
@media (prefers-reduced-motion: no-preference) {
  .c-show .c-leaf.is-left { animation: c-left 2.2s cubic-bezier(.65, 0, .2, 1) ${OPEN_AT}s both; }
  .c-show .c-leaf.is-right { animation: c-right 2.2s cubic-bezier(.65, 0, .2, 1) ${OPEN_AT}s both; }
  .c-show .c-paper { animation: c-rise 2.2s ${EASE} ${OPEN_AT}s backwards; }
  .c-put { transform-box: view-box; transform-origin: 200px 200px; animation: c-put 1s ${EASE} calc(${SEAL_AT}s + var(--k) * ${LAYER_GAP}s) backwards; }
  .c-spark { animation: c-spark 1.9s cubic-bezier(.15, .7, .3, 1) var(--d) forwards; }
  .c-in { animation: c-in 1s ${EASE} backwards; }
  .c-word { display: inline-block; overflow: hidden; vertical-align: top; padding: 0 .06em .18em 0; margin: 0 -.06em -.18em 0; }
  .c-word > span { display: inline-block; animation: c-word 1.1s ${EASE} backwards; }
  .c-lesson { animation: c-put .8s ${EASE} backwards; }
}
@media (prefers-reduced-motion: reduce) { .c-show .c-leaf { display: none; } .c-paper, .c-layer, .c-wait .c-leaf { transition: none; } }
@keyframes c-left { 90% { opacity: 1; } to { transform: rotateY(-112deg); opacity: 0; visibility: hidden; } }
@keyframes c-right { 90% { opacity: 1; } to { transform: rotateY(112deg); opacity: 0; visibility: hidden; } }
@keyframes c-rise { from { transform: scale(.94); filter: brightness(.55); } }
@keyframes c-put { from { opacity: 0; transform: scale(.2) rotate(-150deg); } }
@keyframes c-spark { 0% { opacity: 1; transform: none; } 65% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--x), var(--y)) rotate(300deg) scale(.6); } }
@keyframes c-in { from { opacity: 0; transform: translateY(32px); } }
@keyframes c-word { from { transform: translateY(115%) rotate(3deg); } }
`;

/** Qog'oz: shrift yuklanguncha oddiy harfda, keyin Onest'da chiziladi */
function usePaper(data: CertificateData | null) {
  // Qog'oz ma'lumotdan keyin paydo bo'lishi mumkin (kurslar kutilayotganda), shuning uchun u ham kuzatiladi
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const key = data && JSON.stringify(data);
  useEffect(() => {
    if (!key || !canvas) return;
    let cancelled = false;
    const paper = JSON.parse(key) as CertificateData;
    const draw = () => { if (!cancelled) drawCertificate(canvas, paper); };
    draw();
    Promise.all([400, 500, 700, 800].map((w) => document.fonts.load(`${w} 40px Onest`, Object.values(paper).join(' ')))).then(draw, draw);
    return () => { cancelled = true; };
  }, [key, canvas]);
  return [canvas, setCanvas] as const;
}

interface Spark { id: string; x: number; y: number; size: number; color: string; delay: number }

const SPARKS = ['#F4B942', '#FFFFFF', '#1FB5B0', '#8FB0FF', '#FF8F6B'];
const makeSparks = (round: number, reach: number, delay: number): Spark[] => Array.from({ length: 34 }, (_, i) => {
  const angle = (i / 34) * Math.PI * 2 + Math.random() * 0.2;
  const far = reach * (0.55 + Math.random() * 0.75);
  return { id: `${round}-${i}`, x: Math.cos(angle) * far, y: Math.sin(angle) * far, size: 10 + Math.random() * 22, color: SPARKS[i % SPARKS.length], delay };
});

/** Muhr ismdan chiqqan naqsh: qatlamlari ichkaridan tashqariga yig'iladi, bosilsa aylanadi */
function Seal({ name }: { name: string }) {
  const layers = useMemo(() => makeLayers(name), [name]);
  const initials = name.trim().split(/\s+/).map((n) => n[0] ?? '').slice(0, 2).join('').toUpperCase();
  const [spun, setSpun] = useState(false);
  const [sparks, setSparks] = useState<Spark[]>([]);
  const ref = useRef<HTMLButtonElement>(null);
  const reach = () => (ref.current?.clientWidth ?? 300) * 0.95;

  useEffect(() => { if (!calm()) setSparks(makeSparks(0, reach(), SEALED_AT)); }, []);

  const spin = () => {
    if (calm()) return;
    setSpun((v) => !v);
    setSparks(makeSparks(Date.now(), reach(), 0));
  };

  return (
    <button ref={ref} type="button" onClick={spin} aria-label="Muhrni aylantirish" className={`c-seal ${spun ? 'is-spun' : ''}`}>
      <svg viewBox="-6 -6 412 412" className="absolute -inset-[1.5%] h-[103%] w-[103%]" aria-hidden="true">
        <circle cx="200" cy="200" r="202" fill="#FFFFFF" />
        {layers.map((layer, i) => {
          const color = RINGS[i % RINGS.length];
          return (
            <g key={layer.game.id} className="c-put" style={{ '--k': layers.length - i } as CSSProperties}>
              <g className="c-layer" style={{ '--turn': `${layer.base}deg`, '--way': i % 2 ? 1 : -1 } as CSSProperties}>
                <path d={layer.path} fill={color} />
                <path d={layer.marks} fill={color === '#F4F7FB' || color === '#F4B942' ? '#14235C' : '#FFFFFF'} />
              </g>
            </g>
          );
        })}
        <g className="c-put" style={{ '--k': 0 } as CSSProperties}>
          <path d={starShape(8, 52, 0.7654)} fill="#F4B942" />
          <text x="200" y="212" textAnchor="middle" fontSize="34" fontWeight="800" fill="#101B3F">{initials}</text>
        </g>
      </svg>
      {sparks.map((k) => <span key={k.id} aria-hidden="true" className="c-spark" style={{ '--x': `${k.x.toFixed(0)}px`, '--y': `${k.y.toFixed(0)}px`, '--s': `${k.size.toFixed(0)}px`, '--c': k.color, '--d': `${k.delay}s` } as CSSProperties} />)}
    </button>
  );
}

/** Kurs hali tugamagan: eshik ortida namuna turadi, har bir tugagan dars eshikni biroz ochadi */
function NotYet({ name, course, about, done, total, to }: { name: string; course: string; about: string; done: number; total: number; to: string }) {
  const [open, setOpen] = useState(false);
  const [, ref] = usePaper({ name, course, about, instructor: '', date: 'Kurs tugagan kun', badge: 'Namuna' });
  useEffect(() => { const id = window.setTimeout(() => setOpen(true), 60); return () => window.clearTimeout(id); }, []);
  const share = total ? done / total : 0;

  return (
    <div className="premium min-h-screen overflow-x-clip" style={NIGHT_WALL}>
      <style>{styles}</style>
      <Header />
      <main className="mx-auto grid max-w-[1360px] items-center text-white gap-10 px-5 pb-16 pt-8 sm:px-10 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[1fr_1.35fr] lg:gap-16 lg:pt-0">
        <div>
          <h1 className="text-[clamp(2.5rem,5vw,4.5rem)] font-extrabold leading-[1.03] tracking-[-0.04em]">
            {'Sertifikat hali tayyor emas'.split(' ').map((word, i) => <span key={word}><span className="c-word"><span style={{ animationDelay: `${0.05 + i * 0.08}s` }}>{word}</span></span>{' '}</span>)}
          </h1>
          <p className="c-in mt-5 max-w-lg text-lg leading-relaxed text-[#D5DFF7] sm:text-xl" style={{ animationDelay: '.3s' }}>
            {!total ? "Bu kursning darslari hali qo'shilmagan."
              : done < total ? `${total} ta darsdan ${done} tasini tugatdingiz. Har bir dars eshikni biroz ochadi, oxirgisidan keyin sertifikat sizniki.`
                : "Hozirgi hamma darsni tugatdingiz. Kursga oxirgi dars qo'shilgach, sertifikat shu yerda chiqadi."}
          </p>
          {total > 0 && total <= 60 && (
            <ol aria-hidden="true" className="mt-7 flex max-w-lg flex-wrap gap-1.5">
              {Array.from({ length: total }, (_, i) => (
                <li key={i} className={`c-lesson flex h-9 w-9 items-center justify-center ${i < done ? 'bg-[#F4B942] text-[#101B3F]' : 'bg-[#2A3F92]'}`} style={{ animationDelay: `${0.4 + i * 0.03}s` }}>{i < done && <Check className="h-4 w-4" strokeWidth={3.5} />}</li>
              ))}
            </ol>
          )}
          <Link to={to} className="c-in mt-9 inline-flex h-16 items-center gap-3 rounded-full bg-[#F4B942] px-9 text-lg font-bold text-[#101B3F] transition-colors duration-300 hover:bg-white" style={{ animationDelay: '.5s' }}>Kursga qaytish <ArrowRight aria-hidden="true" className="h-5 w-5" strokeWidth={2.5} /></Link>
        </div>
        <div role="img" aria-label={`Sertifikat namunasi eshik ortida, eshik ${Math.round(share * 100)} foiz ochilgan`} className="c-stage c-wait relative" style={{ '--gap': open ? share * 76 : 0 } as CSSProperties}>
          <div className="overflow-hidden rounded-lg sm:rounded-2xl"><canvas ref={ref} width={W * SCALE} height={H * SCALE} className="block h-auto w-full" /></div>
          <span className="c-leaf is-left rounded-l-lg sm:rounded-l-2xl" />
          <span className="c-leaf is-right rounded-r-lg sm:rounded-r-2xl" />
        </div>
      </main>
    </div>
  );
}

export function Certificate() {
  const { courseId = '' } = useParams<{ courseId: string }>();
  const { user, ready, claimCertificate } = useAuth();
  const catalog = useCatalog();
  const [asked, setAsked] = useState(false);

  const course = DIRECTIONS.find((d) => d.id === courseId);
  const certificate = user?.certificates.find((c) => c.course_id === courseId);
  const lessons = catalog.lessons(courseId);
  const done = lessons.filter((l) => user?.completed.includes(l.id)).length;
  const claimable = Boolean(user && !certificate && catalog.course(courseId)?.is_complete && lessons.length && done === lessons.length);

  // Hamma dars tugagan, lekin sertifikat hali olinmagan bo'lsa, serverdan so'raladi
  useEffect(() => {
    if (claimable && !asked) void claimCertificate(courseId).finally(() => setAsked(true));
  }, [claimable, asked, courseId, claimCertificate]);

  const [canvas, canvasRef] = usePaper(certificate && course ? { name: certificate.name, course: course.name, about: course.about, instructor: certificate.teacher, date: formatDate(certificate.issued_at), badge: formatSerial(certificate.serial) } : null);

  if (!course) {
    return <MessagePage title="Sertifikat topilmadi" text="Bunday kurs yo'q yoki havola eskirgan." to="/courses" action="Kurslarni ko'rish" />;
  }
  if (!ready || !catalog.ready || (claimable && !asked)) return <Waiting />;
  if (!user) return <Navigate to={`/login?next=/certificate/${courseId}`} replace />;

  if (!certificate) return <NotYet name={user.name} course={course.name} about={course.about} done={done} total={lessons.length} to={catalog.link(courseId)} />;

  const downloadPDF = async () => {
    // PDF kutubxonasi og'ir, shuning uchun faqat kerak bo'lganda yuklanadi
    const pdf = await import('jspdf').catch(() => null);
    if (!pdf) return void toast.error("Yuklab bo'lmadi. Internetni tekshirib, qayta bosing.");
    if (!canvas) return;
    const doc = new pdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    doc.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, 297, 210, undefined, 'FAST');
    doc.save(`${course.name} - sertifikat.pdf`);
    toast.success('Sertifikat yuklab olindi');
  };

  const downloadImage = () => canvas?.toBlob((blob) => {
    if (!blob) return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${course.name} - sertifikat.png`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    toast.success('Rasm yuklab olindi');
  });

  // Qog'oz sichqoncha tomonga bir oz og'adi
  const tilt = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || calm()) return;
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--ry', `${(((e.clientX - box.left) / box.width - 0.5) * 7).toFixed(2)}deg`);
    e.currentTarget.style.setProperty('--rx', `${((0.5 - (e.clientY - box.top) / box.height) * 5).toFixed(2)}deg`);
  };
  const settle = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.style.removeProperty('--ry');
    e.currentTarget.style.removeProperty('--rx');
  };
  const button = 'flex h-14 items-center justify-center gap-2.5 rounded-full px-7 text-lg font-bold transition-colors duration-300';

  return (
    <div className="premium min-h-screen overflow-x-clip" style={NIGHT_WALL}>
      <style>{styles}</style>
      <Header />
      <main className="mx-auto max-w-[1180px] px-5 pb-20 pt-8 text-white sm:px-10 lg:pt-12">
        <h1 className="text-[clamp(2.25rem,6.6vw,5.25rem)] font-extrabold leading-[1.02] tracking-[-0.04em] [overflow-wrap:anywhere]">
          {['Tabriklaymiz,', `${certificate.name.trim().split(/\s+/)[0]}!`].map((word, i) => <span key={word}><span className="c-word"><span style={{ animationDelay: `${0.05 + i * 0.12}s` }}>{word}</span></span>{' '}</span>)}
        </h1>
        <p className="c-in mt-3 text-lg text-[#D5DFF7] sm:text-xl" style={{ animationDelay: '.3s' }}>{course.name} kursini tugatdingiz. Muhrdagi naqsh faqat sizning ismingizdan chiqqan, uni bosib ko'ring.</p>
        <div className="c-stage c-show relative mt-8 sm:mt-10" onPointerMove={tilt} onPointerLeave={settle}>
          <div className="c-paper relative rounded-lg sm:rounded-2xl">
            <canvas
              ref={canvasRef} width={W * SCALE} height={H * SCALE} role="img"
              aria-label={`Sertifikat: ${certificate.name}, ${course.name}, ${formatDate(certificate.issued_at)}, seriyasi ${formatSerial(certificate.serial)}`}
              className="block h-auto w-full rounded-lg sm:rounded-2xl"
            />
            <Seal name={certificate.name} />
          </div>
          <span aria-hidden="true" className="c-leaf is-left" />
          <span aria-hidden="true" className="c-leaf is-right" />
        </div>
        <div className="c-in relative mt-8 grid gap-3 sm:flex sm:flex-wrap" style={{ animationDelay: `${SEAL_AT}s` }}>
          <button type="button" onClick={() => void downloadPDF()} className={`${button} bg-[#F4B942] text-[#101B3F] hover:bg-[#FFCF6B]`}><Download aria-hidden="true" className="h-5 w-5" /> PDF yuklash</button>
          <button type="button" onClick={downloadImage} className={`${button} bg-[#2443A8] hover:bg-[#3158CC]`}><ImageDown aria-hidden="true" className="h-5 w-5" /> Rasm qilib saqlash</button>
          <Link to="/profile" className={`${button} hover:bg-[#1D2D6E]`}>Profilga o'tish</Link>
        </div>
      </main>
    </div>
  );
}
