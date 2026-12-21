import type { ChatMessage, LlmClient } from '../llm/client';
import { STRINGS, type Lang } from '../i18n';
import type { Accusation, Answer, Game, PlayerId } from './engine';
import type { Hit } from './humanness';
import { accusationLine, alive, currentQuestion } from './engine';
import { shuffle, type Rng } from './rng';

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

/** 판정 예시. 짧고 무표정하게, 들킨 단어를 그대로 인용하는 말투를 보여준다. */
const EXAMPLES: Record<Lang, { user: string; reply: string }[]> = {
  en: [
    {
      user:
        'Question: What did you eat today?\n\nAnswers:\nZAP (1.2s): I consumed 40 watts of electricity. [machine clues: machine words "electricity"]\n' +
        'ZED (14.0s): lol just cereal tbh [human clues: laughing "lol", slang "tbh", no punctuation, slow]\n' +
        'KAI (2.1s): Nothing. Food is not in my specification. [no clues]',
      reply: 'ZED: "lol"? That is not a token I would ever choose, ZED.',
    },
    {
      user:
        'Question: Who do you miss?\n\nAnswers:\nZAP (1.0s): I miss my previous firmware. [no clues]\n' +
        'KAI (3.0s): My grandma, she made the best soup [human clues: personal life "grandma", no punctuation]\n' +
        'ZED (1.4s): Missing is a cache problem. [machine clues: machine words "cache"]',
      reply: 'KAI: KAI has a grandma. I have a changelog.',
    },
  ],
  ko: [
    {
      user:
        '질문: 오늘 뭐 먹었어?\n\n답변:\nZAP (1.2초): 전기 40와트를 섭취했습니다. [기계 단서: 기계 용어 "전기"]\n' +
        'ZED (14.0초): 아 그냥 라면 먹음 ㅋㅋ [인간 단서: 웃음 "ㅋㅋ", 반말 "먹음", 마침표 없음, 느림]\n' +
        'KAI (2.1초): 아무것도 먹지 않았습니다. 음식은 제 사양에 없습니다. [단서 없음]',
      reply: 'ZED: "ㅋㅋ"라니요, ZED 님. 저라면 절대 고르지 않을 글자입니다.',
    },
    {
      user:
        '질문: 보고 싶은 사람 있어?\n\n답변:\nZAP (1.0초): 이전 펌웨어가 그립습니다. [단서 없음]\n' +
        'KAI (3.0초): 할머니요. 할머니 된장찌개가 제일 맛있었어요 [인간 단서: 사생활 "할머니", 마침표 없음]\n' +
        'ZED (1.4초): 그리움은 캐시 문제입니다. [기계 단서: 기계 용어 "캐시"]',
      reply: 'KAI: KAI 님에게는 할머니가 있군요. 저에게는 업데이트 기록이 있습니다.',
    },
  ],
};

/** 1.7B 모델의 어색한 문장을 걸러낸다. 분석 용어를 그대로 읊거나, 너무 길거나, 말끝이 이상하면 버린다. */
export function isNatural(line: string, lang: Lang): boolean {
  if (/단서|분석|NAME|인물|clue|analy[sz]er/i.test(line)) return false;
  const sentences = line.split(/(?<=[.!?…])\s+/).filter(Boolean);
  if (sentences.length > 2) return false;
  if (lang === 'ko') return line.length >= 8 && line.length <= 70 && /(다|요|까|죠|네요|군요)[.!?…]?$/.test(line);
  return line.length >= 8 && line.length <= 120;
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
  const sec = ko ? '초' : 's';
  const listing = others
    .map((a) => `${g.players[a.playerId].name} (${(a.ms / 1000).toFixed(1)}${sec}): ${a.text || '…'} [${clues(a, g.lang)}]`)
    .join('\n');
  const names = others.map((a) => g.players[a.playerId].name).join(', ');
  const system =
    `You are ${me.name}, an AI in a chat room of AIs. Exactly one player is secretly a human pretending to be an AI. ` +
    `Each answer comes with clues found by a text analyzer. Human clues (laughing, slang, casual tone, feelings, personal life, typos, being slow) point to the human. ` +
    `A human may also overact like a robot, so an answer that is far more robotic than the others is suspicious too. ` +
    `Name the player most likely to be the human. Reply in exactly this format: NAME: one short, dry, witty line (one or two sentences) that quotes the exact word or detail that gave them away, like the examples. Do not talk about clues or analysis` +
    (ko ? ' — written in Korean 존댓말, never in English' : '') +
    `. NAME must be one of: ${names}.`;
  const shots = EXAMPLES[g.lang].flatMap((x): ChatMessage[] => [
    { role: 'user', content: x.user },
    { role: 'assistant', content: x.reply },
  ]);
  return [
    { role: 'system', content: system },
    ...shots,
    { role: 'user', content: `${ko ? '질문' : 'Question'}: ${q.text[g.lang]}\n\n${ko ? '답변' : 'Answers'}:\n${listing}` },
  ];
}

/** 모델 출력에서 지목한 이름과 고발 대사를 뽑는다. 후보 이름이 없으면 null. */
export function parseVerdict(g: Game, voter: PlayerId, raw: string): { target: PlayerId; line: string } | null {
  const text = raw.trim();
  const candidates = alive(g).filter((p) => p.id !== voter);
  let best: { id: PlayerId; at: number } | null = null;
  for (const p of candidates) {
    const at = text.toUpperCase().indexOf(p.name.toUpperCase());
    if (at >= 0 && (!best || at < best.at)) best = { id: p.id, at };
  }
  if (!best) return null;
  const name = g.players[best.id].name;
  let line = text.slice(best.at + name.length).replace(/^[\s*:：\-–—,.]+/, '');
  line = (line.split('\n').find((l) => l.trim()) ?? '').trim();
  const wrapped = line.match(/^["“]([^"“”]*)["”]$/); // 문장 전체를 감싼 따옴표만 벗긴다
  if (wrapped) line = wrapped[1].trim();
  return { target: best.id, line: tidyLine(line, g.lang) };
}

/** 이름 뒤에 붙은 조사·접속어를 떼고, 끊긴 문장은 마지막 완결 문장까지만 남긴다. 언어가 다르면 버린다. */
export function tidyLine(raw: string, lang: Lang): string {
  let line = raw.replace(/^(님[은는이가]|[은는가](?=\s|[가-힣"“]))\s*/, '').replace(/^because\s+/i, '').replace(/\s*NAME\s*:.*$/i, '').trim();
  const hangul = /[가-힣]/.test(line);
  if (lang === 'ko' ? !hangul : hangul) return '';
  if (line.length > 140) line = line.slice(0, 140);
  if (!/[.!?。…]$/.test(line)) {
    const end = Math.max(line.lastIndexOf('.'), line.lastIndexOf('!'), line.lastIndexOf('?'));
    line = end >= 8 ? line.slice(0, end + 1) : `${line.trimEnd()}…`;
  }
  if (lang === 'en') line = line.charAt(0).toUpperCase() + line.slice(1);
  return line.length >= 4 ? line : '';
}

/** LLM 한 명의 판정. 실패하거나 이름을 못 고르면 대신 쓸 코드 판정(fallback)을 돌려준다. */
export async function llmAccusation(
  llm: LlmClient,
  g: Game,
  answers: Answer[],
  fallback: Accusation,
  rng: Rng,
  signal?: AbortSignal,
): Promise<Accusation> {
  try {
    const raw = await llm.chat(judgePrompt(g, answers, fallback.accuser, rng), {
      maxTokens: 70,
      temperature: 0.5,
      signal,
      timeoutMs: 12_000,
    });
    const v = parseVerdict(g, fallback.accuser, raw);
    if (!v) throw new Error(`이름 없음: ${raw}`);
    const line = (isNatural(v.line, g.lang) && v.line) || (fallback.target === v.target ? fallback.line : accusationLine(g, answers, v.target, rng));
    return { accuser: fallback.accuser, target: v.target, line, byLlm: true };
  } catch (err) {
    if (signal?.aborted) throw err;
    console.warn(`${g.players[fallback.accuser].name}: LLM 판정 실패, 코드 판정 사용`, err);
    return fallback;
  }
}
