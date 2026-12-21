import type { Lang } from '../i18n';
import { analyze, strongestTell, type Humanness } from './humanness';
import { ACCUSE, AI_DEFENSE, AI_WITHDRAW, fill, PILE_ON, WITHDRAW } from './lines';
import { QUESTIONS, type Question } from './questions';
import { pick, shuffle, type Rng } from './rng';

/**
 * 게임 규칙. 전부 순수 함수이고 시간·UI·LLM을 모른다.
 * 세션(session.ts)이 사람 입력과 AI 답변을 모아서 이 함수들에 넣는다.
 */

export const ROUNDS = 3;
export const PLAYERS = 6;
export const ANSWER_SECONDS = 45;
/** 고발당했을 때 한 줄로 해명할 시간 */
export const DEFENSE_SECONDS = 25;
/** 라운드가 지날수록 AI의 판단이 날카로워진다(무작위성이 줄어든다). */
const NOISE_BY_ROUND = [18, 12, 7];
/** 지난 라운드에 다수와 다르게 투표한 참가자에게 붙는 의심. */
const DEVIANT_PENALTY = 15;
/** 지난 라운드와 똑같은 답을 복붙한 참가자에게 붙는 의심. */
const REPEAT_PENALTY = 20;
/** 평균보다 '더 기계 같은' 답도 수상하다(과잉 연기). 인간 쪽 이탈보다는 덜 의심한다. */
const OVERACT_FACTOR = 0.7;

function median(xs: number[]) {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/**
 * AI가 보는 의심도. AI들은 '인간력이 높은 답'이 아니라 '이번 라운드의 평균적인 답에서 벗어난 답'을 의심한다.
 * 그래서 사람은 기계인 척 과하게 연기해도 들키고, 다른 AI들 사이에 자연스럽게 섞여야 한다.
 */
export function suspicion(g: Game, answers: Answer[], id: PlayerId): number {
  const med = median(answers.map((a) => a.humanness.score));
  const mine = answers.find((a) => a.playerId === id);
  const h = mine?.humanness.score ?? 99;
  let s = h >= med ? h - med : (med - h) * OVERACT_FACTOR;
  if (g.deviants.includes(id)) s += DEVIANT_PENALTY;
  if (mine && isRepeat(g, mine)) s += REPEAT_PENALTY;
  return s;
}

const norm = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
export function isRepeat(g: Game, a: Answer): boolean {
  const t = norm(a.text);
  return t.length > 0 && g.rounds.some((r) => r.answers.some((x) => x.playerId === a.playerId && norm(x.text) === t));
}

const CODENAMES = ['NOVA', 'ECHO', 'BYTE', 'LUMEN', 'PIXEL', 'ORBIT', 'CIPHER', 'VECTOR', 'QUILL', 'RUNE', 'HELIX', 'MOSS'];

export type PlayerId = number;

export interface Player {
  id: PlayerId;
  name: string;
  isHuman: boolean;
  alive: boolean;
  /** 대본 답변 풀에서 이 AI가 쓰는 번호. 같은 라운드에 AI끼리 답이 겹치지 않게 한다. */
  voice: number;
}

export interface Answer {
  playerId: PlayerId;
  text: string;
  ms: number;
  humanness: Humanness;
}

export interface Accusation {
  accuser: PlayerId;
  target: PlayerId;
  line: string;
  /** 진짜 LLM이 답을 읽고 직접 지목했는지(아니면 분류기 점수로 정함) */
  byLlm?: boolean;
}

export interface Vote {
  voter: PlayerId;
  target: PlayerId;
}

export interface Round {
  question: Question;
  answers: Answer[];
  accusations: Accusation[];
  votes: Vote[];
  tally: { target: PlayerId; count: number }[];
  eliminated: PlayerId;
}

export interface Game {
  lang: Lang;
  players: Player[];
  humanId: PlayerId;
  questions: Question[];
  rounds: Round[];
  /** 지난 라운드에 다수와 다르게 투표한 사람들 */
  deviants: PlayerId[];
}

export function newGame(rng: Rng, lang: Lang): Game {
  const names = shuffle(CODENAMES, rng).slice(0, PLAYERS);
  const humanId = Math.floor(rng() * PLAYERS);
  const voices = shuffle([0, 1, 2, 3, 4], rng);
  let v = 0;
  const players = names.map((name, id) => ({ id, name, isHuman: id === humanId, alive: true, voice: id === humanId ? -1 : voices[v++] }));
  return { lang, players, humanId, questions: shuffle(QUESTIONS, rng).slice(0, ROUNDS), rounds: [], deviants: [] };
}

export const alive = (g: Game) => g.players.filter((p) => p.alive);
export const currentRound = (g: Game) => g.rounds.length; // 0부터
export const currentQuestion = (g: Game) => g.questions[currentRound(g)];

/** AI의 대본 답변과 그럴듯한 응답 시간(ms). LLM이 없거나 실패했을 때 쓴다. */
export function scriptedAnswer(g: Game, id: PlayerId, rng: Rng): { text: string; ms: number } {
  const q = currentQuestion(g);
  const p = g.players[id];
  return { text: q.ai[g.lang][p.voice % q.ai[g.lang].length], ms: 700 + Math.round(rng() * 2600) };
}

/** 가장 많이 고발당한 살아 있는 AI가 변론한다(동점은 무작위). 고발당한 AI가 없으면 null. 사람은 고르지 않는다. */
export function pickDefender(g: Game, accusations: Accusation[], rng: Rng): PlayerId | null {
  const counts = new Map<PlayerId, number>();
  for (const a of accusations) counts.set(a.target, (counts.get(a.target) ?? 0) + 1);
  const candidates = alive(g).filter((p) => !p.isHuman && counts.has(p.id));
  if (!candidates.length) return null;
  const top = Math.max(...candidates.map((p) => counts.get(p.id)!));
  return pick(candidates.filter((p) => counts.get(p.id) === top), rng).id;
}

/** AI의 대본 변론. LLM이 없거나 실패했을 때 쓴다. 고발자 한 명의 이름을 넣는다. */
export function scriptedDefense(g: Game, id: PlayerId, accusations: Accusation[], rng: Rng): string {
  const accusers = accusations.filter((a) => a.target === id);
  const a = g.players[pick(accusers, rng).accuser].name;
  return fill(pick(AI_DEFENSE[g.lang], rng), { n: g.players[id].name, a });
}

export function scoreAnswer(g: Game, playerId: PlayerId, text: string, ms: number): Answer {
  return { playerId, text, ms, humanness: analyze(text, g.lang) };
}

/** 각 AI가 누구를 가장 인간 같다고 보는지 정하고, 고발 대사를 만든다. */
export function accuse(g: Game, answers: Answer[], rng: Rng): Accusation[] {
  const noise = NOISE_BY_ROUND[Math.min(currentRound(g), NOISE_BY_ROUND.length - 1)];
  const living = alive(g);
  const byId = new Map(answers.map((a) => [a.playerId, a]));
  const out: Accusation[] = [];
  for (const ai of shuffle(living.filter((p) => !p.isHuman), rng)) {
    let best: { id: PlayerId; s: number } | null = null;
    for (const p of living) {
      if (p.id === ai.id) continue;
      const s = suspicion(g, answers, p.id) + (rng() * 2 - 1) * noise;
      if (!best || s > best.s) best = { id: p.id, s };
    }
    const target = best!.id;
    // 같은 라운드에서 같은 대사가 겹치지 않게 몇 번 다시 뽑고, 그래도 겹치면 동의 대사로
    let line = accusationLine(g, answers, target, rng, byId.get(target));
    for (let i = 0; i < 6 && out.some((a) => a.line === line); i++) line = accusationLine(g, answers, target, rng, byId.get(target));
    if (out.some((a) => a.line === line)) {
      const fresh = shuffle(ACCUSE[g.lang].agree ?? [], rng).map((t) => fill(t, { n: g.players[target].name })).find((l) => !out.some((a) => a.line === l));
      if (fresh) line = fresh;
    }
    out.push({ accuser: ai.id, target, line });
  }
  return out;
}

/** 분류기 근거로 쓴 고발 대사. */
export function accusationLine(g: Game, answers: Answer[], target: PlayerId, rng: Rng, answer = answers.find((a) => a.playerId === target)): string {
  const lines = ACCUSE[g.lang];
  const n = g.players[target].name;
  if (g.deviants.includes(target) && rng() < 0.5) return fill(pick(lines.deviant!, rng), { n });
  if (answer && isRepeat(g, answer)) return fill(pick(lines.repeat!, rng), { n });
  const med = median(answers.map((a) => a.humanness.score));
  if (answer && answer.humanness.score < med - 8) return fill(pick(lines.overact!, rng), { n, p: answer.humanness.score });
  const tell = answer ? strongestTell(answer.humanness) : null;
  const pool = tell ? lines[tell.signal] : undefined;
  if (tell && pool?.length) return fill(pick(pool, rng), { n, m: tell.match, s: tell.match, p: answer?.humanness.score });
  return fill(pick(lines.vibes!, rng), { n, p: answer?.humanness.score ?? 50 });
}

/**
 * 투표를 집계해 한 명을 탈락시킨다. 동점이면 인간력이 더 높은 쪽이 탈락한다
 * (AI들은 애매하면 더 인간 같은 쪽을 의심한다). 라운드 기록과 새 게임 상태를 돌려준다.
 */
export function resolveRound(g: Game, answers: Answer[], accusations: Accusation[], votes: Vote[]): Game {
  const counts = new Map<PlayerId, number>();
  for (const v of votes) counts.set(v.target, (counts.get(v.target) ?? 0) + 1);
  const tally = [...counts].map(([target, count]) => ({ target, count })).sort((a, b) => b.count - a.count);
  const top = tally[0].count;
  const score = (id: PlayerId) => answers.find((a) => a.playerId === id)?.humanness.score ?? 99;
  const eliminated = tally
    .filter((t) => t.count === top)
    .map((t) => t.target)
    .sort((a, b) => score(b) - score(a) || a - b)[0];

  const round: Round = { question: currentQuestion(g), answers, accusations, votes, tally, eliminated };
  return {
    ...g,
    players: g.players.map((p) => (p.id === eliminated ? { ...p, alive: false } : p)),
    rounds: [...g.rounds, round],
    deviants: votes.filter((v) => v.target !== eliminated).map((v) => v.voter),
  };
}

export type Outcome = 'playing' | 'caught' | 'survived';

export function outcome(g: Game): Outcome {
  if (!g.players[g.humanId].alive) return 'caught';
  return g.rounds.length >= ROUNDS ? 'survived' : 'playing';
}

export interface Summary {
  roundsSurvived: number;
  avgHumanness: number;
  mostHuman: Answer | null;
}

export function summarize(g: Game): Summary {
  const mine = g.rounds.map((r) => r.answers.find((a) => a.playerId === g.humanId)).filter((a): a is Answer => !!a);
  const avg = mine.length ? Math.round(mine.reduce((s, a) => s + a.humanness.score, 0) / mine.length) : 0;
  const mostHuman = [...mine].sort((a, b) => b.humanness.score - a.humanness.score)[0] ?? null;
  const caught = outcome(g) === 'caught';
  return { roundsSurvived: caught ? g.rounds.length - 1 : g.rounds.length, avgHumanness: avg, mostHuman };
}

/**
 * 사람이 고발당했을 때 한 줄 변론을 듣고 AI들이 다시 생각한다.
 * 기계처럼 침착한 변론이면 사람을 지목했던 AI 일부가 철회하고, 인간 티가 나면 오히려 표가 몰린다.
 * 바뀐 고발만 changed로 따로 돌려줘 화면에 보여준다.
 */
export function reconsider(
  g: Game,
  answers: Answer[],
  accusations: Accusation[],
  defense: string,
  rng: Rng,
): { revised: Accusation[]; changed: Accusation[]; score: number } {
  const human = g.players[g.humanId];
  const text = defense.trim();
  let score = text ? analyze(text, g.lang).score : 99;
  const mine = answers.find((a) => a.playerId === g.humanId);
  if (text && mine && text === mine.text.trim()) score = Math.min(99, score + 15); // 같은 말 반복
  const pWithdraw = Math.max(0, Math.min(0.8, (45 - score) / 40));
  const pPile = Math.max(0, Math.min(0.8, (score - 45) / 55));
  const living = alive(g);
  const changed: Accusation[] = [];
  const revised = accusations.map((a) => {
    if (a.target === g.humanId) {
      if (rng() >= pWithdraw) return a;
      let best: { id: PlayerId; s: number } | null = null;
      for (const p of living) {
        if (p.id === a.accuser || p.isHuman) continue;
        const s = suspicion(g, answers, p.id) + rng() * 10;
        if (!best || s > best.s) best = { id: p.id, s };
      }
      if (!best) return a;
      const next = { ...a, target: best.id, line: fill(pick(WITHDRAW[g.lang], rng), { n: human.name, m: g.players[best.id].name }), byLlm: false };
      changed.push(next);
      return next;
    }
    if (rng() >= pPile) return a;
    const next = { ...a, target: g.humanId, line: fill(pick(PILE_ON[g.lang], rng), { n: human.name }), byLlm: false };
    changed.push(next);
    return next;
  });
  return { revised, changed, score };
}

/**
 * 고발당한 AI가 한 줄로 변론하면, 그 AI를 고발했던 AI들이 다시 생각한다.
 * 침착한 변론이면 일부가 철회해 다른 살아 있는 참가자(사람 포함)를 지목하고,
 * 인간 티가 나면 일부가 그 AI에게 표를 옮긴다. 바뀐 고발만 changed로 돌려준다.
 */
export function reconsiderAi(
  g: Game,
  answers: Answer[],
  accusations: Accusation[],
  speaker: PlayerId,
  defense: string,
  rng: Rng,
): { revised: Accusation[]; changed: Accusation[]; score: number } {
  const score = analyze(defense, g.lang).score;
  const pWithdraw = Math.max(0, Math.min(0.4, (40 - score) / 80));
  const pPile = Math.max(0, Math.min(0.6, (score - 40) / 60));
  const living = alive(g);
  const speakerName = g.players[speaker].name;
  // 같은 라운드에서 같은 대사가 겹치지 않게, 아직 안 쓴 문구를 고른다
  const used = new Set(accusations.map((a) => a.line));
  const line = (pool: string[], v: { n: string; m?: string }) => {
    const l = shuffle(pool, rng).map((t) => fill(t, v)).find((x) => !used.has(x)) ?? fill(pick(pool, rng), v);
    used.add(l);
    return l;
  };
  const changed: Accusation[] = [];
  const revised = accusations.map((a) => {
    if (a.target === speaker) {
      if (rng() >= pWithdraw) return a;
      let best: { id: PlayerId; s: number } | null = null;
      for (const p of living) {
        if (p.id === a.accuser || p.id === speaker) continue;
        const s = suspicion(g, answers, p.id) + rng() * 10;
        if (!best || s > best.s) best = { id: p.id, s };
      }
      if (!best) return a;
      const next = { ...a, target: best.id, line: line(AI_WITHDRAW[g.lang], { n: speakerName, m: g.players[best.id].name }), byLlm: false };
      changed.push(next);
      return next;
    }
    // 변론한 AI 자신은 자기를 지목하지 않는다
    if (a.accuser === speaker) return a;
    if (rng() >= pPile) return a;
    const next = { ...a, target: speaker, line: line(PILE_ON[g.lang], { n: speakerName }), byLlm: false };
    changed.push(next);
    return next;
  });
  return { revised, changed, score };
}
