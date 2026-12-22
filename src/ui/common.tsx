import type { Player } from '../game/engine';
import type { Humanness } from '../game/humanness';
import type { Strings } from '../i18n';
import { MASK_INK, maskOf } from './masks';

/** 자리마다 고정된 얼굴. 사람도 기계 얼굴을 쓰므로 생김새로는 구분이 안 된다. */
export function Face({ id, blink = false, className = '' }: { id: number; blink?: boolean; className?: string }) {
  const m = maskOf(id);
  return (
    <svg viewBox="0 0 36 36" className={`block ${className}`} aria-hidden>
      <rect width="36" height="36" fill={m.bg} />
      <path d={m.eyes} fill={MASK_INK} className={blink ? 'eye-blink' : ''} />
      <path d={m.mouth} fill={MASK_INK} />
    </svg>
  );
}

export function Avatar({ p, size = 36 }: { p: Player; size?: number }) {
  return (
    <span className="block shrink-0" style={{ width: size, height: size }}>
      <Face id={p.id} />
    </span>
  );
}

export function CheckBadge({ className = '', tone = 'task' }: { className?: string; tone?: 'task' | 'human' }) {
  return (
    <span className={`tile-check absolute left-0 top-0 grid size-6 place-items-center rounded-full text-white ${tone === 'human' ? 'bg-human' : 'bg-task'} ${className}`}>
      <Check className="size-4" />
    </span>
  );
}

export function Check({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="3.4" aria-hidden>
      <path d="M5 12.5l4.5 4.5L19 7" />
    </svg>
  );
}

export function meterColor(score: number) {
  return score < 35 ? 'var(--color-machine)' : score < 60 ? 'var(--color-warn)' : 'var(--color-human)';
}

/** zones를 켜면 색이 바뀌는 경계(35, 60)에 눈금을 그린다. */
export function MeterBar({ score, height = 6, zones = false }: { score: number; height?: number; zones?: boolean }) {
  return (
    <div className="relative w-full overflow-hidden bg-page" style={{ height }}>
      <div className="h-full transition-[width,background-color] duration-300" style={{ width: `${score}%`, background: meterColor(score) }} />
      {zones && [35, 60].map((x) => <span key={x} className="absolute inset-y-0 w-0.5 bg-sheet" style={{ left: `${x}%` }} />)}
    </div>
  );
}

/** 점수를 올리거나 내린 이유를 보여준다. */
export function SignalChips({ h, t, max = 4 }: { h: Humanness; t: Strings; max?: number }) {
  const hits = [...h.hits].sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight)).slice(0, max);
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[13px] tabular-nums">
      {hits.map((x) => (
        <span key={x.signal} className={x.weight > 0 ? 'text-human' : 'text-machine'}>
          {t.signals[x.signal]}{' '}
          <b className="font-semibold">
            {x.weight > 0 ? '+' : ''}
            {x.weight}
          </b>
        </span>
      ))}
    </div>
  );
}

export function Dots() {
  return (
    <span className="dots" aria-hidden>
      <span />
      <span />
      <span />
    </span>
  );
}
