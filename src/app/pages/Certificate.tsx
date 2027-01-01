import { PointerEvent, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { Download, ImageDown } from 'lucide-react';
import { toast } from 'sonner';
import { Header } from '../components/Header';
import { drawCertificate, formatDate, H, SCALE, W } from '../components/certificateImage';
import { MessagePage } from '../components/MessagePage';
import { Waiting } from '../components/Waiting';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { DIRECTIONS } from './Courses';
import '../styles/premium.css';

const EASE = 'cubic-bezier(.16, 1, .3, 1)';

const LEAF = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96'>${([[46, '#2443A8'], [18, '#1A2A6B']] as const).map(([r, fill]) => `<polygon fill='${fill}' points='${Array.from({ length: 16 }, (_, i) => {
    const radius = i % 2 ? r * 0.7654 : r;
    return `${(48 + radius * Math.cos((i * Math.PI) / 8)).toFixed(1)},${(48 + radius * Math.sin((i * Math.PI) / 8)).toFixed(1)}`;
  }).join(' ')}'/>`).join('')}</svg>`,
)}")`;

const styles = `
.c-stage { perspective: 1800px; }
.c-paper { transform: rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)); transition: transform .5s ${EASE}; box-shadow: 0 50px 90px -40px #050A24; }
.c-leaf { position: absolute; top: 0; bottom: 0; width: 50.2%; background-color: #1A2A6B; background-image: ${LEAF}; background-size: clamp(40px, 8vw, 96px) auto; pointer-events: none; backface-visibility: hidden; }
.c-leaf.is-left { left: 0; transform-origin: left; background-position: right center; border-right: 3px solid #F4B942; }
.c-leaf.is-right { right: 0; transform-origin: right; background-position: left center; border-left: 3px solid #F4B942; }
@media (prefers-reduced-motion: no-preference) {
  .c-leaf.is-left { animation: c-left 2.6s cubic-bezier(.65, 0, .2, 1) .6s both; }
  .c-leaf.is-right { animation: c-right 2.6s cubic-bezier(.65, 0, .2, 1) .6s both; }
  .c-in { animation: c-in 1s ${EASE} backwards; }
}
@media (prefers-reduced-motion: reduce) { .c-leaf { display: none; } .c-paper { transition: none; } }
@keyframes c-left { 90% { opacity: 1; } to { transform: rotateY(-112deg); opacity: 0; visibility: hidden; } }
@keyframes c-right { 90% { opacity: 1; } to { transform: rotateY(112deg); opacity: 0; visibility: hidden; } }
@keyframes c-in { from { opacity: 0; transform: translateY(32px); } }
`;

export function Certificate() {
  const { courseId = '' } = useParams<{ courseId: string }>();
  const { user, ready, claimCertificate } = useAuth();
  const catalog = useCatalog();
  const canvasRef = useRef<HTMLCanvasElement>(null);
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

  useEffect(() => {
    if (!certificate || !course) return;
    let cancelled = false;
    const data = { name: certificate.name, course: course.name, about: course.about, instructor: certificate.teacher, date: formatDate(certificate.issued_at), badge: `Raqami ${certificate.serial}` };
    const draw = () => {
      if (!cancelled && canvasRef.current) drawCertificate(canvasRef.current, data);
    };
    draw();
    // Shrift yuklangach, qayta chizamiz
    Promise.all([400, 500, 700, 800].map((w) => document.fonts.load(`${w} 40px Onest`, Object.values(data).join(' ')))).then(draw, draw);
    return () => { cancelled = true; };
  }, [certificate, course]);

  if (!course) {
    return <MessagePage title="Sertifikat topilmadi" text="Bunday kurs yo'q yoki havola eskirgan." to="/courses" action="Kurslarni ko'rish" />;
  }
  if (!ready || !catalog.ready || (claimable && !asked)) return <Waiting />;
  if (!user) return <Navigate to={`/login?next=/certificate/${courseId}`} replace />;

  if (!certificate) {
    return (
      <MessagePage
        title="Sertifikat hali tayyor emas"
        text={!lessons.length ? "Bu kursning darslari hali qo'shilmagan."
          : done < lessons.length ? `${lessons.length} ta darsdan ${done} tasini tugatdingiz. Qolganlarini yakunlasangiz, sertifikat shu yerda chiqadi.`
            : "Hozirgi hamma darsni tugatdingiz. Kursga oxirgi dars qo'shilgach, sertifikat shu yerda chiqadi."}
        to={catalog.link(courseId)}
        action="Kursga qaytish"
      >
        {lessons.length > 0 && (
          <div className="mt-6 h-3 overflow-hidden rounded-full bg-[#DAE2F0]">
            <div className="h-full bg-[#17A3A0]" style={{ width: `${(done / lessons.length) * 100}%` }} />
          </div>
        )}
      </MessagePage>
    );
  }

  const downloadPDF = async () => {
    // PDF kutubxonasi og'ir, shuning uchun faqat kerak bo'lganda yuklanadi
    const pdf = await import('jspdf').catch(() => null);
    if (!pdf) return void toast.error("Yuklab bo'lmadi. Internetni tekshirib, qayta bosing.");
    if (!canvasRef.current) return;
    const doc = new pdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    doc.addImage(canvasRef.current.toDataURL('image/png'), 'PNG', 0, 0, 297, 210, undefined, 'FAST');
    doc.save(`${course.name} - sertifikat.pdf`);
    toast.success('Sertifikat yuklab olindi');
  };

  const downloadImage = () => canvasRef.current?.toBlob((blob) => {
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
    if (e.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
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
    <div className="premium min-h-screen overflow-x-clip" style={{ background: '#101B4D' }}>
      <style>{styles}</style>
      <Header />
      <main className="mx-auto max-w-[1180px] px-5 pb-20 pt-8 text-white sm:px-10 lg:pt-12">
        <h1 className="text-[clamp(2.25rem,6vw,4.5rem)] font-extrabold leading-[1.02] tracking-[-0.04em] [overflow-wrap:anywhere]">Tabriklaymiz, {certificate.name.trim().split(/\s+/)[0]}!</h1>
        <p className="mt-3 text-lg text-[#D5DFF7] sm:text-xl">{course.name} kursini tugatdingiz. Muhrdagi naqsh faqat sizning ismingizdan chiqqan.</p>
        <div className="c-stage relative mt-8 sm:mt-10" onPointerMove={tilt} onPointerLeave={settle}>
          <div className="c-paper overflow-hidden rounded-lg sm:rounded-2xl">
            <canvas
              ref={canvasRef} width={W * SCALE} height={H * SCALE} role="img"
              aria-label={`Sertifikat: ${certificate.name}, ${course.name}, ${formatDate(certificate.issued_at)}, raqami ${certificate.serial}`}
              className="block h-auto w-full"
            />
          </div>
          <span aria-hidden="true" className="c-leaf is-left" />
          <span aria-hidden="true" className="c-leaf is-right" />
        </div>
        <div className="c-in relative mt-8 grid gap-3 sm:flex sm:flex-wrap" style={{ animationDelay: '2s' }}>
          <button type="button" onClick={() => void downloadPDF()} className={`${button} bg-[#F4B942] text-[#101B3F] hover:bg-[#FFCF6B]`}><Download aria-hidden="true" className="h-5 w-5" /> PDF yuklash</button>
          <button type="button" onClick={downloadImage} className={`${button} bg-[#2443A8] hover:bg-[#3158CC]`}><ImageDown aria-hidden="true" className="h-5 w-5" /> Rasm qilib saqlash</button>
          <Link to="/profile" className={`${button} hover:bg-[#1D2D6E]`}>Profilga o'tish</Link>
        </div>
      </main>
    </div>
  );
}
