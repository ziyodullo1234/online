import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { Download } from 'lucide-react';
import jsPDF from 'jspdf';
import { toast } from 'sonner';
import { Header } from '../components/Header';
import { MessagePage } from '../components/MessagePage';
import { Waiting } from '../components/Waiting';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { DIRECTIONS } from './Courses';
import '../styles/premium.css';

const W = 1188; // A4 yotiq, 297 x 210 mm
const H = 840;
const SCALE = 2;
const PANEL = 280;
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];

interface CertificateData { name: string; course: string; instructor: string; date: string; serial: number }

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

/** Ekrandagi sertifikat ham, PDF ham shu bitta chizmadan olinadi. */
function drawCertificate(canvas: HTMLCanvasElement, data: CertificateData) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  // Chap tomondagi koshin naqshi
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, PANEL, H);
  ctx.clip();
  ctx.fillStyle = '#0F1B4A';
  ctx.fillRect(0, 0, PANEL, H);
  const colors = ['#2443A8', '#3158CC', '#1C3485', '#17A3A0', '#2443A8', '#F4B942', '#1C3485'];
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 2; col++) {
      const x = 70 + col * 140;
      const y = 70 + row * 140;
      drawStar(ctx, x, y, 68, colors[(row * 2 + col * 3) % colors.length]);
      drawStar(ctx, x, y, 28, '#14235C');
    }
  }
  ctx.restore();

  const left = PANEL + 80;
  const maxWidth = W - left - 70;
  const text = (value: string, y: number, size: number, weight: number, color: string) => {
    let fitted = size;
    do {
      ctx.font = `${weight} ${fitted}px Onest, system-ui, sans-serif`;
      fitted -= 1;
    } while (ctx.measureText(value).width > maxWidth && fitted > 14);
    ctx.fillStyle = color;
    ctx.fillText(value, left, y);
  };

  text('Sertifikat', 170, 76, 800, '#14235C');
  text('Ushbu sertifikat quyidagi shaxsga beriladi:', 285, 22, 400, '#56617F');
  text(data.name, 350, 54, 700, '#2443A8');
  text('Quyidagi kursni muvaffaqiyatli yakunlagani uchun:', 440, 22, 400, '#56617F');
  text(data.course, 492, 36, 700, '#101B3F');

  ctx.fillStyle = '#F4B942';
  ctx.fillRect(left, 610, 90, 6);
  if (data.instructor) text(`O'qituvchi: ${data.instructor}`, 664, 22, 500, '#101B3F');
  text(`Sana: ${data.date}, raqami: ${data.serial}`, 700, 22, 500, '#101B3F');
  text("Erkinov O'quv markazi", 760, 26, 800, '#14235C');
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
    const data = { name: certificate.name, course: course.name, instructor: certificate.teacher, date: formatDate(certificate.issued_at), serial: certificate.serial };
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

  return (
    <div className="premium min-h-screen">
      <Header />
      <main className="mx-auto max-w-5xl px-5 py-12">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <h1 className="text-4xl font-extrabold tracking-[-0.03em] md:text-5xl">Tabriklaymiz, {certificate.name}!</h1>
            <p className="mt-2 text-lg text-[#56617F]">Kursni yakunladingiz. Sertifikatingiz tayyor.</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <button type="button" onClick={downloadPDF} className="flex h-12 items-center gap-2 rounded-lg bg-[#2443A8] px-6 font-semibold text-white transition-colors hover:bg-[#14235C]">
              <Download className="h-5 w-5" /> PDF yuklash
            </button>
            <Link to="/profile" className="flex h-12 items-center rounded-lg border border-[#8C99B8] bg-white px-6 font-semibold transition-colors hover:border-[#2443A8] hover:text-[#2443A8]">Profilga o'tish</Link>
          </div>
        </div>
        <canvas
          ref={canvasRef}
          width={W * SCALE}
          height={H * SCALE}
          role="img"
          aria-label={`Sertifikat: ${certificate.name}, ${course.name}, ${formatDate(certificate.issued_at)}, raqami ${certificate.serial}`}
          className="mt-8 h-auto w-full rounded-lg border border-[#DAE2F0]"
        />
      </main>
    </div>
  );
}
