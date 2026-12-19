import type { Lang } from '../i18n';
import type { ChatMessage, LlmClient } from '../llm/client';
import type { Game, PlayerId } from './engine';
import { currentQuestion } from './engine';
import { analyze } from './humanness';
import { QUESTIONS } from './questions';

/** LLM에게 줄 프롬프트. 같은 목소리(voice)의 대본 답 두 개를 예시로 넣어 말투를 맞춘다. */
export function answerPrompt(g: Game, id: PlayerId): ChatMessage[] {
  const p = g.players[id];
  const lang: Lang = g.lang;
  const q = currentQuestion(g);
  const pool = QUESTIONS.filter((x) => x.id !== q.id);
  const examples = [0, 1, 2].map((k) => pool[(p.voice * 3 + k) % pool.length]);
  const rules =
    lang === 'ko'
      ? `너는 "${p.name}"라는 AI다. 다른 AI들과 채팅 중이다. 질문에 한국어 존댓말(~습니다/~입니다)로 한두 문장(40자 안팎)만 답해라. 너는 사람이 아니라 AI라는 것이 드러나게, 예시처럼 재치 있고 무표정한 기계 말투로 답해라. 질문을 되풀이하지 마라. 이모지, 줄임말, 반말, 느낌표 금지.`
      : `You are "${p.name}", an AI chatting with other AIs. Answer in English, one or two short sentences (under 25 words). Answer as an AI, not as a human, in the witty, deadpan, slightly robotic style of the examples. Do not repeat the question. No emoji, no slang, no exclamation marks.`;
  const shots = examples.flatMap((x): ChatMessage[] => [
    { role: 'user', content: x.text[lang] },
    { role: 'assistant', content: x.ai[lang][p.voice % x.ai[lang].length] },
  ]);
  return [{ role: 'system', content: rules }, ...shots, { role: 'user', content: q.text[lang] }];
}

export function cleanAnswer(name: string, raw: string): string {
  let t = raw.trim().split('\n').find((l) => l.trim()) ?? '';
  t = t.replace(new RegExp(`^\\s*${name}\\s*[:：]\\s*`, 'i'), '');
  t = t.replace(/^["'“”‘’「」]+|["'“”‘’「」]+$/g, '').trim();
  return t.length > 160 ? `${t.slice(0, 157).trimEnd()}…` : t;
}

/** 작은 모델이 말투를 놓쳐 사람처럼 답하면 게임 밸런스가 깨진다. 이보다 인간력이 높으면 버린다. */
export const MAX_AI_HUMANNESS = 35;

export async function llmAnswer(llm: LlmClient, g: Game, id: PlayerId, signal?: AbortSignal): Promise<string> {
  const raw = await llm.chat(answerPrompt(g, id), { maxTokens: 70, temperature: 0.7, signal, timeoutMs: 12_000 });
  const text = cleanAnswer(g.players[id].name, raw);
  if (text.length < 4) throw new Error(`빈 답변: ${raw}`);
  const h = analyze(text, g.lang).score;
  if (h > MAX_AI_HUMANNESS) throw new Error(`AI답지 않은 답변(인간력 ${h}%): ${text}`);
  return text;
}
