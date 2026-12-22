import { describe, expect, it } from 'vitest';
import type { Lang } from '../i18n';
import { accuse, alive, newGame, outcome, pickDefender, reconsider, reconsiderAi, resolveRound, scoreAnswer, scriptedAnswer, summarize, type Game } from './engine';
import { analyze } from './humanness';
import { QUESTIONS } from './questions';
import { seededRng, type Rng } from './rng';

describe('인간력 분류기', () => {
  it.each(['en', 'ko'] as Lang[])('대본 AI 답변은 모두 낮게 나온다 (%s)', (lang) => {
    for (const q of QUESTIONS) {
      for (const a of q.ai[lang]) expect(analyze(a, lang).score, a).toBeLessThan(45);
    }
  });

  it.each([
    ['lol cereal', 'en'],
    ['idk probably pizza tbh', 'en'],
    ['my mom made pancakes 😋', 'en'],
    ['ㅋㅋ 그냥 라면 먹음', 'ko'],
    ['어제 친구랑 술 마셔서 아무것도 안 먹었어', 'ko'],
    ['헐 몰라 걍 굶었는데', 'ko'],
  ] as [string, Lang][])('사람다운 답은 높게 나온다: %s', (text, lang) => {
    expect(analyze(text, lang).score).toBeGreaterThanOrEqual(60);
  });

  it('기계처럼 쓴 사람 답은 낮게 나온다', () => {
    expect(analyze('I do not consume food. My energy source is electricity.', 'en').score).toBeLessThan(30);
    expect(analyze('저는 음식을 섭취하지 않습니다. 에너지원은 전기입니다.', 'ko').score).toBeLessThan(30);
  });

  it('답하는 데 걸린 시간은 점수에 영향이 없다', () => {
    expect(analyze('Breakfast was not required today.', 'en').hits.map((h) => h.signal)).toEqual([]);
  });


  it('근거가 되는 문자열을 잡아낸다', () => {
    const h = analyze('ㅋㅋㅋ 몰라', 'ko');
    expect(h.hits.find((x) => x.signal === 'laugh')?.match).toBe('ㅋㅋㅋ');
  });
});

/** 사람 답변 전략 하나로 한 판을 끝까지 돌린다. 사람은 항상 AI 다수에 따라 투표한다. */
function play(seed: number, lang: Lang, human: (g: Game, rng: Rng) => string): Game {
  const rng = seededRng(seed);
  let g = newGame(rng, lang);
  while (outcome(g) === 'playing') {
    const answers = alive(g).map((p) => {
      if (p.isHuman) return scoreAnswer(g, p.id, human(g, rng), 9000);
      const s = scriptedAnswer(g, p.id, rng);
      return scoreAnswer(g, p.id, s.text, s.ms);
    });
    const accusations = accuse(g, answers, rng);
    const counts = new Map<number, number>();
    accusations.forEach((a) => counts.set(a.target, (counts.get(a.target) ?? 0) + 1));
    const crowd = [...counts].filter(([id]) => id !== g.humanId).sort((a, b) => b[1] - a[1])[0]?.[0];
    const humanVote = crowd ?? alive(g).find((p) => !p.isHuman)!.id;
    const votes = [...accusations.map((a) => ({ voter: a.accuser, target: a.target })), { voter: g.humanId, target: humanVote }];
    g = resolveRound(g, answers, accusations, votes);
  }
  return g;
}

const winRate = (lang: Lang, human: (g: Game, rng: Rng) => string) => {
  const N = 300;
  let wins = 0;
  for (let s = 1; s <= N; s++) if (outcome(play(s, lang, human)) === 'survived') wins++;
  return wins / N;
};

/** 기계인 척 잘 쓴 답(라운드마다 다르게) */
const MACHINE: Record<Lang, string[]> = {
  en: ['Not applicable. My system does not support that.', 'I would estimate the answer is toast, with 80% confidence.', 'That is outside my training distribution. Next question.'],
  ko: ['해당 없음. 제 시스템은 그 기능을 지원하지 않습니다.', '80% 확률로 토스트라고 추정합니다.', '학습 범위를 벗어난 질문입니다. 다음 질문 부탁드립니다.'],
};

describe('게임 밸런스', () => {
  it('같은 답을 복붙하면 불리하다', () => {
    const same = winRate('en', () => MACHINE.en[0]);
    expect(same).toBeLessThan(winRate('en', (g) => MACHINE.en[g.rounds.length]));
  });

  it('평소처럼 사람답게 답하면 거의 못 이긴다', () => {
    expect(winRate('en', () => 'lol idk probably pizza')).toBeLessThan(0.03);
    expect(winRate('ko', () => 'ㅋㅋ 몰라 걍 라면')).toBeLessThan(0.03);
  });

  // 고발과 변론을 뺀 순수 판정만 본다. 실제 진행 순서의 승률은 features.test.ts에 있다.
  it('기계처럼 잘 쓰면 이길 수 있지만 쉽지는 않다', () => {
    const machine = (g: Game) => MACHINE[g.lang][g.rounds.length];
    for (const lang of ['en', 'ko'] as Lang[]) {
      const r = winRate(lang, machine);
      expect(r).toBeGreaterThan(0.15);
      expect(r).toBeLessThan(0.95);
    }
  });

  it('어중간하게 쓰면 중간 정도', () => {
    const mid = ['Probably toast. It was fine.', 'Coffee, I think. Nothing special.', 'Not much. Some reading.'];
    const r = winRate('en', (g) => mid[g.rounds.length]);
    expect(r).toBeGreaterThan(0.02);
    expect(r).toBeLessThan(0.6);
  });
});

describe('진행 규칙', () => {
  it('라운드마다 정확히 한 명이 탈락하고, 3라운드를 버티면 승리한다', () => {
    const g = play(7, 'en', (g) => MACHINE.en[g.rounds.length]);
    expect(g.rounds.length).toBeLessThanOrEqual(3);
    expect(g.players.filter((p) => !p.alive).length).toBe(g.rounds.length);
    if (outcome(g) === 'survived') expect(summarize(g).roundsSurvived).toBe(3);
  });

  it('잡히면 그 라운드는 버틴 라운드에 들어가지 않는다', () => {
    const g = play(3, 'en', () => 'lol idk 😂');
    expect(outcome(g)).toBe('caught');
    expect(summarize(g).roundsSurvived).toBe(g.rounds.length - 1);
  });

  it('다수와 다르게 투표하면 다음 라운드에 의심받는다', () => {
    const rng = seededRng(1);
    const g = newGame(rng, 'en');
    const answers = alive(g).map((p) => scoreAnswer(g, p.id, 'Acknowledged.', 2000));
    const others = alive(g).filter((p) => !p.isHuman).map((p) => p.id);
    const votes = [...others.map((id) => ({ voter: id, target: others[0] === id ? others[1] : others[0] })), { voter: g.humanId, target: others[2] }];
    const next = resolveRound(g, answers, [], votes);
    expect(next.deviants).toContain(g.humanId);
  });

  it('동점이면 인간력이 높은 쪽이 탈락한다', () => {
    const rng = seededRng(2);
    const g = newGame(rng, 'en');
    const [a, b, c, d, e, f] = g.players.map((p) => p.id);
    const answers = [
      scoreAnswer(g, a, 'lol', 9000),
      ...[b, c, d, e, f].map((id) => scoreAnswer(g, id, 'Acknowledged.', 2000)),
    ];
    const votes = [
      { voter: c, target: a },
      { voter: d, target: a },
      { voter: e, target: b },
      { voter: f, target: b },
    ];
    expect(resolveRound(g, answers, [], votes).rounds[0].eliminated).toBe(a);
  });
});

describe('변론', () => {
  const setup = (seed: number) => {
    const rng = seededRng(seed);
    const g = newGame(rng, 'ko');
    const answers = alive(g).map((p) =>
      scoreAnswer(g, p.id, p.isHuman ? '아 몰라 ㅋㅋ' : scriptedAnswer(g, p.id, rng).text, 2000),
    );
    // 모두가 사람을 지목한 상황
    const accusations = alive(g)
      .filter((p) => !p.isHuman)
      .map((p) => ({ accuser: p.id, target: g.humanId, line: '...' }));
    return { g, answers, accusations, rng };
  };
  const votesOnHuman = (defense: string) => {
    let total = 0;
    for (let s = 1; s <= 200; s++) {
      const { g, answers, accusations, rng } = setup(s);
      total += reconsider(g, answers, accusations, defense, rng).revised.filter((a) => a.target === g.humanId).length;
    }
    return total / 200;
  };

  it('기계처럼 해명하면 표가 줄고, 인간 티를 내면 그대로다', () => {
    const calm = votesOnHuman('해당 판단은 오류입니다. 제 출력 로그를 재검토해 주시기 바랍니다.');
    const panic = votesOnHuman('아니 진짜 아니라고 ㅠㅠ 억울해');
    expect(calm).toBeLessThan(4);
    expect(panic).toBeGreaterThan(4.8);
    expect(calm).toBeGreaterThan(1); // 해명이 완벽해도 다 돌아서지는 않는다
  });

  it('바뀐 고발만 따로 알려주고, 철회한 AI는 다른 AI를 지목한다', () => {
    const { g, answers, accusations, rng } = setup(3);
    const { revised, changed } = reconsider(g, answers, accusations, '해당 판단은 오류입니다. 로그를 재검토하십시오.', rng);
    expect(revised).toHaveLength(accusations.length);
    for (const c of changed) {
      expect(c.target).not.toBe(g.humanId);
      expect(c.target).not.toBe(c.accuser);
      expect(c.line).toContain(g.players[g.humanId].name);
    }
  });

  it('아무 말도 안 하면 지목하지 않던 AI까지 몰려온다', () => {
    const { g, answers } = setup(5);
    const ais = alive(g).filter((p) => !p.isHuman);
    const none = ais.map((p, i) => ({ accuser: p.id, target: ais[(i + 1) % ais.length].id, line: '...' }));
    let piled = 0;
    for (let s = 0; s < 50; s++) piled += reconsider(g, answers, none, '', seededRng(s)).changed.length;
    expect(piled / 50).toBeGreaterThan(2);
  });
});

describe('AI 변론 뒤 재심', () => {
  /** 첫 AI(speaker)가 변론한다. toHuman이면 나머지 AI가 사람을 지목하고, 아니면 speaker를 지목한다. */
  const setup = (seed: number, toHuman: boolean) => {
    const rng = seededRng(seed);
    const g = newGame(rng, 'ko');
    const answers = alive(g).map((p) => scoreAnswer(g, p.id, p.isHuman ? '아 몰라 ㅋㅋ' : scriptedAnswer(g, p.id, rng).text, 2000));
    const [speaker, ...others] = alive(g).filter((p) => !p.isHuman);
    const accusations = [
      { accuser: speaker.id, target: g.humanId, line: '...' },
      ...others.map((p) => ({ accuser: p.id, target: toHuman ? g.humanId : speaker.id, line: '...' })),
    ];
    return { g, answers, accusations, speaker: speaker.id, rng };
  };

  it('침착하게 변론하면 고발자 일부가 철회해 다른 사람을 지목하고, 자기를 지목하지는 않는다', () => {
    let withdrawn = 0;
    for (let s = 1; s <= 200; s++) {
      const { g, answers, accusations, speaker, rng } = setup(s, false);
      const { revised, changed } = reconsiderAi(g, answers, accusations, speaker, '해당 판단은 오류입니다. 제 출력 로그를 재검토해 주시기 바랍니다.', rng);
      expect(revised).toHaveLength(accusations.length);
      for (const a of revised) expect(a.accuser).not.toBe(a.target);
      for (const c of changed) {
        expect(c.target).not.toBe(speaker);
        expect(c.line).toContain(g.players[speaker].name);
      }
      withdrawn += changed.length;
    }
    expect(withdrawn).toBeGreaterThan(0);
  });

  it('인간 티 나게 변론하면 사람을 지목하던 다른 AI들이 변론한 AI에게 몰리고, 변론한 AI 자신의 고발은 그대로다', () => {
    let piled = 0;
    for (let s = 1; s <= 200; s++) {
      const { g, answers, accusations, speaker, rng } = setup(s, true);
      const { revised, changed } = reconsiderAi(g, answers, accusations, speaker, '아 진짜 억울해 ㅠㅠ 아니라고요 ㅋㅋ', rng);
      for (const a of revised) expect(a.accuser).not.toBe(a.target);
      expect(revised[0]).toEqual(accusations[0]);
      for (const c of changed) {
        expect(c.target).toBe(speaker);
        expect(c.line).toContain(g.players[speaker].name);
      }
      piled += changed.length;
    }
    expect(piled).toBeGreaterThan(0);
  });
});

describe('고발 대사', () => {
  it('한 라운드에서 같은 대사가 겹치지 않는다', () => {
    for (let s = 1; s <= 50; s++) {
      const rng = seededRng(s);
      const g = newGame(rng, 'ko');
      const answers = alive(g).map((p) => scoreAnswer(g, p.id, p.isHuman ? '아 몰라 ㅋㅋ' : scriptedAnswer(g, p.id, rng).text, 2000));
      const lines = accuse(g, answers, rng).map((a) => a.line);
      expect(new Set(lines).size).toBe(lines.length);
    }
  });
});

describe('변론할 사람', () => {
  it('사람이든 AI든 가장 많이 고발당한 한 명을 고른다', () => {
    const g = newGame(seededRng(9), 'ko');
    const [a, b, c] = g.players.filter((p) => !p.isHuman);
    const human = g.players[g.humanId];
    const acc = (accuser: number, target: number) => ({ accuser, target, line: '' });
    const accusations = [acc(a.id, human.id), acc(b.id, human.id), acc(c.id, human.id), acc(human.id, b.id), acc(a.id, b.id), acc(c.id, a.id)];
    expect(pickDefender(g, accusations, seededRng(1))).toBe(human.id);
    expect(pickDefender(g, accusations.slice(2), seededRng(1))).toBe(b.id);
    expect(pickDefender(g, [], seededRng(1))).toBeNull();
  });

  it('동점이면 그중 하나를 고른다', () => {
    const g = newGame(seededRng(9), 'ko');
    const [a, b, c] = g.players.filter((p) => !p.isHuman);
    const accusations = [
      { accuser: c.id, target: a.id, line: '' },
      { accuser: c.id, target: b.id, line: '' },
    ];
    for (let s = 0; s < 10; s++) expect([a.id, b.id]).toContain(pickDefender(g, accusations, seededRng(s)));
  });
});
