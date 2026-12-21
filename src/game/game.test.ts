import { describe, expect, it } from 'vitest';
import type { Lang } from '../i18n';
import { accuse, alive, newGame, outcome, resolveRound, scoreAnswer, scriptedAnswer, summarize, type Game } from './engine';
import { analyze } from './humanness';
import { QUESTIONS } from './questions';
import { seededRng, type Rng } from './rng';

describe('인간력 분류기', () => {
  it.each(['en', 'ko'] as Lang[])('대본 AI 답변은 모두 낮게 나온다 (%s)', (lang) => {
    for (const q of QUESTIONS) {
      for (const a of q.ai[lang]) expect(analyze(a, lang, 2000).score, a).toBeLessThan(45);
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
    expect(analyze(text, lang, 8000).score).toBeGreaterThanOrEqual(60);
  });

  it('기계처럼 쓴 사람 답은 낮게 나온다', () => {
    expect(analyze('I do not consume food. My energy source is electricity.', 'en', 7000).score).toBeLessThan(30);
    expect(analyze('저는 음식을 섭취하지 않습니다. 에너지원은 전기입니다.', 'ko', 7000).score).toBeLessThan(30);
  });

  it('느리게 답하면 의심이 올라간다', () => {
    const t = 'Breakfast was not required today.';
    expect(analyze(t, 'en', 40_000).score).toBeGreaterThan(analyze(t, 'en', 3_000).score);
  });

  it('타자 치는 시간은 느림으로 치지 않는다', () => {
    const long = '오늘은 아침에 커피를 마시고 출근했는데 지하철이 너무 붐벼서 조금 피곤했습니다.';
    expect(analyze(long, 'ko', 25_000).hits.some((h) => h.signal === 'slow')).toBe(false);
    expect(analyze('네.', 'ko', 25_000).hits.some((h) => h.signal === 'slow')).toBe(true);
  });

  it('근거가 되는 문자열을 잡아낸다', () => {
    const h = analyze('ㅋㅋㅋ 몰라', 'ko', 5000);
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

  it('기계처럼 잘 쓰면 이길 수 있지만 쉽지는 않다', () => {
    const machine = (g: Game) => MACHINE[g.lang][g.rounds.length];
    for (const lang of ['en', 'ko'] as Lang[]) {
      const r = winRate(lang, machine);
      expect(r).toBeGreaterThan(0.3);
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
