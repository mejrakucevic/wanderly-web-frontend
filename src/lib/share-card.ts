import { countryFlag } from './countries';
import { projectRoute, type StoryPoint } from './story';

/**
 * The trip as one picture (1080 × 1728) for sharing: cover, route, title, place, dates and two
 * numbers. It never holds diary text, costs or other people's names.
 */
export type ShareCardInput = { cover: string | null; title: string; place: string; dates: string; facts: string; route: StoryPoint[]; country: string | null };

const W = 1080;
const H = 1728;

/** The image, or null when it can't be loaded within 8 seconds (the picture is then made without it). */
function loadImage(src: string) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    window.setTimeout(() => resolve(null), 8000);
    const image = new Image();
    image.crossOrigin = 'anonymous'; // so the canvas can still be saved
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

/** Lines of at most `max` px wide, at most `lines` of them (the last one shortened with …). */
function wrap(context: CanvasRenderingContext2D, text: string, max: number, lines: number) {
  const words = text.split(/\s+/);
  const result: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (context.measureText(next).width <= max || !line) line = next;
    else { result.push(line); line = word; }
  }
  if (line) result.push(line);
  if (result.length > lines) {
    const kept = result.slice(0, lines);
    let last = kept[lines - 1];
    while (last.length && context.measureText(`${last}…`).width > max) last = last.slice(0, -1);
    kept[lines - 1] = `${last}…`;
    return kept;
  }
  return result;
}

export async function drawShareCard(input: ShareCardInput, colors: { passport: string; gold: string }) {
  await Promise.race([document.fonts?.ready, new Promise((resolve) => window.setTimeout(resolve, 2000))]);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Your browser can’t make pictures.');
  const family = getComputedStyle(document.body).fontFamily;
  c.fillStyle = colors.passport;
  c.fillRect(0, 0, W, H);
  const cover = input.cover ? await loadImage(input.cover) : null;
  if (cover) {
    const scale = Math.max(W / cover.width, H / cover.height);
    c.drawImage(cover, (W - cover.width * scale) / 2, (H - cover.height * scale) / 2, cover.width * scale, cover.height * scale);
  }
  c.fillStyle = 'rgba(26, 16, 38, 0.55)';
  c.fillRect(0, 0, W, H);

  c.fillStyle = colors.gold;
  c.font = `800 40px ${family}`;
  c.letterSpacing = '12px';
  c.fillText('WANDERLY', 72, 120);
  c.letterSpacing = '0px';
  if (input.country) {
    c.font = `80px ${family}`;
    c.textAlign = 'right';
    c.fillText(countryFlag(input.country), W - 72, 135);
    c.textAlign = 'left';
  }

  if (input.route.length > 1) {
    const box = { x: 72, y: 260, w: W - 144, h: 640 };
    const points = projectRoute(input.route, box.w, box.h, 40).map((p) => ({ x: p.x + box.x, y: p.y + box.y }));
    c.strokeStyle = '#FFFFFF';
    c.lineWidth = 8;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.beginPath();
    points.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
    c.stroke();
    points.forEach((p, i) => {
      c.beginPath();
      c.arc(p.x, p.y, i === 0 || i === points.length - 1 ? 18 : 12, 0, Math.PI * 2);
      c.fillStyle = colors.gold;
      c.fill();
      c.lineWidth = 5;
      c.stroke();
    });
  }

  c.fillStyle = '#FFFFFF';
  c.font = `800 92px ${family}`;
  const titleLines = wrap(c, input.title, W - 144, 2);
  let y = H - 300 - (titleLines.length - 1) * 104;
  for (const line of titleLines) { c.fillText(line, 72, y); y += 104; }
  c.font = `500 44px ${family}`;
  c.fillText(wrap(c, input.place, W - 144, 1)[0], 72, H - 236);
  c.fillText(input.dates, 72, H - 180);
  c.fillStyle = colors.gold;
  c.font = `700 44px ${family}`;
  c.fillText(wrap(c, input.facts, W - 144, 1)[0], 72, H - 120);

  return new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The picture could not be made.'))), 'image/png'));
}
