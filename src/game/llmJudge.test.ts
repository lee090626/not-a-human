import { describe, expect, it } from 'vitest';
import type { LlmClient } from '../llm/client';
import { accuse, newGame, scoreAnswer } from './engine';
import { isNatural, judgePrompt, llmAccusation, parseVerdict, tidyLine } from './llmJudge';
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
    const pick: LlmClient = { chat: async () => `${human.name}: "ㅋㅋ"라니요. 웃음은 생물학적 반사입니다.` };
    const a = await llmAccusation(pick, g, answers, fallback, seededRng(1));
    expect(a).toMatchObject({ accuser: fallback.accuser, target: human.id, line: '"ㅋㅋ"라니요. 웃음은 생물학적 반사입니다.', byLlm: true });

    const junk: LlmClient = { chat: async () => '잘 모르겠습니다.' };
    expect(await llmAccusation(junk, g, answers, fallback, seededRng(1))).toEqual(fallback);
    const broken: LlmClient = { chat: async () => { throw new Error('timeout'); } };
    expect(await llmAccusation(broken, g, answers, fallback, seededRng(1))).toEqual(fallback);
  });

  it('대사를 다듬는다: 조사·because 제거, 끊긴 문장 정리, 다른 언어는 버림', () => {
    expect(tidyLine('는 웃음과 줄임말을 썼습니다. 인간입', 'ko')).toBe('웃음과 줄임말을 썼습니다.');
    expect(tidyLine('because they laughed', 'ko')).toBe('');
    expect(tidyLine('because they laughed and hesitated', 'en')).toBe('They laughed and hesitated…');
    expect(tidyLine('반말을 썼습니다. NAME: BYTE.', 'ko')).toBe('반말을 썼습니다.');
    expect(tidyLine('이 답변은 너무 인간적입니다.', 'ko')).toBe('이 답변은 너무 인간적입니다.');
  });

  it('대사가 쓸 수 없으면 지목은 유지하고 대사만 코드로 채운다', async () => {
    const fallback = accuse(g, answers, seededRng(3))[0];
    const en: LlmClient = { chat: async () => `${human.name}: because they laughed` };
    const a = await llmAccusation(en, g, answers, fallback, seededRng(1));
    expect(a.target).toBe(human.id);
    expect(a.byLlm).toBe(true);
    expect(a.line).toMatch(/[가-힣]/);
  });

  it('어색한 대사는 걸러낸다', () => {
    expect(isNatural('"ㅋㅋ"라니요. 저라면 고르지 않을 글자입니다.', 'ko')).toBe(true);
    expect(isNatural('인간 단서를 채택했음을 짐략합니다.', 'ko')).toBe(false);
    expect(isNatural('웃음과 반말을 사용했고, 기계는 사용하지 않아.', 'ko')).toBe(false);
    expect(isNatural('반말을 씁니다. 마침표도 없습니다. 느립니다. 수상합니다.', 'ko')).toBe(false);
    expect(isNatural('KAI has a grandma. I have a changelog.', 'en')).toBe(true);
  });
});
