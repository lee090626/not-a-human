import type { Player } from '../game/engine';
import type { Humanness } from '../game/humanness';
import type { Strings } from '../i18n';

const AVATAR_COLORS = ['#6cf5b0', '#7aa2ff', '#c98bff', '#ffb86b', '#5ee0ff', '#ff8fb1'];

/** 코드네임마다 고정된 색의 기하학 아바타. 사람도 똑같이 생겨서 구분이 안 된다. */
export function Avatar({ p, size = 36, dim = false }: { p: Player; size?: number; dim?: boolean }) {
  const color = AVATAR_COLORS[p.id % AVATAR_COLORS.length];
  const shape = p.name.charCodeAt(0) % 3;
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" className={dim ? 'opacity-30 grayscale' : ''} aria-hidden>
      <rect width="36" height="36" rx="9" fill="#141824" stroke={color} strokeOpacity="0.5" />
      {shape === 0 && <circle cx="18" cy="18" r="8" fill="none" stroke={color} strokeWidth="2.5" />}
      {shape === 1 && <rect x="11" y="11" width="14" height="14" rx="2" fill="none" stroke={color} strokeWidth="2.5" transform="rotate(45 18 18)" />}
      {shape === 2 && <path d="M18 9 L27 25 L9 25 Z" fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />}
      <circle cx="18" cy="18" r="2.5" fill={color} />
    </svg>
  );
}

export function meterColor(score: number) {
  return score < 35 ? 'var(--color-machine)' : score < 60 ? 'var(--color-warn)' : 'var(--color-human)';
}

export function MeterBar({ score, height = 6 }: { score: number; height?: number }) {
  return (
    <div className="w-full overflow-hidden rounded-full bg-line" style={{ height }}>
      <div className="h-full rounded-full transition-[width,background-color] duration-300" style={{ width: `${score}%`, background: meterColor(score) }} />
    </div>
  );
}

/** 점수를 올리거나 내린 이유를 칩으로 보여준다. */
export function SignalChips({ h, t, max = 4 }: { h: Humanness; t: Strings; max?: number }) {
  const hits = [...h.hits].sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight)).slice(0, max);
  return (
    <div className="flex flex-wrap gap-1">
      {hits.map((x) => (
        <span
          key={x.signal}
          className="rounded-md border px-1.5 py-0.5 font-mono text-[11px]"
          style={{
            borderColor: x.weight > 0 ? 'rgba(255,77,94,.35)' : 'rgba(108,245,176,.35)',
            color: x.weight > 0 ? '#ff8b96' : '#8ff7c3',
          }}
        >
          {x.weight > 0 ? '+' : ''}
          {x.weight} {t.signals[x.signal]}
        </span>
      ))}
    </div>
  );
}

export function Dots() {
  return (
    <span className="dots font-mono">
      <span>●</span>
      <span>●</span>
      <span>●</span>
    </span>
  );
}
