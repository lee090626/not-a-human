import { describe, expect, it } from 'vitest';
import type { LlmClient } from '../llm/client';
import { accuse, newGame, scoreAnswer } from './engine';
import { judgePrompt, llmAccusation, parseVerdict } from './llmJudge';
import { seededRng } from './rng';

const g = newGame(seededRng(7), 'ko');
const ais = g.players.filter((p) => !p.isHuman);
const human = g.players[g.humanId];
const answers = g.players.map((p) => scoreAnswer(g, p.id, p.isHuman ? '아 몰라 ㅋㅋ' : '최적 상태입니다.', 2000));

describe('LLM 판정', () => {
  it('프롬프트에 자기 답은 빼고 다른 사람 답만 넣는다', () => {
    const m = judgePrompt(g, answers, ais[0].id, seededRng(1));
    const last = m.at(-1)!.content;
    expect(last).not.toContain(`${ais[0].name} (`);
    expect(last).toContain(`${human.name} (`);
  });

  it('답마다 분류기 단서를 붙여 넘긴다', () => {
    const last = judgePrompt(g, answers, ais[0].id, seededRng(1)).at(-1)!.content;
    const line = last.split('\n').find((l) => l.startsWith(`${human.name} (`))!;
    expect(line).toContain('인간 단서');
    expect(line).toContain('웃음 "ㅋㅋ"');
  });

  it('출력에서 이름과 고발 대사를 뽑는다', () => {
    expect(parseVerdict(g, ais[0].id, `${human.name}: ㅋㅋ를 쓰셨습니다. 인간입니다.`)).toEqual({
      target: human.id,
      line: 'ㅋㅋ를 쓰셨습니다. 인간입니다.',
    });
    expect(parseVerdict(g, ais[0].id, `**${human.name.toLowerCase()}** - suspicious`)?.target).toBe(human.id);
  });

  it('자기 자신이나 없는 이름은 고르지 않는다', () => {
    expect(parseVerdict(g, ais[0].id, `${ais[0].name}: me`)).toBeNull();
    expect(parseVerdict(g, ais[0].id, 'NOBODY: hmm')).toBeNull();
  });

  it('모델이 지목하면 그 결과를, 엉뚱하게 답하거나 실패하면 코드 판정을 쓴다', async () => {
    const fallback = accuse(g, answers, seededRng(3))[0];
    const pick: LlmClient = { chat: async () => `${human.name}: 감정이 느껴집니다.` };
    const a = await llmAccusation(pick, g, answers, fallback, seededRng(1));
    expect(a).toMatchObject({ accuser: fallback.accuser, target: human.id, line: '감정이 느껴집니다.', byLlm: true });

    const junk: LlmClient = { chat: async () => '잘 모르겠습니다.' };
    expect(await llmAccusation(junk, g, answers, fallback, seededRng(1))).toEqual(fallback);
    const broken: LlmClient = { chat: async () => { throw new Error('timeout'); } };
    expect(await llmAccusation(broken, g, answers, fallback, seededRng(1))).toEqual(fallback);
  });
});
