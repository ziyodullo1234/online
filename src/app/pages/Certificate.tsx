import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { Download } from 'lucide-react';
import jsPDF from 'jspdf';
import { toast } from 'sonner';
import { Header } from '../components/Header';
import { MessagePage } from '../components/MessagePage';
import { useAuth } from '../context/AuthContext';
import { Course, mockCourses } from '../data/mockData';
import '../styles/premium.css';

const W = 1188; // A4 yotiq, 297 x 210 mm
const H = 840;
const SCALE = 2;
const PANEL = 280;
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];

interface CertificateData { name: string; course: string; instructor: string; date: string }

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
  text(`O'qituvchi: ${data.instructor}`, 664, 22, 500, '#101B3F');
  text(`Sana: ${data.date}`, 700, 22, 500, '#101B3F');
  text('EduPlatform', 760, 26, 800, '#14235C');
}

export function Certificate() {
  const { courseId } = useParams<{ courseId: string }>();
  const { user, issueCertificate } = useAuth();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [today] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-yil ${d.getDate()}-${MONTHS[d.getMonth()]}`;
  });

  // Darslar va ustoz mockData.ts ga hali qo'shilmagan bo'lishi mumkin
  const course: (Course & { lessons?: unknown[]; instructor?: string }) | undefined = mockCourses.find((c) => c.id === courseId);
  const progress = courseId ? user?.progress[courseId] : undefined;
  const total = course?.lessons?.length ?? 0;
  const done = progress?.completedLessons.length ?? 0;
  const completed = total > 0 && done === total;
  const issued = !!progress?.certificateIssued;

  useEffect(() => {
    if (courseId && completed && !issued) issueCertificate(courseId);
  }, [courseId, completed, issued]);

  const name = user?.name ?? '';
  const title = course?.titleUz ?? '';
  const instructor = course?.instructor ?? '';

  useEffect(() => {
    if (!completed) return;
    let cancelled = false;
    const draw = () => {
      if (!cancelled && canvasRef.current) drawCertificate(canvasRef.current, { name, course: title, instructor, date: today });
    };
    draw();
    // Shrift yuklangach, qayta chizamiz
    Promise.all([400, 500, 700, 800].map((w) => document.fonts.load(`${w} 40px Onest`, `Sertifikat ${name} ${title} ${instructor}`))).then(draw, draw);
    return () => { cancelled = true; };
  }, [completed, name, title, instructor, today]);

  if (!user) return <Navigate to="/login" replace />;

  if (!course) {
    return <MessagePage title="Sertifikat topilmadi" text="Bunday kurs yo'q yoki havola eskirgan." to="/courses" action="Kurslarni ko'rish" />;
  }

  if (!completed) {
    return (
      <MessagePage
        title="Sertifikat hali tayyor emas"
        text={total ? `${total} ta darsdan ${done} tasini tugatdingiz. Qolganlarini yakunlasangiz, sertifikat shu yerda chiqadi.` : "Bu kursning darslari hali qo'shilmagan."}
        to={`/course/${course.id}`}
        action="Kursga qaytish"
      >
        {total > 0 && (
          <div className="mt-6 h-3 overflow-hidden rounded-full bg-[#DAE2F0]">
            <div className="h-full bg-[#17A3A0]" style={{ width: `${(done / total) * 100}%` }} />
          </div>
        )}
      </MessagePage>
    );
  }

  const downloadPDF = () => {
    if (!canvasRef.current) return;
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    doc.addImage(canvasRef.current.toDataURL('image/png'), 'PNG', 0, 0, 297, 210, undefined, 'FAST');
    doc.save(`${course.titleUz.replace(/[\\/:*?"<>|]/g, '')} - sertifikat.pdf`);
    toast.success('Sertifikat yuklab olindi');
  };

  return (
    <div className="premium min-h-screen">
      <Header />
      <main className="mx-auto max-w-5xl px-5 py-12">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <h1 className="text-4xl font-extrabold tracking-[-0.03em] md:text-5xl">Tabriklaymiz, {user.name}!</h1>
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
          aria-label={`Sertifikat: ${user.name}, ${course.titleUz}, o'qituvchi ${course.instructor}, ${today}`}
          className="mt-8 h-auto w-full rounded-lg border border-[#DAE2F0]"
        />
      </main>
    </div>
  );
}
