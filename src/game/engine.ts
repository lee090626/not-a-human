import type { Lang } from '../i18n';
import { analyze, strongestTell, type Humanness } from './humanness';
import { dailyNumber } from '../daily';
import { checkNumber, dailyFinal, FINALS } from './finals';
import { ACCUSE, AI_DEFENSE, AI_WITHDRAW, BACKFIRE, fill, PILE_ON, SWAYED, WITHDRAW } from './lines';
import { MISSIONS, type Mission } from './missions';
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
/** 마지막 계산 문제에서 틀린 수를 적은 참가자에게 붙는 의심. */
const WRONG_PENALTY = 25;
/** 사람이 먼저 고발할 때 주는 시간. 고발은 한 판에 한 번만 한다. */
export const ACCUSE_SECONDS = 30;
/** 버틴 라운드마다, 그리고 끝까지 살아남았을 때 받는 점수. 미션 점수는 따로 더한다. */
export const ROUND_POINTS = 100;
export const WIN_POINTS = 200;

/**
 * AI의 성격. 다섯 AI가 하나씩 나눠 갖고, 누구를 의심할지에 영향을 준다.
 * numbers: 점수만 믿어 거의 흔들리지 않는다. copycat: 앞사람들의 다수를 따른다.
 * paranoid: 너무 기계 같은 답을 더 의심한다. stickler: 말투와 문장부호를 따진다. grudge: 자기를 지목한 상대를 기억한다.
 */
export type Trait = 'numbers' | 'copycat' | 'paranoid' | 'stickler' | 'grudge';
const TRAITS: Trait[] = ['numbers', 'copycat', 'paranoid', 'stickler', 'grudge'];
const PARANOID_FACTOR = 0.3;
/** 따라쟁이가 다수를 따를 확률. 늘 따르면 표가 한쪽으로 너무 쉽게 몰린다. */
const COPY_CHANCE = 0.5;
const STICKLER_PENALTY = 12;
const GRUDGE_PENALTY = 20;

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
  if (mine && isWrong(g, mine)) s += WRONG_PENALTY;
  return s;
}

/** 이번 라운드가 계산 문제인데 틀린 수를 적었는지. */
export const isWrong = (g: Game, a: Answer) => checkNumber(currentQuestion(g), a.text) === false;

/** 지난 라운드에 judge를 지목했거나(투표), 이번 판에 judge를 직접 고발한 참가자인지. */
export function hasGrudge(g: Game, judge: PlayerId, id: PlayerId): boolean {
  const last = g.rounds[g.rounds.length - 1];
  return !!last?.votes.some((v) => v.voter === id && v.target === judge) || (id === g.humanId && g.accusedByHuman === judge);
}

/** 성격까지 반영한, judge가 보는 의심도. */
function suspicionBy(g: Game, answers: Answer[], judge: Player, id: PlayerId): number {
  let s = suspicion(g, answers, id);
  const h = answers.find((a) => a.playerId === id)?.humanness;
  if (judge.trait === 'paranoid' && h) s += Math.max(0, median(answers.map((a) => a.humanness.score)) - h.score) * PARANOID_FACTOR;
  if (judge.trait === 'stickler' && h?.hits.some((x) => x.weight > 0 && ['noPunct', 'casual', 'lowercase', 'short'].includes(x.signal))) s += STICKLER_PENALTY;
  if (judge.trait === 'grudge' && hasGrudge(g, judge.id, id)) s += GRUDGE_PENALTY;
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
  /** AI의 성격. 사람은 null. */
  trait: Trait | null;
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
  /** 사람의 비밀 미션을 답으로 해냈는지. 점수는 이 라운드를 버텨야 받는다. */
  missionDone: boolean;
}

export interface Game {
  lang: Lang;
  players: Player[];
  humanId: PlayerId;
  questions: Question[];
  rounds: Round[];
  /** 지난 라운드에 다수와 다르게 투표한 사람들 */
  deviants: PlayerId[];
  /** 라운드마다 하나씩, 사람만 보는 미션 */
  missions: Mission[];
  /** 사람이 직접 고발한 상대. 한 판에 한 번이라 null이 아니면 이미 쓴 것이다. */
  accusedByHuman: PlayerId | null;
  /** 오늘의 문제면 날짜(YYYY-MM-DD), 일반 게임이면 null */
  daily: string | null;
}

export function newGame(rng: Rng, lang: Lang, daily: string | null = null): Game {
  const names = shuffle(CODENAMES, rng).slice(0, PLAYERS);
  const humanId = Math.floor(rng() * PLAYERS);
  const voices = shuffle([0, 1, 2, 3, 4], rng);
  let v = 0;
  const players = names.map((name, id) => ({ id, name, isHuman: id === humanId, alive: true, voice: id === humanId ? -1 : voices[v++], trait: null as Trait | null }));
  const questions = [...shuffle(QUESTIONS, rng).slice(0, ROUNDS - 1), daily ? dailyFinal(dailyNumber(daily)) : pick(FINALS, rng)];
  const traits = shuffle(TRAITS, rng);
  for (const p of players) if (!p.isHuman) p.trait = traits.pop()!;
  // 계산 문제에서 '숫자 넣기'는 미션이 되지 않으므로 마지막 라운드에는 주지 않는다.
  const missions = shuffle(MISSIONS, rng).slice(0, ROUNDS);
  if (missions[ROUNDS - 1].id === 'number') missions.reverse();
  return { lang, players, humanId, questions, rounds: [], deviants: [], missions, accusedByHuman: null, daily };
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

/** 한 라운드에 변론은 한 명만 한다: 사람이든 AI든 가장 많이 고발당한 참가자(동점은 무작위). 고발이 없으면 null. */
export function pickDefender(g: Game, accusations: Accusation[], rng: Rng): PlayerId | null {
  const counts = new Map<PlayerId, number>();
  for (const a of accusations) counts.set(a.target, (counts.get(a.target) ?? 0) + 1);
  const candidates = alive(g).filter((p) => counts.has(p.id));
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
  // 따라쟁이는 남들 말을 다 듣고 마지막에 말한다.
  const order = shuffle(living.filter((p) => !p.isHuman), rng).sort((a, b) => Number(a.trait === 'copycat') - Number(b.trait === 'copycat'));
  for (const ai of order) {
    let best: { id: PlayerId; s: number } | null = null;
    for (const p of living) {
      if (p.id === ai.id) continue;
      const s = suspicionBy(g, answers, ai, p.id) + (rng() * 2 - 1) * noise * (ai.trait === 'numbers' ? 0.4 : 1);
      if (!best || s > best.s) best = { id: p.id, s };
    }
    const crowd = ai.trait === 'copycat' && rng() < COPY_CHANCE ? crowdTarget(out, ai.id) : null;
    const target = crowd ?? best!.id;
    // 같은 라운드에서 같은 대사가 겹치지 않게 몇 번 다시 뽑고, 그래도 겹치면 동의 대사로
    let line = (crowd !== null ? agreeLine(g, target, rng, new Set(out.map((a) => a.line))) : grudgeLine(g, ai, target, rng)) ?? accusationLine(g, answers, target, rng, byId.get(target));
    for (let i = 0; i < 6 && out.some((a) => a.line === line); i++) line = accusationLine(g, answers, target, rng, byId.get(target));
    if (out.some((a) => a.line === line)) {
      const fresh = shuffle(ACCUSE[g.lang].agree ?? [], rng).map((t) => fill(t, { n: g.players[target].name })).find((l) => !out.some((a) => a.line === l));
      if (fresh) line = fresh;
    }
    out.push({ accuser: ai.id, target, line });
  }
  return out;
}

/** 지금까지 가장 많이 지목된 참가자(자기 자신 제외). 따라쟁이가 고른다. */
export function crowdTarget(accusations: Accusation[], self: PlayerId): PlayerId | null {
  const counts = new Map<PlayerId, number>();
  for (const a of accusations) if (a.target !== self) counts.set(a.target, (counts.get(a.target) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

/** 앞사람 말에 동의하는 대사. 이미 나온 문구는 피한다. */
export function agreeLine(g: Game, target: PlayerId, rng: Rng, used: ReadonlySet<string>): string {
  const lines = shuffle(ACCUSE[g.lang].agree!, rng).map((t) => fill(t, { n: g.players[target].name }));
  return lines.find((l) => !used.has(l)) ?? lines[0];
}

/** 뒤끝 있는 AI가 원한이 있는 상대를 지목할 때의 대사. 해당하지 않으면 null. */
function grudgeLine(g: Game, ai: Player, target: PlayerId, rng: Rng): string | null {
  return ai.trait === 'grudge' && hasGrudge(g, ai.id, target) ? fill(pick(ACCUSE[g.lang].grudge!, rng), { n: g.players[target].name }) : null;
}

/** 분류기 근거로 쓴 고발 대사. */
export function accusationLine(g: Game, answers: Answer[], target: PlayerId, rng: Rng, answer = answers.find((a) => a.playerId === target)): string {
  const lines = ACCUSE[g.lang];
  const n = g.players[target].name;
  if (answer && isWrong(g, answer)) return fill(pick(lines.wrong!, rng), { n });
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

  const round: Round = { question: currentQuestion(g), answers, accusations, votes, tally, eliminated, missionDone: missionMet(g, answers.find((a) => a.playerId === g.humanId)?.text ?? '') };
  return {
    ...g,
    players: g.players.map((p) => (p.id === eliminated ? { ...p, alive: false } : p)),
    rounds: [...g.rounds, round],
    deviants: votes.filter((v) => v.target !== eliminated).map((v) => v.voter),
  };
}

/** 지금 라운드의 미션을 이 글이 해냈는지. 입력하는 동안에도 쓴다. */
export function missionMet(g: Game, text: string): boolean {
  const others = alive(g).filter((p) => !p.isHuman).map((p) => p.name);
  return !!text.trim() && g.missions[currentRound(g)].check(text, { lang: g.lang, others });
}

/** 그 라운드에서 받은 미션 점수. 해냈어도 쫓겨나면 0점이다. */
export const missionPoints = (g: Game, round: number) =>
  g.rounds[round].missionDone && g.rounds[round].eliminated !== g.humanId ? g.missions[round].points : 0;

export type Outcome = 'playing' | 'caught' | 'survived';

export function outcome(g: Game): Outcome {
  if (!g.players[g.humanId].alive) return 'caught';
  return g.rounds.length >= ROUNDS ? 'survived' : 'playing';
}

export interface Summary {
  roundsSurvived: number;
  avgHumanness: number;
  mostHuman: Answer | null;
  score: number;
}

export function summarize(g: Game): Summary {
  const mine = g.rounds.map((r) => r.answers.find((a) => a.playerId === g.humanId)).filter((a): a is Answer => !!a);
  const avg = mine.length ? Math.round(mine.reduce((s, a) => s + a.humanness.score, 0) / mine.length) : 0;
  const mostHuman = [...mine].sort((a, b) => b.humanness.score - a.humanness.score)[0] ?? null;
  const caught = outcome(g) === 'caught';
  const roundsSurvived = caught ? g.rounds.length - 1 : g.rounds.length;
  const missions = g.rounds.reduce((s, _, i) => s + missionPoints(g, i), 0);
  const score = roundsSurvived * ROUND_POINTS + missions + (outcome(g) === 'survived' ? WIN_POINTS : 0);
  return { roundsSurvived, avgHumanness: avg, mostHuman, score };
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

/** 고발문이 상대의 실제 답에 나온 말을 짚었는지. */
export function citesAnswer(text: string, answer: string): boolean {
  const said = norm(text);
  return answer.split(/\s+/).map(norm).some((w) => [...w].length >= 3 && said.includes(w));
}

/**
 * 사람이 먼저 한 AI를 고발한다. 기계답게 말하고, 상대가 한 말을 근거로 들고, 상대가 원래 수상할수록 많이 넘어온다.
 * 고발하는 사람이 이미 수상하면 말에 힘이 없다.
 * 인간 티가 나게 몰아가면 오히려 사람에게 표가 온다. 바뀐 지목만 changed로 돌려준다.
 */
export function persuade(
  g: Game,
  answers: Answer[],
  accusations: Accusation[],
  target: PlayerId,
  text: string,
  rng: Rng,
): { revised: Accusation[]; changed: Accusation[] } {
  const score = analyze(text, g.lang).score;
  const cited = citesAnswer(text, answers.find((a) => a.playerId === target)?.text ?? '');
  const pSway = score >= 60 ? 0 : Math.max(0, Math.min(0.65, 0.2 + (45 - score) / 200 + (cited ? 0.2 : 0) + Math.min(0.2, suspicion(g, answers, target) / 100) - suspicion(g, answers, g.humanId) / 100));
  const pBack = Math.max(0, Math.min(0.6, (score - 50) / 60));
  const human = g.players[g.humanId].name;
  const name = g.players[target].name;
  const changed: Accusation[] = [];
  const pools = { sway: shuffle(SWAYED[g.lang], rng), back: shuffle(BACKFIRE[g.lang], rng) };
  const next = (pool: string[], v: { n: string; m?: string }) => {
    const t = pool.shift()!;
    pool.push(t);
    return fill(t, v);
  };
  const revised = accusations.map((a) => {
    let to: Accusation | null = null;
    if (a.target !== g.humanId && rng() < pBack) to = { ...a, target: g.humanId, line: next(pools.back, { n: human }), byLlm: false };
    else if (a.accuser !== target && a.target !== target && rng() < pSway) to = { ...a, target, line: next(pools.sway, { n: human, m: name }), byLlm: false };
    if (!to) return a;
    changed.push(to);
    return to;
  });
  return { revised, changed };
}
