import { PointerEvent, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { Download, ImageDown } from 'lucide-react';
import jsPDF from 'jspdf';
import { toast } from 'sonner';
import { Header } from '../components/Header';
import { CENTER, makeLayers, starShape } from '../components/rosette';
import { MessagePage } from '../components/MessagePage';
import { Waiting } from '../components/Waiting';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { DIRECTIONS } from './Courses';
import '../styles/premium.css';

const W = 1188; // A4 yotiq, 297 x 210 mm
const H = 840;
const SCALE = 2;
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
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

interface CertificateData { name: string; course: string; about: string; instructor: string; date: string; serial: number }

const LAPIS = '#14235C';
const SAFFRON = '#F4B942';
// Naqsh halqalari: yonma-yon turgan ikkitasi hech qachon bir xil bo'lmaydi
const RINGS = ['#3158CC', '#F4F7FB', '#17A3A0', '#101B4D', '#F4B942', '#2443A8', '#F4F7FB', '#17A3A0', '#101B4D', '#3158CC'];

function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const radius = i % 2 ? r * 0.7654 : r;
    const angle = (i * Math.PI) / 8;
    ctx.lineTo(x + radius * Math.cos(angle), y + radius * Math.sin(angle));
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

/** Peshtoq: pastdan ko'tarilib, tepada uchli ravoq bo'lib tugaydi */
function archPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, bottom: number) {
  const spring = y + w * 0.62;
  ctx.beginPath();
  ctx.moveTo(x, bottom);
  ctx.lineTo(x, spring);
  ctx.bezierCurveTo(x, y + w * 0.3, x + w * 0.3, y + w * 0.17, x + w / 2, y);
  ctx.bezierCurveTo(x + w * 0.7, y + w * 0.17, x + w, y + w * 0.3, x + w, spring);
  ctx.lineTo(x + w, bottom);
  ctx.closePath();
}

/** Ekrandagi sertifikat ham, PDF va rasm ham shu bitta chizmadan olinadi. */
function drawCertificate(canvas: HTMLCanvasElement, data: CertificateData) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const base = () => ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  base();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  // O'ngdagi peshtoq va uning koshinlari
  const ax = 764;
  const aw = 360;
  const cx = ax + aw / 2;
  archPath(ctx, ax, 56, aw, H);
  ctx.fillStyle = LAPIS;
  ctx.fill();
  ctx.save();
  archPath(ctx, ax + 16, 78, aw - 32, H);
  ctx.clip();
  ctx.fillStyle = '#1A2A6B';
  ctx.fillRect(ax, 0, aw, H);
  for (let row = 0; row < 13; row++) {
    for (let col = -3; col <= 3; col++) {
      drawStar(ctx, cx + col * 64, 72 + row * 64, 31, '#2443A8');
      drawStar(ctx, cx + col * 64, 72 + row * 64, 12, '#1A2A6B');
    }
  }
  ctx.restore();
  archPath(ctx, ax + 16, 78, aw - 32, H + 20);
  ctx.strokeStyle = SAFFRON;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Muhr: ismdan chiqqan shaxsiy naqsh, profildagi bilan bir xil shakl
  const cy = 430;
  const spin = (degrees: number, size: number) => {
    base();
    ctx.translate(cx, cy);
    ctx.scale(size, size);
    ctx.rotate((degrees * Math.PI) / 180);
    ctx.translate(-CENTER, -CENTER);
  };
  const size = 212 / 200;
  base();
  ctx.beginPath();
  ctx.arc(cx, cy, 222, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  makeLayers(data.name).forEach((layer, i) => {
    const color = RINGS[i % RINGS.length];
    spin(layer.base, size);
    ctx.fillStyle = color;
    ctx.fill(new Path2D(layer.path));
    ctx.fillStyle = color === '#F4F7FB' || color === SAFFRON ? LAPIS : '#FFFFFF';
    ctx.fill(new Path2D(layer.marks));
  });
  spin(0, size);
  ctx.fillStyle = SAFFRON;
  ctx.fill(new Path2D(starShape(8, 52, 0.7654)));
  base();
  const initials = data.name.trim().split(/\s+/).map((n) => n[0] ?? '').slice(0, 2).join('').toUpperCase();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#101B3F';
  ctx.font = '800 36px Onest, system-ui, sans-serif';
  ctx.fillText(initials, cx, cy + 13);

  // Raqam peshtoq ostida
  ctx.fillStyle = LAPIS;
  ctx.beginPath();
  ctx.roundRect(cx - 92, 716, 184, 68, 34);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 26px Onest, system-ui, sans-serif';
  ctx.fillText(`Raqami ${data.serial}`, cx, 759);
  ctx.textAlign = 'left';

  // Chap tomon: matn
  const left = 72;
  const width = 650;
  const text = (value: string, y: number, px: number, weight: number, color: string, max = width) => {
    let fitted = px;
    do ctx.font = `${weight} ${fitted}px Onest, system-ui, sans-serif`; while (ctx.measureText(value).width > max && --fitted > 14);
    ctx.fillStyle = color;
    ctx.fillText(value, left, y);
  };
  drawStar(ctx, left + 27, 99, 27, SAFFRON);
  ctx.fillStyle = '#101B3F';
  ctx.textAlign = 'center';
  ctx.font = '800 25px Onest, system-ui, sans-serif';
  ctx.fillText('E', left + 27, 108);
  ctx.textAlign = 'left';
  ctx.fillStyle = LAPIS;
  ctx.font = '800 27px Onest, system-ui, sans-serif';
  ctx.fillText("Erkinov O'quv markazi", left + 70, 108);

  ctx.letterSpacing = '-4px';
  text('Sertifikat', 268, 108, 800, LAPIS);
  ctx.letterSpacing = '0px';
  text('Ushbu sertifikat bilan taqdirlanadi', 336, 24, 500, '#56617F');
  ctx.letterSpacing = '-1.5px';
  // Uzun ism ikki qatorga bo'linadi, maydalashib ketmaydi
  const words = data.name.trim().split(/\s+/);
  ctx.font = '800 64px Onest, system-ui, sans-serif';
  const long = words.length > 1 && ctx.measureText(data.name).width > width;
  text(long ? words[0] : data.name, 414, 64, 800, '#2443A8');
  if (long) text(words.slice(1).join(' '), 482, 64, 800, '#2443A8');
  ctx.letterSpacing = '0px';
  const y = long ? 540 : 486;
  text(`"${data.course}" kursini to'liq tugatgani uchun.`, y, 29, 700, '#101B3F');
  text(data.about, y + 38, 24, 500, '#56617F');

  // Imzo va sana
  ctx.fillStyle = LAPIS;
  ctx.fillRect(left, 718, 300, 2);
  ctx.fillRect(left + 350, 718, 250, 2);
  text(data.instructor || "O'quv markazi rahbari", 756, 24, 700, '#101B3F', 300);
  text(data.instructor ? "O'qituvchi" : 'Imzo', 786, 20, 500, '#56617F', 300);
  ctx.fillStyle = '#101B3F';
  ctx.font = '700 24px Onest, system-ui, sans-serif';
  ctx.fillText(data.date, left + 350, 756);
  ctx.fillStyle = '#56617F';
  ctx.font = '500 20px Onest, system-ui, sans-serif';
  ctx.fillText('Berilgan sana', left + 350, 786);
}

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-yil ${d.getDate()}-${MONTHS[d.getMonth()]}`;
};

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
    const data = { name: certificate.name, course: course.name, about: course.about, instructor: certificate.teacher, date: formatDate(certificate.issued_at), serial: certificate.serial };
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

  const downloadPDF = () => {
    if (!canvasRef.current) return;
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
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
          <button type="button" onClick={downloadPDF} className={`${button} bg-[#F4B942] text-[#101B3F] hover:bg-[#FFCF6B]`}><Download aria-hidden="true" className="h-5 w-5" /> PDF yuklash</button>
          <button type="button" onClick={downloadImage} className={`${button} bg-[#2443A8] hover:bg-[#3158CC]`}><ImageDown aria-hidden="true" className="h-5 w-5" /> Rasm qilib saqlash</button>
          <Link to="/profile" className={`${button} hover:bg-[#1D2D6E]`}>Profilga o'tish</Link>
        </div>
      </main>
    </div>
  );
}
