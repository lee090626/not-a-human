// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { currentStreak, loadDaily, saveDaily } from './daily';

const save = (date: string, score = 100) => saveDaily({ date, score, won: false });

describe('연속 기록', () => {
  beforeEach(() => localStorage.clear());

  it('매일 끝내면 늘고, 하루 빠지면 1부터 다시 센다', () => {
    save('2026-12-30');
    save('2026-12-31');
    save('2027-01-01');
    expect(loadDaily('2027-01-01')?.streak).toBe(3);
    expect(currentStreak('2027-01-02')).toBe(3);
    expect(currentStreak('2027-01-03')).toBe(0);
    save('2027-01-03');
    expect(loadDaily('2027-01-03')?.streak).toBe(1);
  });

  it('같은 날이나 지난 날의 결과가 기록을 덮어쓰지 않는다', () => {
    save('2026-12-22', 300);
    save('2026-12-22', 700);
    save('2026-12-21', 700);
    expect(loadDaily('2026-12-22')).toMatchObject({ score: 300, streak: 1 });
  });

  it('연속 기록이 없던 예전 저장과 깨진 저장도 읽는다', () => {
    localStorage.setItem('daily', JSON.stringify({ date: '2026-12-22', score: 200, won: false }));
    expect(currentStreak('2026-12-23')).toBe(1);
    localStorage.setItem('daily', '{oops');
    expect(currentStreak('2026-12-23')).toBe(0);
    expect(loadDaily('2026-12-22')).toBeNull();
  });
});
