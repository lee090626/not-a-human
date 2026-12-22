import type { ChatMessage, LlmClient } from '../llm/client';
import { STRINGS, type Lang } from '../i18n';
import type { Accusation, Answer, Game, PlayerId } from './engine';
import type { Hit } from './humanness';
import { accusationLine, alive, currentQuestion, hasGrudge, isWrong, scriptedDefense, type Player } from './engine';
import { cleanAnswer } from './llmAnswer';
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
      'Question: What did you eat today?\n\nAnswers:\nZAP: I consumed 40 watts of electricity. [machine clues: machine words "electricity"]\n' +
      'ZED: lol just cereal tbh [human clues: laughing "lol", slang "tbh", no punctuation]\n' +
      'KAI: Nothing. Food is not in my specification. [no clues]',
    reply: 'ZED: laughing',
  },
  ko: {
    user:
      '질문: 오늘 뭐 먹었어?\n\n답변:\nZAP: 전기 40와트를 섭취했습니다. [기계 단서: 기계 용어 "전기"]\n' +
      'ZED: 아 그냥 라면 먹음 ㅋㅋ [인간 단서: 웃음 "ㅋㅋ", 반말 "먹음", 마침표 없음]\n' +
      'KAI: 아무것도 먹지 않았습니다. 음식은 제 사양에 없습니다. [단서 없음]',
    reply: 'ZED: 웃음',
  },
};

/** AI의 성격을 판정 프롬프트에 넣는 한 문장. 따라쟁이는 session이 코드로 처리한다. */
function traitHint(g: Game, me: Player, others: PlayerId[]): string {
  if (me.trait === 'numbers') return 'You trust only the clues, never your intuition. ';
  if (me.trait === 'paranoid') return 'You are especially suspicious of answers that try too hard to sound robotic. ';
  if (me.trait === 'stickler') return 'You are especially suspicious of casual tone and missing punctuation. ';
  const foes = me.trait === 'grudge' ? others.filter((id) => hasGrudge(g, me.id, id)).map((id) => g.players[id].name) : [];
  return foes.length ? `You hold a grudge against ${foes.join(', ')}, who accused you before. ` : '';
}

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
  const listing = others
    .map((a) => `${g.players[a.playerId].name}: ${a.text || '…'} [${clues(a, g.lang)}${isWrong(g, a) ? (ko ? ' / 인간 단서: 계산 틀림' : ' / human clues: wrong number') : ''}]`)
    .join('\n');
  const names = others.map((a) => g.players[a.playerId].name).join(', ');
  const system =
    `You are ${me.name}, an AI in a chat room of AIs. Exactly one player is secretly a human pretending to be an AI. ` +
    `Each answer comes with clues found by a text analyzer. Human clues (laughing, slang, casual tone, feelings, personal life, typos) point to the human. ` +
    `A human may also overact like a robot, so an answer that is far more robotic than the others is suspicious too. ` +
    traitHint(g, me, others.map((a) => a.playerId)) +
    `Name the player most likely to be the human. Reply in exactly this format: NAME: the one clue that gave them away` +
    (ko ? ' (copy the clue word as written, e.g. 웃음, 반말, 사생활)' : ' (e.g. laughing, slang, personal life)') +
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

const DEFENSE_EXAMPLE: Record<Lang, { user: string; reply: string }> = {
  en: {
    user: 'Accusations against you:\nZAP: Emoji detected. Statistically, that is carbon-based behavior.',
    reply: 'Emoji are a formatting artifact, ZAP. My output is within normal parameters.',
  },
  ko: {
    user: '저를 지목한 말:\nZAP: 이모지가 감지되었습니다. 통계적으로 탄소 기반 생명체의 행동입니다.',
    reply: '이모지는 출력 형식의 부산물입니다, ZAP 님. 제 출력은 정상 범위 안에 있습니다.',
  },
};

/** 고발당한 AI가 자기 변론을 쓰는 프롬프트. 자기를 지목한 말을 그대로 보여준다. */
export function defensePrompt(g: Game, id: PlayerId, accusations: Accusation[]): ChatMessage[] {
  const p = g.players[id];
  const ko = g.lang === 'ko';
  const against = accusations
    .filter((a) => a.target === id)
    .map((a) => `${g.players[a.accuser].name}: ${a.line}`)
    .join('\n');
  const system = ko
    ? `너는 "${p.name}"라는 AI다. AI들만 있는 채팅방에서 누군가 너를 사람이라고 지목했다. 사람이라는 말을 인정하지 말고, 그 말에 대해 한 문장(40자 안팎)으로만 해명해라. 예시처럼 차분하고 무표정한 기계 말투의 존댓말(~습니다/~입니다)로 답해라. 따옴표, 이름표, 이모지, 줄임말, 반말, 느낌표 금지.`
    : `You are "${p.name}", an AI in a chat room of AIs. One of them accused you of being human. Reply with exactly one short sentence (under 25 words) that denies being human and answers the accusation, in the calm, deadpan, slightly robotic style of the example. No quotes. No emoji, no slang, no exclamation marks.`;
  const ex = DEFENSE_EXAMPLE[g.lang];
  return [
    { role: 'system', content: system },
    { role: 'user', content: ex.user },
    { role: 'assistant', content: ex.reply },
    { role: 'user', content: `${ko ? '저를 지목한 말' : 'Accusations against you'}:\n${against}` },
  ];
}

/** 변론이 이보다 길면 사람 한 줄 해명과 어긋나므로 버린다. */
const MAX_DEFENSE_CHARS: Record<Lang, number> = { en: 140, ko: 70 };

export async function llmDefense(llm: LlmClient, g: Game, id: PlayerId, accusations: Accusation[], signal?: AbortSignal): Promise<string> {
  const raw = await llm.chat(defensePrompt(g, id, accusations), { maxTokens: 40, temperature: 0.7, signal, timeoutMs: 12_000 });
  const text = cleanAnswer(g.players[id].name, raw);
  if (text.length < 4) throw new Error(`빈 변론: ${raw}`);
  if (text.length > MAX_DEFENSE_CHARS[g.lang]) throw new Error(`긴 변론: ${text}`);
  // 사람 티가 나는 변론도 그대로 쓴다. 그 실수를 보여주고, 재심에서 벌을 받게 한다.
  return text;
}

/** LLM이 있으면 LLM 변론, 없거나 실패하면 대본 변론. */
export async function aiDefense(
  llm: LlmClient | null,
  g: Game,
  id: PlayerId,
  accusations: Accusation[],
  rng: Rng,
  signal?: AbortSignal,
): Promise<{ line: string; byLlm: boolean }> {
  if (llm) {
    try {
      return { line: await llmDefense(llm, g, id, accusations, signal), byLlm: true };
    } catch (err) {
      console.warn(`${g.players[id].name}: LLM 변론 실패, 대본 사용`, err);
    }
  }
  return { line: scriptedDefense(g, id, accusations, rng), byLlm: false };
}
