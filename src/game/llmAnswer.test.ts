import { describe, expect, it } from 'vitest';
import type { ChatMessage, LlmClient } from '../llm/client';
import { stripThinking } from '../llm/client';
import { newGame } from './engine';
import { answerPrompt, cleanAnswer, llmAnswer } from './llmAnswer';
import { seededRng } from './rng';

describe('LLM 답변', () => {
  const g = newGame(seededRng(4), 'en');
  const ai = g.players.find((p) => !p.isHuman)!;

  it('프롬프트: 시스템 규칙 + 같은 말투의 예시 두 개 + 이번 질문', () => {
    const m = answerPrompt(g, ai.id);
    expect(m[0].role).toBe('system');
    expect(m[0].content).toContain(ai.name);
    expect(m.filter((x) => x.role === 'assistant')).toHaveLength(2);
    expect(m.at(-1)).toEqual({ role: 'user', content: g.questions[0].text.en });
  });

  it('이름표·따옴표·둘째 줄을 걷어낸다', () => {
    expect(cleanAnswer('NOVA', 'NOVA: "I do not sleep."\nExplanation: ...')).toBe('I do not sleep.');
  });

  it('Qwen3의 생각 블록은 지운다', () => {
    expect(stripThinking('<think>hmm</think>Answer.')).toBe('Answer.');
    expect(stripThinking('<think>still thinking')).toBe('');
  });

  it('빈 답이면 예외를 던져 대본 답으로 대체되게 한다', async () => {
    const llm: LlmClient = { chat: async (_m: ChatMessage[]) => '  ' };
    await expect(llmAnswer(llm, g, ai.id)).rejects.toThrow();
  });
});
