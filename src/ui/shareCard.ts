import type { Summary } from '../game/engine';
import type { Strings } from '../i18n';
import { MASK_INK, maskOf } from './masks';

const W = 1200;
const H = 630;
const TASK = '#2152e0';
const RED = '#cb2138';
const TEXT = '#1a2233';
const MUTE = '#576175';
const SANS = `'IBM Plex Sans KR','Apple SD Gothic Neo','Malgun Gothic',system-ui,sans-serif`;

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  // 한국어는 띄어쓰기가 드물 수 있어 글자 단위로 자른다.
  const lines: string[] = [];
  let line = '';
  for (const ch of text) {
    if (ctx.measureText(line + ch).width > maxWidth) {
      lines.push(line);
      line = ch.trimStart();
      if (lines.length === maxLines) break;
    } else line += ch;
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines && lines.join('').length < [...text].length) lines[maxLines - 1] = lines[maxLines - 1].slice(0, -1) + '…';
  return lines;
}

/** 결과를 1200×630(SNS 미리보기 비율) PNG로 그린다. */
export async function renderShareCard(t: Strings, s: Summary, won: boolean, url: string, humanId: number, daily: number | null): Promise<Blob> {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('canvas 2d를 쓸 수 없습니다');
  const title = won ? t.survivedTitle : t.caughtTitle;
  const rank = t.rank(s.avgHumanness);
  const quote = s.mostHuman?.text ? `“${s.mostHuman.text}”` : '';
  // 글꼴이 글자 묶음별로 나뉘어 있어, 그릴 글자를 알려줘야 필요한 조각을 받는다.
  const glyphs = [t.checkbox, title, rank, t.avgHuman, t.roundsSurvived, t.mostHuman, t.score, daily ? t.daily(daily) : '', t.points(s.score), quote].join('');
  await Promise.all([400, 600, 700].map((w) => document.fonts?.load(`${w} 32px 'IBM Plex Sans KR'`, glyphs))).catch(() => {});

  const text = (str: string, x: number, y: number, size: number, weight: number, color: string) => {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px ${SANS}`;
    ctx.fillText(str, x, y);
  };

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = won ? TASK : RED;
  ctx.fillRect(16, 16, W - 32, 206);
  text(t.checkbox, 56, 84, 34, 400, '#ffffff');
  text(title, 54, 172, 80, 700, '#ffffff');
  if (daily) {
    ctx.textAlign = 'right';
    text(t.daily(daily), W - 56, 84, 34, 400, '#ffffff');
    ctx.textAlign = 'left';
  }

  // 참가자 타일. 인간은 캡차에서 고른 타일처럼 줄이고 체크를 붙인다.
  const size = 178;
  for (let id = 0; id < 6; id++) {
    const x = 16 + (id % 3) * (size + 8);
    const y = 238 + Math.floor(id / 3) * (size + 8);
    const m = maskOf(id);
    const k = id === humanId ? 0.8 : 1;
    ctx.fillStyle = '#e4e8ef';
    ctx.fillRect(x, y, size, size);
    ctx.save();
    ctx.translate(x + (size * (1 - k)) / 2, y + (size * (1 - k)) / 2);
    ctx.scale((size * k) / 36, (size * k) / 36);
    ctx.fillStyle = m.bg;
    ctx.fillRect(0, 0, 36, 36);
    ctx.fillStyle = MASK_INK;
    ctx.fill(new Path2D(m.eyes));
    ctx.fill(new Path2D(m.mouth));
    ctx.restore();
    if (id === humanId) {
      ctx.fillStyle = RED;
      ctx.beginPath();
      ctx.arc(x + 28, y + 28, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(x + 16, y + 29);
      ctx.lineTo(x + 25, y + 38);
      ctx.lineTo(x + 41, y + 19);
      ctx.stroke();
    }
  }

  const left = 616;
  text(rank, left, 290, 42, 700, TEXT);
  const stat = (x: number, label: string, value: string) => {
    text(label, x, 338, 20, 400, MUTE);
    text(value, x, 388, 46, 700, TEXT);
  };
  stat(left, t.score, t.points(s.score));
  stat(left + 210, t.avgHuman, `${s.avgHumanness}%`);
  stat(left + 400, t.roundsSurvived, `${s.roundsSurvived}/3`);

  // 가장 인간 같았던 답
  if (quote && s.mostHuman) {
    text(`${t.mostHuman} (${s.mostHuman.humanness.score}%)`, left, 446, 22, 400, MUTE);
    ctx.fillStyle = TEXT;
    ctx.font = `600 28px ${SANS}`;
    wrap(ctx, quote, W - left - 48, 2).forEach((l, i) => ctx.fillText(l, left, 486 + i * 38));
  }

  text(url.replace(/^https?:\/\//, '').replace(/\/$/, ''), left, 592, 22, 400, MUTE);

  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'));
}
