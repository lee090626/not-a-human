import { useSyncExternalStore } from 'react';
import {
  ACCUSE_SECONDS,
  accuse,
  agreeLine,
  alive,
  ANSWER_SECONDS,
  crowdTarget,
  currentQuestion,
  DEFENSE_SECONDS,
  persuade,
  pickDefender,
  reconsider,
  reconsiderAi,
  newGame,
  outcome,
  resolveRound,
  scoreAnswer,
  scriptedAnswer,
  summarize,
  type Accusation,
  type Answer,
  type Game,
  type PlayerId,
} from './game/engine';
import { dailySeed, loadDaily, saveDaily, today } from './daily';
import { llmAnswer } from './game/llmAnswer';
import { aiDefense, llmAccusation } from './game/llmJudge';
import { shuffle, type Rng } from './game/rng';
import { seededRng } from './game/rng';
import { detectLang, type Lang } from './i18n';
import { hasWebGPU, loadWebLlm, type LlmClient } from './llm/client';

export const MODEL_ID = 'Qwen3-1.7B-q4f16_1-MLC';

/**
 * 한 라운드의 진행 단계. 화면은 이 값만 보고 그린다.
 * answering → revealing → accusing → (고발권이 남았으면 accuse → swaying) → (최다 고발이 AI면 aiDefense → aiReconsidering, 사람이면 defense → reconsidering) → voting → result → (다음 라운드 answering | over)
 */
export type Phase =
  | { kind: 'answering'; startedAt: number; deadline: number }
  | { kind: 'revealing'; shown: number }
  | { kind: 'accusing'; shown: number; /** LLM이 지금 판단 중인 AI */ judging?: PlayerId }
  | { kind: 'accuse'; deadline: number }
  | { kind: 'swaying'; shown: number }
  | { kind: 'aiDefense'; speaker: PlayerId; /** LLM이 쓰는 중이면 null */ line: string | null }
  | { kind: 'aiReconsidering'; shown: number }
  | { kind: 'defense'; deadline: number }
  | { kind: 'reconsidering'; shown: number }
  | { kind: 'voting' }
  | { kind: 'result' }
  | { kind: 'over' };

export type ModelStatus =
  | { state: 'off' }
  | { state: 'loading'; progress: number }
  | { state: 'ready' }
  | { state: 'failed'; message: string };

export interface AppState {
  lang: Lang;
  screen: 'landing' | 'game';
  game: Game | null;
  phase: Phase | null;
  draft: string;
  /** 이번 라운드 답변. 공개 순서대로 섞여 있다. */
  answers: Answer[];
  /** 답을 끝낸 AI(입력 중 표시용) */
  aiDone: PlayerId[];
  /** 처음 나온 고발. 고발 카드는 이것을 그대로 보여준다. */
  accusations: Accusation[];
  /** 내가 먼저 한 고발(이번 라운드에 했을 때만) */
  myAccusation: { target: PlayerId; line: string } | null;
  /** 내 고발을 듣고 지목을 바꾼 AI들 */
  swayed: Accusation[];
  /** AI의 변론(가장 많이 고발당한 참가자가 AI일 때만). 다음 단계에서도 계속 보인다. */
  aiDefense: { speaker: PlayerId; line: string; byLlm: boolean } | null;
  /** AI 변론을 듣고 마음을 바꾼 AI들의 새 고발 */
  aiReactions: Accusation[];
  /** 내 변론(내가 가장 많이 고발당했을 때만) */
  defense: string | null;
  /** 변론을 듣고 마음을 바꾼 AI들의 새 고발 */
  reactions: Accusation[];
  /** 내 고발과 변론까지 반영한 지금의 고발. 투표에 쓴다. */
  finalAccusations: Accusation[];
  myVote: PlayerId | null;
  model: ModelStatus;
}

let state: AppState = {
  lang: detectLang(),
  screen: 'landing',
  game: null,
  phase: null,
  draft: '',
  answers: [],
  aiDone: [],
  accusations: [],
  myAccusation: null,
  swayed: [],
  aiDefense: null,
  aiReactions: [],
  defense: null,
  reactions: [],
  finalAccusations: [],
  myVote: null,
  model: { state: 'off' },
};

const listeners = new Set<() => void>();
function patch(p: Partial<AppState>) {
  state = { ...state, ...p };
  listeners.forEach((l) => l());
}
export const getState = () => state;
export function useApp(): AppState {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => state,
  );
}

export function setLang(lang: Lang) {
  localStorage.setItem('lang', lang);
  patch({ lang });
}

// ── 모델: 게임과 따로 로드되고, 준비되면 다음 답변부터 쓰인다 ──

let llm: LlmClient | null = null;
let loading: Promise<void> | null = null;

export const canUseLlm = hasWebGPU;

export function enableLlm() {
  if (loading || !canUseLlm()) return;
  patch({ model: { state: 'loading', progress: 0 } });
  loading = loadWebLlm(MODEL_ID, (r) => patch({ model: { state: 'loading', progress: r.progress } }))
    .then((client) => {
      llm = client;
      patch({ model: { state: 'ready' } });
    })
    .catch((err) => {
      loading = null;
      console.error(err);
      patch({ model: { state: 'failed', message: err instanceof Error ? err.message : String(err) } });
    });
}

// ── 게임 진행 ──

let rng: Rng = seededRng(1);
let run = 0; // 새 게임을 시작하면 이전 게임의 비동기 작업이 상태를 건드리지 않게 한다
let runCtrl = new AbortController(); // 나가거나 새 게임을 시작하면 진행 중인 LLM 생성을 취소한다
let timer: ReturnType<typeof setTimeout> | null = null;
let aiAnswers: Promise<Answer[]> | null = null;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const clearTimer = () => timer && (clearTimeout(timer), (timer = null));

function newRun() {
  run++;
  runCtrl.abort();
  runCtrl = new AbortController();
}

/** 오늘의 문제는 모두에게 같아야 하므로 LLM 없이 대본 AI로만 한다. */
const brain = () => (state.game?.daily ? null : llm);

export const startGame = () => start(Math.floor(Math.random() * 2 ** 31), null);

export function startDaily() {
  const date = today();
  if (!loadDaily(date)) start(dailySeed(date), date);
}

function start(seed: number, daily: string | null) {
  newRun();
  clearTimer();
  rng = seededRng(seed);
  const game = newGame(rng, state.lang, daily);
  patch({ screen: 'game', game, accusations: [], myVote: null });
  beginRound();
}

export function quit() {
  newRun();
  clearTimer();
  patch({ screen: 'landing', game: null, phase: null });
}

function beginRound() {
  const g = state.game!;
  const id = run;
  const startedAt = Date.now();
  const deadline = startedAt + ANSWER_SECONDS * 1000;
  patch({ phase: { kind: 'answering', startedAt, deadline }, draft: '', answers: [], aiDone: [], accusations: [], myAccusation: null, swayed: [], aiDefense: null, aiReactions: [], defense: null, reactions: [], finalAccusations: [], myVote: null });
  aiAnswers = collectAiAnswers(g, id);
  clearTimer();
  timer = setTimeout(() => id === run && submitAnswer(), deadline - startedAt);
}

/** AI 답변을 모은다. LLM이 있으면 쓰고, 없거나 실패하면 대본으로. 사람이 타이핑하는 동안 뒤에서 돈다. */
async function collectAiAnswers(g: Game, id: number): Promise<Answer[]> {
  const out: Answer[] = [];
  for (const p of shuffle(alive(g).filter((p) => !p.isHuman), rng)) {
    const scripted = scriptedAnswer(g, p.id, rng);
    let text = scripted.text;
    const model = currentQuestion(g).answer ? null : brain(); // 작은 모델은 계산을 틀리므로 계산 문제는 대본으로
    if (model) {
      try {
        text = await llmAnswer(model, g, p.id, runCtrl.signal);
      } catch (err) {
        console.warn(`${p.name}: LLM 실패, 대본 사용`, err);
      }
    } else {
      await sleep(scripted.ms); // 입력 중 표시가 자연스럽게 하나씩 끝나도록
    }
    if (id !== run) return out;
    out.push(scoreAnswer(g, p.id, text, scripted.ms));
    patch({ aiDone: [...state.aiDone, p.id] });
  }
  return out;
}

export function setDraft(draft: string) {
  patch({ draft });
}

export async function submitAnswer() {
  const phase = state.phase;
  if (phase?.kind !== 'answering') return;
  clearTimer();
  const id = run;
  const g = state.game!;
  const ms = Math.min(Date.now() - phase.startedAt, ANSWER_SECONDS * 1000);
  const mine = scoreAnswer(g, g.humanId, state.draft.trim(), ms);
  patch({ phase: { kind: 'revealing', shown: 0 } });

  const ais = await aiAnswers!;
  if (id !== run) return;
  const answers = shuffle([mine, ...ais], rng);
  patch({ answers });
  for (let i = 1; i <= answers.length; i++) {
    await sleep(i === 1 ? 300 : 650);
    if (id !== run) return;
    patch({ phase: { kind: 'revealing', shown: i } });
  }

  await sleep(900);
  if (id !== run) return;
  const byCode = accuse(g, answers, rng);
  const model = brain();
  if (model) {
    // 진짜 LLM 모드: AI마다 모델이 답을 직접 읽고 지목한다. 실패하면 그 AI만 코드 판정으로.
    const accusations: Accusation[] = [];
    patch({ accusations, phase: { kind: 'accusing', shown: 0, judging: byCode[0]?.accuser } });
    for (let i = 0; i < byCode.length; i++) {
      const started = Date.now();
      let a: Accusation;
      try {
        const used = new Set(accusations.map((x) => x.line));
        const crowd = g.players[byCode[i].accuser].trait === 'copycat' ? crowdTarget(accusations, byCode[i].accuser) : null;
        // 따라쟁이는 모델에게 묻지 않고 앞에서 가장 많이 나온 이름을 따른다.
        a = crowd !== null ? { accuser: byCode[i].accuser, target: crowd, line: agreeLine(g, crowd, rng, used) } : await llmAccusation(model, g, answers, byCode[i], rng, runCtrl.signal, used);
      } catch {
        return; // 판이 끝나 취소됨
      }
      await sleep(Math.max(0, (i === 0 ? 400 : 1200) - (Date.now() - started)));
      if (id !== run) return;
      accusations.push(a);
      patch({ accusations: [...accusations], phase: { kind: 'accusing', shown: i + 1, judging: byCode[i + 1]?.accuser } });
    }
  } else {
    patch({ accusations: byCode, phase: { kind: 'accusing', shown: 0 } });
    for (let i = 1; i <= byCode.length; i++) {
      await sleep(i === 1 ? 400 : 1400);
      if (id !== run) return;
      patch({ phase: { kind: 'accusing', shown: i } });
    }
  }
  await sleep(700);
  if (id !== run) return;
  patch({ finalAccusations: state.accusations });
  if (g.accusedByHuman === null) {
    const deadline = Date.now() + ACCUSE_SECONDS * 1000;
    patch({ draft: '', phase: { kind: 'accuse', deadline } });
    timer = setTimeout(() => id === run && skipAccusation(), ACCUSE_SECONDS * 1000);
    return;
  }
  await defend(id);
}

/** 고발하지 않고 넘어간다. 고발권은 다음 라운드에 남는다. */
export function skipAccusation() {
  if (state.phase?.kind !== 'accuse') return;
  clearTimer();
  patch({ draft: '' });
  void defend(run);
}

/** 한 판에 한 번, 사람이 먼저 AI 하나를 고발해 표를 움직인다. */
export async function submitAccusation(target: PlayerId) {
  const line = state.draft.trim();
  if (state.phase?.kind !== 'accuse' || !line) return;
  clearTimer();
  const id = run;
  const g = { ...state.game!, accusedByHuman: target };
  const { revised, changed } = persuade(g, state.answers, state.finalAccusations, target, line, rng);
  patch({ game: g, draft: '', myAccusation: { target, line }, swayed: changed, phase: { kind: 'swaying', shown: 0 } });
  for (let i = 1; i <= changed.length; i++) {
    await sleep(i === 1 ? 900 : 1400);
    if (id !== run) return;
    patch({ phase: { kind: 'swaying', shown: i } });
  }
  await sleep(changed.length ? 900 : 1600);
  if (id !== run) return;
  patch({ finalAccusations: revised });
  await defend(id);
}

/** 가장 많이 고발당한 한 명만 변론한다. AI 변론 뒤 표가 사람에게 옮겨와도 사람 차례는 따로 없다. */
async function defend(id: number) {
  const g = state.game!;
  let accusations = state.finalAccusations;
  const speaker = pickDefender(g, accusations, rng);
  if (speaker === g.humanId) {
    // 시간이 다 되면 쓴 데까지(없으면 빈 변론) 제출된다.
    const deadline = Date.now() + DEFENSE_SECONDS * 1000;
    patch({ draft: '', phase: { kind: 'defense', deadline } });
    timer = setTimeout(() => id === run && submitDefense(), DEFENSE_SECONDS * 1000);
    return;
  }
  if (speaker !== null) {
    patch({ phase: { kind: 'aiDefense', speaker, line: null } });
    const { line, byLlm } = await aiDefense(brain(), g, speaker, accusations, rng, runCtrl.signal);
    if (id !== run) return;
    patch({ aiDefense: { speaker, line, byLlm }, phase: { kind: 'aiDefense', speaker, line } });
    // 변론을 들은 고발자들이 다시 생각한다. 고발 카드는 처음 고발을 그대로 두고, 재심 결과만 하나씩 보여준다.
    const { revised, changed } = reconsiderAi(g, state.answers, accusations, speaker, line, rng);
    patch({ aiReactions: changed, phase: { kind: 'aiReconsidering', shown: 0 } });
    await sleep(1800);
    if (id !== run) return;
    for (let i = 1; i <= changed.length; i++) {
      await sleep(i === 1 ? 900 : 1400);
      if (id !== run) return;
      patch({ phase: { kind: 'aiReconsidering', shown: i } });
    }
    await sleep(changed.length ? 900 : 1600);
    if (id !== run) return;
    accusations = revised;
  }
  patch({ finalAccusations: accusations, phase: { kind: 'voting' } });
}

export async function submitDefense() {
  if (state.phase?.kind !== 'defense') return;
  clearTimer();
  const id = run;
  const g = state.game!;
  const defense = state.draft.trim();
  const { revised, changed } = reconsider(g, state.answers, state.finalAccusations, defense, rng);
  patch({ defense, draft: '', reactions: changed, finalAccusations: revised, phase: { kind: 'reconsidering', shown: 0 } });
  for (let i = 1; i <= changed.length; i++) {
    await sleep(i === 1 ? 900 : 1400);
    if (id !== run) return;
    patch({ phase: { kind: 'reconsidering', shown: i } });
  }
  await sleep(changed.length ? 900 : 1600);
  if (id !== run) return;
  patch({ phase: { kind: 'voting' } });
}

export function vote(target: PlayerId) {
  if (state.phase?.kind !== 'voting') return;
  const g = state.game!;
  const final = state.finalAccusations;
  const votes = [...final.map((a) => ({ voter: a.accuser, target: a.target })), { voter: g.humanId, target }];
  const next = resolveRound(g, state.answers, final, votes);
  // 승패가 정해지는 순간 저장한다. 결과 화면을 안 보고 나가도 다시 할 수 없다.
  if (next.daily && outcome(next) !== 'playing') {
    saveDaily({ date: next.daily, score: summarize(next).score, won: outcome(next) === 'survived' });
  }
  patch({ game: next, myVote: target, phase: { kind: 'result' } });
}

export function continueGame() {
  if (state.phase?.kind !== 'result') return;
  if (outcome(state.game!) === 'playing') beginRound();
  else patch({ phase: { kind: 'over' } });
}
