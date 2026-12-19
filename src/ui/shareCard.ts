import type { Summary } from '../game/engine';
import type { Strings } from '../i18n';

const W = 1200;
const H = 630;
const GREEN = '#6cf5b0';
const RED = '#ff4d5e';
const MUTE = '#8a90a2';
const SANS = `'Inter','Pretendard Variable',Pretendard,system-ui,-apple-system,sans-serif`;
const MONO = `'JetBrains Mono',ui-monospace,Menlo,monospace`;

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
export async function renderShareCard(t: Strings, s: Summary, won: boolean, url: string): Promise<Blob> {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('canvas 2d를 쓸 수 없습니다');
  await document.fonts?.ready;

  ctx.fillStyle = '#07080b';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(108,245,176,0.06)';
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 40) (ctx.beginPath(), ctx.moveTo(x, 0), ctx.lineTo(x, H), ctx.stroke());
  for (let y = 0; y < H; y += 40) (ctx.beginPath(), ctx.moveTo(0, y), ctx.lineTo(W, y), ctx.stroke());

  const accent = won ? GREEN : RED;
  ctx.fillStyle = GREEN;
  ctx.font = `600 22px ${MONO}`;
  ctx.fillText('NOT_A_HUMAN.exe', 64, 80);

  // 체크박스 카드
  ctx.fillStyle = '#0f1117';
  ctx.strokeStyle = '#1f2330';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(64, 120, 520, 110, 18);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(96, 151, 48, 48, 8);
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (won) {
    ctx.moveTo(106, 176);
    ctx.lineTo(117, 188);
    ctx.lineTo(135, 162);
  } else {
    ctx.moveTo(108, 163);
    ctx.lineTo(132, 187);
    ctx.moveTo(132, 163);
    ctx.lineTo(108, 187);
  }
  ctx.stroke();
  ctx.fillStyle = '#e8eaf0';
  ctx.font = `700 34px ${SANS}`;
  ctx.fillText(t.checkbox, 170, 188);

  ctx.fillStyle = accent;
  ctx.font = `900 72px ${SANS}`;
  ctx.fillText(won ? t.survivedTitle : t.humanDetected, 64, 320);

  ctx.fillStyle = '#e8eaf0';
  ctx.font = `700 34px ${SANS}`;
  ctx.fillText(t.rank(s.avgHumanness), 64, 380);

  // 통계
  const stat = (x: number, label: string, value: string) => {
    ctx.fillStyle = MUTE;
    ctx.font = `500 22px ${SANS}`;
    ctx.fillText(label, x, 450);
    ctx.fillStyle = '#e8eaf0';
    ctx.font = `800 56px ${MONO}`;
    ctx.fillText(value, x, 515);
  };
  stat(64, t.roundsSurvived, `${s.roundsSurvived}/3`);
  stat(380, t.avgHuman, `${s.avgHumanness}%`);

  // 가장 인간 같았던 답
  if (s.mostHuman?.text) {
    ctx.fillStyle = '#0f1117';
    ctx.strokeStyle = '#1f2330';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(700, 120, 436, 330, 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = MUTE;
    ctx.font = `500 20px ${SANS}`;
    ctx.fillText(t.mostHuman, 732, 164);
    ctx.fillStyle = '#e8eaf0';
    ctx.font = `500 28px ${SANS}`;
    wrap(ctx, `“${s.mostHuman.text}”`, 372, 6).forEach((l, i) => ctx.fillText(l, 732, 214 + i * 38));
    ctx.fillStyle = RED;
    ctx.font = `700 22px ${MONO}`;
    ctx.fillText(`${s.mostHuman.humanness.score}% human`, 732, 424);
  }

  ctx.fillStyle = MUTE;
  ctx.font = `500 22px ${MONO}`;
  ctx.fillText(url.replace(/^https?:\/\//, '').replace(/\/$/, ''), 64, 586);

  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'));
}
