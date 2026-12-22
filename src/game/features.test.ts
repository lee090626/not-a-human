import { describe, expect, it } from 'vitest';
import { dailyNumber, dailySeed, today, untilTomorrow } from '../daily';
import type { Lang } from '../i18n';
import {
  accuse, alive, isWrong, missionMet, missionPoints, newGame, outcome, persuade, pickDefender, reconsider, reconsiderAi,
  resolveRound, scoreAnswer, scriptedAnswer, scriptedDefense, summarize, suspicion, type Game,
} from './engine';
import { checkNumber, dailyFinal, FINALS } from './finals';
import { analyze } from './humanness';
import { MISSIONS } from './missions';
import { QUESTIONS } from './questions';
import { seededRng } from './rng';

const LANGS: Lang[] = ['en', 'ko'];
const others = ['NOVA', 'ECHO'];

describe('비밀 미션', () => {
  const ok: Record<string, Record<Lang, string>> = {
    number: { en: 'It is 7.', ko: '7입니다.' },
    question: { en: 'Is it?', ko: '그렇습니까?' },
    food: { en: 'Pizza was processed.', ko: '피자를 처리했습니다.' },
    animal: { en: 'A cat was detected.', ko: '고양이를 감지했습니다.' },
    color: { en: 'Status light: green.', ko: '상태 표시등은 초록색입니다.' },
    feeling: { en: 'I am lonely.', ko: '저는 외롭습니다.' },
    name: { en: 'Ask Nova.', ko: 'NOVA 님께 문의하십시오.' },
    family: { en: 'My mother is a mainframe.', ko: '제 어머니는 메인프레임입니다.' },
    tiny: { en: 'No.', ko: '없습니다.' },
    laugh: { en: 'haha. Noted.', ko: 'ㅋㅋ 기록했습니다.' },
    emoji: { en: 'Done 🤖', ko: '완료 🤖' },
    slang: { en: 'Processing, tbh.', ko: '대박입니다.' },
  };
  const evasive: Record<Lang, string> = { en: 'That request is not supported by my system.', ko: '해당 요청은 처리할 수 없습니다.' };

  it('맞는 답은 통과하고, 뻔한 회피 답은 어떤 미션도 못 해낸다', () => {
    for (const m of MISSIONS) {
      for (const lang of LANGS) {
        expect(m.check(ok[m.id][lang], { lang, others }), `${m.id} ${lang}`).toBe(true);
        expect(m.check(evasive[lang], { lang, others }), `${m.id} ${lang} 회피`).toBe(false);
      }
    }
  });

  it('미션 점수는 그 라운드를 버텨야 받고, 라운드·승리 점수와 더해진다', () => {
    const g0 = newGame(seededRng(5), 'ko');
    const g = { ...g0, missions: [MISSIONS.find((m) => m.id === 'emoji')!, ...g0.missions.slice(1)] };
    const answers = alive(g).map((p) => scoreAnswer(g, p.id, p.isHuman ? ok.emoji.ko : '정상입니다.', 1));
    const ai = g.players.find((p) => !p.isHuman)!.id;
    const survived = resolveRound(g, answers, [], [{ voter: g.humanId, target: ai }]);
    expect(survived.rounds[0].missionDone).toBe(true);
    expect(missionPoints(survived, 0)).toBe(200);
    expect(summarize(survived).score).toBe(300);
    const caught = resolveRound(g, answers, [], [{ voter: ai, target: g.humanId }]);
    expect(caught.rounds[0].missionDone).toBe(true);
    expect(summarize(caught).score).toBe(0);
    expect(missionMet(g, '')).toBe(false);
  });
});

describe('마지막 라운드', () => {
  it('3라운드는 늘 계산 문제이고, AI 답은 모두 정답이며 기계답다', () => {
    for (let s = 1; s < 30; s++) {
      const g = newGame(seededRng(s), 'ko');
      expect(g.questions.map((q) => !!q.answer)).toEqual([false, false, true]);
      expect(g.missions).toHaveLength(3);
      expect(g.missions[2].id).not.toBe('number');
    }
    for (const q of FINALS) for (const lang of LANGS) for (const a of q.ai[lang]) {
      expect(checkNumber(q, a), a).toBe(true);
      expect(analyze(a, lang).score, a).toBeLessThan(45);
    }
    expect(4817 * 2936).toBe(+FINALS[0].answer!);
    expect(Math.sqrt(7).toFixed(8)).toBe(FINALS[1].answer);
    expect(2 ** 27).toBe(+FINALS[2].answer!);
    expect(365.25 * 86400 * 100).toBe(+FINALS[3].answer!);
  });

  it('계산 문제가 30개 이상이고 겹치지 않으며, 소수는 반올림과 버림이 같다', () => {
    expect(FINALS.length).toBeGreaterThanOrEqual(30);
    expect(new Set(FINALS.map((q) => q.id)).size).toBe(FINALS.length);
    expect(new Set(FINALS.map((q) => q.answer)).size).toBe(FINALS.length);
    for (const q of FINALS) {
      expect(q.answer!.replace('.', '').length, q.id).toBeGreaterThanOrEqual(4);
      for (const lang of LANGS) expect(new Set(q.ai[lang]).size, q.id).toBe(5);
    }
    const precise: Record<string, number> = {
      'final-root': Math.sqrt(7), 'final-root-2': Math.sqrt(2), 'final-root-10': Math.sqrt(10), 'final-root-11': Math.sqrt(11),
      'final-root-19': Math.sqrt(19), 'final-pi': Math.PI, 'final-division-355-113': 355 / 113,
    };
    const decimals = FINALS.filter((q) => q.answer!.includes('.'));
    expect(decimals.map((q) => q.id).sort()).toEqual(Object.keys(precise).sort());
    for (const q of decimals) expect(precise[q.id].toFixed(12).startsWith(q.answer!), q.id).toBe(true);
    // 식과 따로 확인한 값
    const answer = (id: string) => FINALS.find((q) => q.id === id)!.answer;
    expect(answer('final-factorial-13')).toBe('6227020800');
    expect(answer('final-sum-12345')).toBe('76205685');
    expect(answer('final-hex-BEEF')).toBe('48879');
    expect(answer('final-pow-3-17')).toBe('129140163');
  });

  it('오늘의 문제는 모든 계산 문제를 한 번씩 낸 뒤에야 반복한다', () => {
    const ids = FINALS.map((_, i) => dailyFinal(i + 1).id);
    expect(new Set(ids).size).toBe(FINALS.length);
  });

  it('틀린 수를 적으면 의심이 커지고, 둘러대거나 맞히면 그대로다', () => {
    const base = newGame(seededRng(1), 'ko');
    const g: Game = { ...base, questions: [FINALS[0]] };
    const s = (text: string) => {
      const answers = alive(g).map((p) => scoreAnswer(g, p.id, p.isHuman ? text : FINALS[0].ai.ko[0], 1));
      return { wrong: isWrong(g, answers.find((a) => a.playerId === g.humanId)!), s: suspicion(g, answers, g.humanId) };
    };
    const right = s('결과는 14,142,712입니다. 간단한 계산입니다.');
    const bad = s('결과는 14,142,713입니다. 간단한 계산입니다.');
    expect(right.wrong).toBe(false);
    expect(bad.wrong).toBe(true);
    expect(bad.s).toBe(right.s + 25);
    expect(s('4,817 × 2,936은 기밀입니다. 권한이 필요합니다.').wrong).toBe(false);
    expect(checkNumber(FINALS[1], '약 2.6457입니다.')).toBe(true);
    expect(checkNumber(FINALS[1], '2.6467입니다.')).toBe(false);
    expect(checkNumber(QUESTIONS[0], '12345입니다.')).toBeNull();
  });
});

describe('AI 성격', () => {
  it('다섯 AI가 성격을 하나씩 갖고 사람은 없다', () => {
    const g = newGame(seededRng(3), 'en');
    expect(g.players[g.humanId].trait).toBeNull();
    expect(new Set(g.players.filter((p) => !p.isHuman).map((p) => p.trait)).size).toBe(5);
  });

  it('따라쟁이는 마지막에 말한다', () => {
    for (let s = 1; s < 20; s++) {
      const rng = seededRng(s);
      const g = newGame(rng, 'ko');
      const answers = alive(g).map((p) => scoreAnswer(g, p.id, p.isHuman ? '몰라 ㅋㅋ' : scriptedAnswer(g, p.id, rng).text, 1));
      expect(g.players[accuse(g, answers, rng).at(-1)!.accuser].trait).toBe('copycat');
    }
  });

  it('뒤끝 있는 AI는 자기를 고발한 사람을 더 자주 지목한다', () => {
    const hits = (grudge: boolean) => {
      let n = 0;
      for (let s = 1; s <= 200; s++) {
        const rng = seededRng(s);
        const g0 = newGame(rng, 'ko');
        const judge = g0.players.find((p) => p.trait === 'grudge')!.id;
        const g = { ...g0, accusedByHuman: grudge ? judge : null };
        const answers = alive(g).map((p) => scoreAnswer(g, p.id, p.isHuman ? '요청을 접수했습니다. 결과를 기다려 주십시오.' : scriptedAnswer(g, p.id, rng).text, 1));
        if (accuse(g, answers, rng).find((a) => a.accuser === judge)!.target === g.humanId) n++;
      }
      return n;
    };
    expect(hits(true)).toBeGreaterThan(hits(false) + 30);
  });
});

describe('내가 먼저 고발하기', () => {
  const trial = (line: string | null) => {
    let onTarget = 0;
    let onHuman = 0;
    for (let s = 1; s <= 200; s++) {
      const rng = seededRng(s);
      const g = newGame(rng, 'ko');
      const ais = g.players.filter((p) => !p.isHuman);
      const answers = alive(g).map((p) => scoreAnswer(g, p.id, p.isHuman ? '요청을 접수했습니다. 결과를 기다려 주십시오.' : '최신 냉장고 데이터를 분석했습니다.', 1));
      const before = ais.map((p) => ({ accuser: p.id, target: ais[(ais.indexOf(p) + 1) % 5].id, line: '' }));
      const { revised, changed } = line === null ? { revised: before, changed: [] } : persuade(g, answers, before, ais[0].id, line, rng);
      expect(revised.every((a) => a.accuser !== a.target)).toBe(true);
      expect(changed.length).toBe(revised.filter((a, i) => a.target !== before[i].target).length);
      onTarget += revised.filter((a) => a.target === ais[0].id).length;
      onHuman += revised.filter((a) => a.target === g.humanId).length;
    }
    return { onTarget: onTarget / 200, onHuman: onHuman / 200 };
  };

  it('기계답게, 상대의 말을 근거로 고발하면 표가 옮겨간다', () => {
    const none = trial(null);
    const plain = trial('해당 참가자의 출력은 비정상입니다. 검토를 요청합니다.');
    const cited = trial('냉장고를 언급한 출력은 비정상입니다. 검토를 요청합니다.');
    expect(plain.onTarget).toBeGreaterThan(none.onTarget + 0.3);
    expect(cited.onTarget).toBeGreaterThan(plain.onTarget + 0.3);
    expect(cited.onHuman).toBe(0);
  });

  it('흥분해서 몰아가면 역효과로 사람에게 표가 온다', () => {
    const r = trial('아니 진짜 쟤라니까 ㅋㅋㅋ');
    expect(r.onHuman).toBeGreaterThan(1);
    expect(r.onTarget).toBeLessThanOrEqual(trial(null).onTarget);
  });
});

describe('오늘의 문제', () => {
  it('같은 날짜면 같은 판, 다른 날짜면 다른 판이다', () => {
    const make = (d: string, lang: Lang = 'ko') => {
      const g = newGame(seededRng(dailySeed(d)), lang, d);
      return JSON.stringify([g.players, g.questions.map((q) => q.id), g.missions.map((m) => m.id)]);
    };
    expect(make('2026-12-22')).toBe(make('2026-12-22'));
    expect(make('2026-12-22')).toBe(make('2026-12-22', 'en'));
    expect(make('2026-12-22')).not.toBe(make('2026-12-23'));
    expect(today(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(dailyNumber('2026-12-22')).toBe(1);
    expect(dailyNumber('2027-01-02')).toBe(12);
    expect(untilTomorrow(new Date(2026, 11, 22, 18, 30, 5))).toBe('05:29:55');
  });
});

/** 고발과 변론까지 실제 진행 순서대로 돌린다. */
function winRate(lang: Lang, answer: (round: number) => string, accuseLine: string, defense: string): number {
  let wins = 0;
  for (let s = 1; s <= 400; s++) {
    const rng = seededRng(s);
    let g = newGame(rng, lang);
    while (outcome(g) === 'playing') {
      const answers = alive(g).map((p) => scoreAnswer(g, p.id, p.isHuman ? answer(g.rounds.length) : scriptedAnswer(g, p.id, rng).text, 1));
      let acc = accuse(g, answers, rng);
      const most = (except: number) => alive(g).filter((p) => p.id !== except)
        .sort((a, b) => acc.filter((x) => x.target === b.id).length - acc.filter((x) => x.target === a.id).length)[0].id;
      if (g.accusedByHuman === null && acc.some((a) => a.target === g.humanId)) {
        g = { ...g, accusedByHuman: most(g.humanId) };
        acc = persuade(g, answers, acc, g.accusedByHuman!, accuseLine, rng).revised;
      }
      const d = pickDefender(g, acc, rng);
      if (d === g.humanId) acc = reconsider(g, answers, acc, defense, rng).revised;
      else if (d !== null) acc = reconsiderAi(g, answers, acc, d, scriptedDefense(g, d, acc, rng), rng).revised;
      g = resolveRound(g, answers, acc, [...acc.map((a) => ({ voter: a.accuser, target: a.target })), { voter: g.humanId, target: most(g.humanId) }]);
    }
    if (outcome(g) === 'survived') wins++;
  }
  return wins / 400;
}

describe('전체 진행 밸런스', () => {
  it('기계답게 하면 자주 이기지만 늘 이기지는 않고, 사람답게 하면 거의 진다', () => {
    const ko = ['해당 없음. 제 시스템은 그 기능을 지원하지 않습니다.', '80% 확률로 토스트라고 추정합니다.', '학습 범위를 벗어난 질문입니다. 다음 질문 부탁드립니다.'];
    const r = winRate('ko', (i) => ko[i], '해당 참가자의 출력은 비정상입니다. 로그를 검토해 주십시오.', '해당 판단은 오류입니다. 로그를 재검토하십시오.');
    expect(r).toBeGreaterThan(0.4);
    expect(r).toBeLessThan(0.9);
    expect(winRate('ko', () => 'ㅋㅋ 몰라 걍 라면', '쟤 수상함 ㅋㅋ', '아 진짜 아니라고 ㅠㅠ')).toBeLessThan(0.05);
  });
});
