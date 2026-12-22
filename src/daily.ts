/** 오늘의 문제: 같은 날짜면 누구나 같은 참가자, 질문, 미션을 만난다. 결과는 이 브라우저에만 저장한다. */
export interface DailyResult {
  date: string;
  score: number;
  won: boolean;
  /** 이날까지 하루도 빠지지 않고 끝낸 날 수. 이기지 않아도 센다. */
  streak: number;
}

const KEY = 'daily';
/** 1회차 날짜. 바꾸면 이미 공유된 회차 번호와 어긋난다. */
const FIRST_DAY = '2026-12-22';
const DAY = 86_400_000;

const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);

/** 기기 시간 기준 오늘(YYYY-MM-DD). */
export function today(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

/** 몇 회차인지(1부터). */
export const dailyNumber = (date: string) => Math.max(1, daysBetween(FIRST_DAY, date) + 1);

/** 기기 시간으로 다음 자정까지 남은 시간(HH:MM:SS). */
export function untilTomorrow(now = new Date()): string {
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const s = Math.ceil((midnight.getTime() - now.getTime()) / 1000);
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, '0')).join(':');
}

/** 날짜 문자열을 난수 시드로(FNV-1a). */
export function dailySeed(date: string): number {
  let h = 0x811c9dc5;
  for (const ch of `not-a-human:${date}`) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
  return h;
}

/** 마지막으로 끝낸 결과. */
function loadLast(): DailyResult | null {
  try {
    const r = JSON.parse(localStorage.getItem(KEY) ?? 'null') as DailyResult | null;
    if (typeof r?.date !== 'string' || typeof r.score !== 'number') return null;
    return { ...r, streak: typeof r.streak === 'number' ? r.streak : 1 };
  } catch {
    return null;
  }
}

/** 오늘 이미 끝냈으면 그 결과. */
export function loadDaily(date = today()): DailyResult | null {
  const r = loadLast();
  return r?.date === date ? r : null;
}

/** 이어지고 있는 연속 기록. 어제나 오늘 끝낸 판이 없으면 0. */
export function currentStreak(date = today()): number {
  const r = loadLast();
  const gap = r ? daysBetween(r.date, date) : -1;
  return gap === 0 || gap === 1 ? r!.streak : 0;
}

/** 끝낸 결과를 저장한다. 같은 날이나 더 나중 결과가 이미 있으면 그대로 둔다. */
export function saveDaily(r: Omit<DailyResult, 'streak'>) {
  const last = loadLast();
  if (last && daysBetween(last.date, r.date) <= 0) return;
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...r, streak: currentStreak(r.date) + 1 }));
  } catch {
    // 저장이 막힌 브라우저에서는 하루 한 판 제한과 연속 기록만 없어진다.
  }
}
