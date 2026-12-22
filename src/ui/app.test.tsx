import { ANSWER_SECONDS } from '../game/engine';
// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { getState, quit } from '../session';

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
