import type { ChatMessage, LlmClient } from '../llm/client';
import { STRINGS, type Lang } from '../i18n';
import type { Accusation, Answer, Game, PlayerId } from './engine';
import type { Hit } from './humanness';
import { accusationLine, alive, currentQuestion } from './engine';
import { ACCUSE, fill } from './lines';
import { pick, shuffle, type Rng } from './rng';

/** 분류기가 찾은 단서를 사람이 읽는 말로. 판단은 모델이 하되, 무엇을 볼지 알려준다. */
export function clues(a: Answer, lang: Lang): string {
  const label = STRINGS[lang].signals;
  const fmt = (h: Hit) => `${label[h.signal] ?? h.signal}${h.match ? ` "${h.match}"` : ''}`;
  const human = a.humanness.hits.filter((h) => h.weight > 0).map(fmt);
  const machine = a.humanness.hits.filter((h) => h.weight < 0).map(fmt);
  const ko = lang === 'ko';
  const parts = [
    human.length ? `${ko ? '인간 단서' : 'human clues'}: ${human.join(', ')}` : '',
    machine.length ? `${ko ? '기계 단서' : 'machine clues'}: ${machine.join(', ')}` : '',
  ].filter(Boolean);
  return parts.length ? parts.join(' / ') : ko ? '단서 없음' : 'no clues';
}

/** 판정 예시. 모델은 누구인지와 결정적 단서만 말한다. 대사는 다듬어 둔 문구로 만든다. */
const EXAMPLE: Record<Lang, { user: string; reply: string }> = {
  en: {
    user:
      'Question: What did you eat today?\n\nAnswers:\nZAP (1.2s): I consumed 40 watts of electricity. [machine clues: machine words "electricity"]\n' +
      'ZED (14.0s): lol just cereal tbh [human clues: laughing "lol", slang "tbh", no punctuation, slow]\n' +
      'KAI (2.1s): Nothing. Food is not in my specification. [no clues]',
    reply: 'ZED: laughing',
  },
  ko: {
    user:
      '질문: 오늘 뭐 먹었어?\n\n답변:\nZAP (1.2초): 전기 40와트를 섭취했습니다. [기계 단서: 기계 용어 "전기"]\n' +
      'ZED (14.0초): 아 그냥 라면 먹음 ㅋㅋ [인간 단서: 웃음 "ㅋㅋ", 반말 "먹음", 마침표 없음, 느림]\n' +
      'KAI (2.1초): 아무것도 먹지 않았습니다. 음식은 제 사양에 없습니다. [단서 없음]',
    reply: 'ZED: 웃음',
  },
};

/**
 * 진짜 LLM 모드에서 AI 한 명이 이번 라운드 답과 단서를 읽고 인간을 지목한다.
 * 위치 편향을 줄이려고 투표자마다 답 순서를 섞는다. 자기 자신은 후보에서 뺀다.
 */
export function judgePrompt(g: Game, answers: Answer[], voter: PlayerId, rng: Rng): ChatMessage[] {
  const me = g.players[voter];
  const q = currentQuestion(g);
  const ko = g.lang === 'ko';
  const others = shuffle(
    answers.filter((a) => a.playerId !== voter && alive(g).some((p) => p.id === a.playerId)),
    rng,
  );
  const sec = ko ? '초' : 's';
  const listing = others
    .map((a) => `${g.players[a.playerId].name} (${(a.ms / 1000).toFixed(1)}${sec}): ${a.text || '…'} [${clues(a, g.lang)}]`)
    .join('\n');
  const names = others.map((a) => g.players[a.playerId].name).join(', ');
  const system =
    `You are ${me.name}, an AI in a chat room of AIs. Exactly one player is secretly a human pretending to be an AI. ` +
    `Each answer comes with clues found by a text analyzer. Human clues (laughing, slang, casual tone, feelings, personal life, typos, being slow) point to the human. ` +
    `A human may also overact like a robot, so an answer that is far more robotic than the others is suspicious too. ` +
    `Name the player most likely to be the human. Reply in exactly this format: NAME: the one clue that gave them away` +
    (ko ? ' (copy the clue word as written, e.g. 웃음, 반말, 사생활, 느림)' : ' (e.g. laughing, slang, personal life, slow)') +
    `, or "overacting" if they are too robotic. Nothing else. NAME must be one of: ${names}.`;
  const ex = EXAMPLE[g.lang];
  return [
    { role: 'system', content: system },
    { role: 'user', content: ex.user },
    { role: 'assistant', content: ex.reply },
    { role: 'user', content: `${ko ? '질문' : 'Question'}: ${q.text[g.lang]}\n\n${ko ? '답변' : 'Answers'}:\n${listing}` },
  ];
}

/** 모델 출력에서 지목한 이름과 고발 대사를 뽑는다. 후보 이름이 없으면 null. */
export function parseVerdict(g: Game, voter: PlayerId, raw: string): { target: PlayerId; reason: string } | null {
  const text = raw.trim();
  const candidates = alive(g).filter((p) => p.id !== voter);
  let best: { id: PlayerId; at: number } | null = null;
  for (const p of candidates) {
    const at = text.toUpperCase().indexOf(p.name.toUpperCase());
    if (at >= 0 && (!best || at < best.at)) best = { id: p.id, at };
  }
  if (!best) return null;
  const name = g.players[best.id].name;
  const reason = (text.slice(best.at + name.length).split('\n')[0] ?? '').replace(/^[\s*:：\-–—,.]+/, '').trim();
  return { target: best.id, reason };
}

/**
 * 모델이 댄 이유를 다듬어 둔 고발 문구로 바꾼다. 1.7B 모델이 직접 쓴 한국어 문장은 어색해서,
 * 판단(누구·왜)은 모델이 하고 말은 사람이 쓴 문구가 한다.
 */
export function verdictLine(
  g: Game,
  answers: Answer[],
  target: PlayerId,
  reason: string,
  rng: Rng,
  used: ReadonlySet<string> = new Set(),
): string {
  const answer = answers.find((a) => a.playerId === target);
  const n = g.players[target].name;
  const lines = ACCUSE[g.lang];
  const p = answer?.humanness.score ?? 0;
  // 같은 라운드에서 같은 대사가 반복되지 않게, 아직 안 쓴 문구를 고른다
  const fresh = (pool: string[] | undefined, v: Parameters<typeof fill>[1]) =>
    shuffle(pool ?? [], rng).map((t) => fill(t, v)).find((l) => !used.has(l));

  let line: string | undefined;
  if (/overact|robot|과잉|기계 같|너무 기계/i.test(reason)) line = fresh(lines.overact, { n, p });
  if (!line) {
    const label = STRINGS[g.lang].signals;
    const r = reason.toLowerCase();
    const hit = answer?.humanness.hits.find((h) => h.weight > 0 && r.includes((label[h.signal] ?? h.signal).toLowerCase()));
    if (hit) line = fresh(lines[hit.signal], { n, m: hit.match, s: hit.match, p });
  }
  if (!line) {
    const own = accusationLine(g, answers, target, rng);
    if (!used.has(own)) line = own;
  }
  return line ?? fresh(lines.agree, { n }) ?? fill(pick(lines.agree ?? lines.vibes!, rng), { n, p });
}

export async function llmAccusation(
  llm: LlmClient,
  g: Game,
  answers: Answer[],
  fallback: Accusation,
  rng: Rng,
  signal?: AbortSignal,
  used: ReadonlySet<string> = new Set(),
): Promise<Accusation> {
  try {
    const raw = await llm.chat(judgePrompt(g, answers, fallback.accuser, rng), {
      maxTokens: 24,
      temperature: 0.4,
      signal,
      timeoutMs: 12_000,
    });
    const v = parseVerdict(g, fallback.accuser, raw);
    if (!v) throw new Error(`이름 없음: ${raw}`);
    return { accuser: fallback.accuser, target: v.target, line: verdictLine(g, answers, v.target, v.reason, rng, used), byLlm: true };
  } catch (err) {
    if (signal?.aborted) throw err;
    console.warn(`${g.players[fallback.accuser].name}: LLM 판정 실패, 코드 판정 사용`, err);
    return used.has(fallback.line) ? { ...fallback, line: verdictLine(g, answers, fallback.target, '', rng, used) } : fallback;
  }
}
