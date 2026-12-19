import type { Lang } from '../i18n';
import type { ChatMessage, LlmClient } from '../llm/client';
import type { Game, PlayerId } from './engine';
import { currentQuestion } from './engine';
import { QUESTIONS } from './questions';

/** LLM에게 줄 프롬프트. 같은 목소리(voice)의 대본 답 두 개를 예시로 넣어 말투를 맞춘다. */
export function answerPrompt(g: Game, id: PlayerId): ChatMessage[] {
  const p = g.players[id];
  const lang: Lang = g.lang;
  const q = currentQuestion(g);
  const examples = QUESTIONS.filter((x) => x.id !== q.id).slice(p.voice * 2, p.voice * 2 + 2);
  const rules =
    lang === 'ko'
      ? `너는 "${p.name}"라는 AI다. 다른 AI들과 채팅 중이다. 질문에 한국어 존댓말로 한두 문장(40자 안팎)만 답해라. 재치 있지만 무표정한 AI 말투: 정확하고, 정중하고, 약간 기계적. 이모지, 줄임말, 'ㅋㅋ', 느낌표 금지.`
      : `You are "${p.name}", an AI chatting with other AIs. Answer in English, one or two short sentences (under 25 words). Sound like a witty, deadpan AI: precise, polite, slightly robotic. No emoji, no slang, no exclamation marks.`;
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

export async function llmAnswer(llm: LlmClient, g: Game, id: PlayerId, signal?: AbortSignal): Promise<string> {
  const raw = await llm.chat(answerPrompt(g, id), { maxTokens: 70, temperature: 0.8, signal, timeoutMs: 12_000 });
  const text = cleanAnswer(g.players[id].name, raw);
  if (text.length < 4) throw new Error(`빈 답변: ${raw}`);
  return text;
}
