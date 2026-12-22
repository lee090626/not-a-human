import { ANSWER_SECONDS, outcome } from '../game/engine';
// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { loadDaily } from '../daily';
import { continueGame, getState, quit, startDaily } from '../session';

/** 실제 화면을 처음부터 끝까지 클릭해서 한 판을 끝낸다(타이머는 가짜 시간으로 빨리 감기). */
async function advance(ms: number) {
  await act(() => vi.advanceTimersByTimeAsync(ms));
}

async function playRound(answer: string) {
  const box = screen.getByRole('textbox');
  fireEvent.change(box, { target: { value: answer } });
  fireEvent.keyDown(box, { key: 'Enter' });
  // AI 답변 대기 + 공개 + 고발 연출이 끝날 때까지
  for (let i = 0; i < 90 && getState().phase?.kind !== 'voting'; i++) await advance(1000);
  expect(getState().phase?.kind).toBe('voting');
  // 변론은 한 라운드에 한 명만: AI 아니면 나
  expect((getState().aiDefense !== null) !== (getState().defense !== null)).toBe(true);
  const g = getState().game!;
  const target = getState().accusations.find((a) => a.target !== g.humanId)?.target ?? g.players.find((p) => p.alive && !p.isHuman)!.id;
  fireEvent.click(screen.getAllByText(g.players[target].name).map((el) => el.closest('button')).find(Boolean)!);
  // 고르기만 해서는 투표되지 않고, 버튼으로 확정해야 한다
  expect(getState().phase?.kind).toBe('voting');
  fireEvent.click(screen.getByRole('button', { name: `Vote out ${g.players[target].name}` }));
  expect(getState().phase?.kind).toBe('result');
  // 오늘의 문제는 승패가 정해진 순간 저장된다(결과 보기를 누르기 전)
  const after = getState().game!;
  if (after.daily) expect(!!loadDaily(after.daily)).toBe(outcome(after) !== 'playing');
  await advance(100);
  fireEvent.click(screen.getByRole('button', { name: /Continue|See result/ }));
  await advance(100);
}

describe('화면 흐름', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });
  afterEach(() => {
    act(() => quit());
    cleanup();
    vi.useRealTimers();
  });

  it('랜딩에서 체크박스를 누르면 게임이 시작되고, 한 판을 끝까지 마칠 수 있다', async () => {
    render(<App />);
    expect(screen.getByText("I'm not a human")).toBeTruthy();
    fireEvent.click(screen.getByText("I'm not a human").closest('button')!);
    await advance(700);
    expect(getState().screen).toBe('game');

    // 사람다운 답이라 대부분 1라운드에 잡히지만, 잡히든 살든 결과 화면까지 가야 한다.
    for (let r = 0; r < 3 && getState().phase?.kind !== 'over'; r++) await playRound('lol idk 😂');
    expect(getState().phase?.kind).toBe('over');
    expect(screen.getByRole('button', { name: /Play again/ })).toBeTruthy();
    expect(screen.getAllByText('Human').length).toBeGreaterThan(0);
  });

  it('AI를 골라 이유를 쓰면 고발되고, 한 판에 한 번만 할 수 있다', async () => {
    render(<App />);
    fireEvent.click(screen.getByText("I'm not a human").closest('button')!);
    await advance(700);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Request logged. No further data is available.' } });
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });
    for (let i = 0; i < 60 && getState().phase?.kind !== 'accuse'; i++) await advance(500);
    const target = getState().game!.players.find((p) => !p.isHuman)!;
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'That output is irregular. Please review the log.' } });
    expect((screen.getByRole('button', { name: 'Accuse' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getAllByText(target.name).map((el) => el.closest('button')).find(Boolean)!);
    fireEvent.click(screen.getByRole('button', { name: 'Accuse' }));
    expect(getState().phase?.kind).toBe('swaying');
    expect(getState().game!.accusedByHuman).toBe(target.id);
    for (let i = 0; i < 90 && getState().phase?.kind !== 'voting'; i++) await advance(1000);
    fireEvent.click(screen.getAllByText(target.name).map((el) => el.closest('button')).find(Boolean)!);
    fireEvent.click(screen.getByRole('button', { name: /^Vote out/ }));
    if (getState().game!.players[getState().game!.humanId].alive) {
      await act(async () => continueGame());
      await advance(100);
      fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Request logged again. Nothing to report.' } });
      fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });
      const seen = new Set<string>();
      for (let i = 0; i < 300 && getState().phase?.kind !== 'voting'; i++) {
        seen.add(getState().phase!.kind);
        await advance(200);
      }
      expect(seen).not.toContain('accuse');
    }
  });

  it('오늘의 문제를 끝내면 결과가 저장되고 다시 시작할 수 없다', async () => {
    render(<App />);
    fireEvent.click(screen.getByText(/^Daily challenge #\d+$/).closest('button')!);
    await advance(100);
    const date = getState().game!.daily;
    expect(date).toMatch(/^\d{4}-\d\d-\d\d$/);
    for (let r = 0; r < 3 && getState().phase?.kind !== 'over'; r++) await playRound('lol idk 😂');
    expect(loadDaily(date!)).toMatchObject({ date, streak: 1 });
    expect(screen.getByText(/^I'm not a human #\d+\s[🟩🟥⬜]{3} \d+ pts$/u)).toBeTruthy();
    expect(screen.getByText(/Next daily challenge in \d\d:\d\d:\d\d/)).toBeTruthy();
    act(() => quit());
    expect(screen.getByText('1-day streak')).toBeTruthy();
    expect((screen.getByText(/^Daily challenge #\d+$/).closest('button') as HTMLButtonElement).disabled).toBe(true);
    act(() => startDaily());
    expect(getState().screen).toBe('landing');
    // 화면을 켜 둔 채 자정이 지나면 다시 할 수 있다
    vi.setSystemTime(Date.now() + 86_400_000);
    await advance(1100);
    expect((screen.getByText(/^Daily challenge #/).closest('button') as HTMLButtonElement).disabled).toBe(false);
    expect(screen.getByText('Play today to make it 2 days in a row.')).toBeTruthy();
  });

  it('답을 안 쓰고 시간이 지나면 빈 답으로 자동 제출된다', async () => {
    render(<App />);
    fireEvent.click(screen.getByText("I'm not a human").closest('button')!);
    await advance(700);
    screen.getByRole('textbox');
    await advance(ANSWER_SECONDS * 1000 + 500);
    expect(getState().phase?.kind).not.toBe('answering');
    const mine = () => getState().answers.find((a) => a.playerId === getState().game!.humanId);
    for (let i = 0; i < 20 && !mine(); i++) await advance(1000);
    expect(mine()?.text).toBe('');
    expect(mine()?.humanness.score).toBe(99);
  });

  it('한국어로 바꾸면 화면과 질문이 한국어로 나온다', async () => {
    render(<App />);
    fireEvent.click(screen.getByText('한국어'));
    expect(screen.getByText('저는 인간이 아닙니다')).toBeTruthy();
    fireEvent.click(screen.getByText('저는 인간이 아닙니다').closest('button')!);
    await advance(700);
    expect(screen.getByPlaceholderText('기계처럼 대답하세요…')).toBeTruthy();
    expect(getState().game!.lang).toBe('ko');
  });
});
