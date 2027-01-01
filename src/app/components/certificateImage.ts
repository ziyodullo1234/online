import { CENTER, makeLayers, starShape } from './rosette';

// Sertifikat chizmasi: sertifikat sahifasi va bosh sahifadagi namuna bitta shu koddan olinadi.

export const W = 1188; // A4 yotiq, 297 x 210 mm
export const H = 840;
export const SCALE = 2;
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];

export interface CertificateData { name: string; course: string; about: string; instructor: string; date: string; /** Ravoq ostidagi yozuv: seriya yoki "Namuna" */ badge: string }

const LAPIS = '#14235C';
const SAFFRON = '#F4B942';
// Naqsh halqalari: yonma-yon turgan ikkitasi hech qachon bir xil bo'lmaydi
export const RINGS = ['#3158CC', '#F4F7FB', '#17A3A0', '#101B4D', '#F4B942', '#2443A8', '#F4F7FB', '#17A3A0', '#101B4D', '#3158CC'];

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
export function drawCertificate(canvas: HTMLCanvasElement, data: CertificateData) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const base = () => ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  base();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);
  // Oq tomonda zo'rg'a sezilib turadigan bosma naqsh
  for (let row = 0; row < 10; row++) {
    for (let col = 0; col < 8; col++) {
      drawStar(ctx, 46 + col * 96, 36 + row * 96, 46, '#F4F7FD');
      drawStar(ctx, 46 + col * 96, 36 + row * 96, 18, '#FFFFFF');
    }
  }

  // O'ng tomon: koshinli devor, uning ichida to'q ko'k ravoq. Muhr markazi bosh sahifadagi namunaga ham bog'liq.
  const cx = 944;
  const wall = 700;
  const mosaic = (fill: string, gems: string[]) => {
    for (let row = 0; row < 14; row++) {
      for (let col = -4; col <= 4; col++) {
        drawStar(ctx, cx + col * 64, 12 + row * 64, 31, fill);
        drawStar(ctx, cx + col * 64, 12 + row * 64, 12, gems[Math.abs(col + row * 2) % gems.length]);
      }
    }
  };
  ctx.save();
  ctx.beginPath();
  ctx.rect(wall, 0, W - wall, H);
  ctx.clip();
  ctx.fillStyle = LAPIS;
  ctx.fillRect(wall, 0, W - wall, H);
  mosaic('#2F56C8', [SAFFRON, '#FFFFFF', '#1FB5B0']);
  const ax = 722;
  const aw = 444;
  archPath(ctx, ax, 36, aw, H + 20);
  ctx.fillStyle = '#101B4D';
  ctx.fill();
  ctx.save();
  ctx.clip();
  mosaic('#1A2A6B', ['#101B4D']);
  ctx.restore();
  archPath(ctx, ax, 36, aw, H + 20);
  ctx.strokeStyle = SAFFRON;
  ctx.lineWidth = 7;
  ctx.stroke();
  archPath(ctx, ax + 14, 54, aw - 28, H + 20);
  ctx.strokeStyle = '#5E78D6';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = SAFFRON;
  ctx.fillRect(wall - 6, 0, 6, H);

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
  ctx.arc(cx, cy, 214, 0, Math.PI * 2);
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

  // Seriya ravoq ostida: ikki yonida kichik yulduz
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 36px Onest, system-ui, sans-serif';
  ctx.letterSpacing = '3px';
  const half = ctx.measureText(data.badge).width / 2;
  ctx.fillText(data.badge, cx + 1.5, 752);
  ctx.letterSpacing = '0px';
  drawStar(ctx, cx - half - 30, 739, 10, SAFFRON);
  drawStar(ctx, cx + half + 30, 739, 10, SAFFRON);
  ctx.textAlign = 'left';

  // Chap tomon: matn
  const left = 72;
  const width = 584;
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
  text('Sertifikat', 272, 118, 800, LAPIS);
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
  ctx.fillRect(left + 340, 718, 244, 2);
  text(data.instructor || "O'quv markazi rahbari", 756, 24, 700, '#101B3F', 300);
  text(data.instructor ? "O'qituvchi" : 'Imzo', 786, 20, 500, '#56617F', 300);
  ctx.fillStyle = '#101B3F';
  ctx.font = '700 24px Onest, system-ui, sans-serif';
  ctx.fillText(data.date, left + 340, 756);
  ctx.fillStyle = '#56617F';
  ctx.font = '500 20px Onest, system-ui, sans-serif';
  ctx.fillText('Berilgan sana', left + 340, 786);
}

export const formatDate = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-yil ${d.getDate()}-${MONTHS[d.getMonth()]}`;
};

/** Bazadagi tartib raqami seriyaga aylanadi: 1001 -> AC 0001001 */
export const formatSerial = (serial: number | string) => `AC ${String(serial).padStart(7, '0')}`;
