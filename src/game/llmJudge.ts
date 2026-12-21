import type { ChatMessage, LlmClient } from '../llm/client';
import type { Accusation, Answer, Game, PlayerId } from './engine';
import { alive, currentQuestion } from './engine';
import { shuffle, type Rng } from './rng';

/**
 * 진짜 LLM 모드에서 AI 한 명이 이번 라운드 답들을 직접 읽고 인간을 지목한다.
 * 위치 편향을 줄이려고 투표자마다 답 순서를 섞는다. 자기 자신은 후보에서 뺀다.
 */
export function judgePrompt(g: Game, answers: Answer[], voter: PlayerId, rng: Rng): ChatMessage[] {
  const me = g.players[voter];
  const q = currentQuestion(g);
  const others = shuffle(
    answers.filter((a) => a.playerId !== voter && alive(g).some((p) => p.id === a.playerId)),
    rng,
  );
  const listing = others
    .map((a) => `${g.players[a.playerId].name} (${(a.ms / 1000).toFixed(1)}s): ${a.text || '(no answer)'}`)
    .join('\n');
  const names = others.map((a) => g.players[a.playerId].name).join(', ');
  const reasonLang = g.lang === 'ko' ? 'in Korean, polite 존댓말' : 'in English';
  const system =
    `You are ${me.name}, an AI in a chat room of AIs. Exactly one player is secretly a human pretending to be an AI. ` +
    `Humans give themselves away with feelings, personal stories, slang, typos, emoji, casual tone, or taking long to answer. ` +
    `A human may also overact like a robot. Read the answers and name the player most likely to be the human. ` +
    `Reply in exactly this format: NAME: one short, dry accusation (${reasonLang}, under 20 words). NAME must be one of: ${names}.`;
  return [
    { role: 'system', content: system },
    { role: 'user', content: `Question: ${q.text[g.lang]}\n\nAnswers:\n${listing}` },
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
  line = (line.split('\n').find((l) => l.trim()) ?? '').replace(/^["'“”]+|["'“”]+$/g, '').trim();
  if (line.length > 140) line = `${line.slice(0, 137).trimEnd()}…`;
  return { target: best.id, line };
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
      maxTokens: 60,
      temperature: 0.6,
      signal,
      timeoutMs: 12_000,
    });
    const v = parseVerdict(g, fallback.accuser, raw);
    if (!v) throw new Error(`이름 없음: ${raw}`);
    const line = v.line.length >= 4 ? v.line : fallback.target === v.target ? fallback.line : '';
    return { accuser: fallback.accuser, target: v.target, line: line || '…', byLlm: true };
  } catch (err) {
    if (signal?.aborted) throw err;
    console.warn(`${g.players[fallback.accuser].name}: LLM 판정 실패, 코드 판정 사용`, err);
    return fallback;
  }
}
