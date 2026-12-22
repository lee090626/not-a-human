import { useEffect, useMemo, useRef, useState } from 'react';
import { ACCUSE_SECONDS, alive, ANSWER_SECONDS, DEFENSE_SECONDS, currentQuestion, missionMet, missionPoints, outcome, ROUNDS, type Accusation, type Answer, type Game as GameT, type PlayerId } from '../game/engine';
import { dailyNumber } from '../daily';
import { analyze } from '../game/humanness';
import { CAUGHT, FAREWELL } from '../game/lines';
import { STRINGS, type Strings } from '../i18n';
import { canUseLlm, continueGame, enableLlm, quit, setDraft, skipAccusation, submitAccusation, submitAnswer, submitDefense, useApp, vote, type AppState } from '../session';
import { Avatar, Check, CheckBadge, Dots, Face, MeterBar, SignalChips, meterColor } from './common';
import { Over } from './Over';

export function Game() {
  const app = useApp();
  const t = STRINGS[app.lang];
  const g = app.game!;
  const phase = app.phase!;
  const [choice, setChoice] = useState<PlayerId | null>(null);
  const board = useRef<HTMLElement>(null);
  const choosing = phase.kind === 'voting' || phase.kind === 'accuse' ? phase.kind : null;
  // 지목과 변론을 따라 내려온 화면을, 고를 답변이 보이게 다시 올린다.
  useEffect(() => {
    if (!choosing) return;
    setChoice(null);
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    board.current?.scrollIntoView?.({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  }, [choosing]);
  if (phase.kind === 'over') return <Over app={app} />;

  // 결과 단계에서는 이미 이번 라운드가 기록돼 있으므로 질문은 마지막 라운드 것을 쓴다.
  const roundIdx = phase.kind === 'result' ? g.rounds.length - 1 : g.rounds.length;
  const question = phase.kind === 'result' ? g.rounds[roundIdx].question : currentQuestion(g);

  return (
    <div className="min-h-dvh">
      <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-4">
        <Header app={app} t={t} />

        <div className="flex-1 pb-6">
          <section key={question.id} ref={board} className="widget rise scroll-mt-16 p-2">
            <div className="bg-task px-5 pb-5 pt-4 text-white">
              <div className="tabular-nums">
                {t.round} {roundIdx + 1} {t.of} {ROUNDS}
              </div>
              <h2 className="mt-0.5 text-2xl font-bold leading-snug sm:text-[1.75rem]">{question.text[app.lang]}</h2>
              {roundIdx > 0 && phase.kind === 'answering' && <p className="mt-2 text-sm">{question.answer ? t.finalRound : t.learning}</p>}
            </div>
            {phase.kind === 'answering' ? <Roster app={app} t={t} /> : <Answers app={app} t={t} choice={choice} onChoose={setChoice} />}
          </section>
          {phase.kind !== 'answering' && phase.kind !== 'revealing' && <Accusations app={app} t={t} />}
        </div>

        {phase.kind === 'answering' && (
          <InputBox
            key="answer"
            app={app}
            t={t}
            deadline={phase.deadline}
            total={ANSWER_SECONDS}
            placeholder={t.answerPlaceholder}
            send={t.send}
            mission
            onSubmit={submitAnswer}
          />
        )}
        {phase.kind === 'accuse' && (
          <InputBox
            key="accuse"
            app={app}
            t={t}
            deadline={phase.deadline}
            total={ACCUSE_SECONDS}
            title={t.accuseTitle}
            placeholder={choice === null ? t.accusePick : t.accuseWhy(g.players[choice].name)}
            send={t.accuse}
            onSubmit={() => choice !== null && submitAccusation(choice)}
            blocked={choice === null}
            onSkip={skipAccusation}
          />
        )}
        {phase.kind === 'defense' && (
          <InputBox
            key="defense"
            app={app}
            t={t}
            deadline={phase.deadline}
            total={DEFENSE_SECONDS}
            title={t.defenseTitle(app.finalAccusations.filter((a) => a.target === g.humanId).length)}
            placeholder={t.defensePlaceholder}
            send={t.defend}
            onSubmit={submitDefense}
            allowEmpty
            alarm
          />
        )}
        {phase.kind === 'revealing' && phase.shown === 0 && (
          <div className="sticky bottom-0 bg-page py-4 text-center text-mute">
            {t.waitingOthers} <Dots />
          </div>
        )}
        {phase.kind === 'voting' && (
          <div className="sticky bottom-0 -mx-4 flex items-center gap-4 border-t border-line bg-sheet p-4 sm:mx-0 sm:border-x">
            <div className="min-w-0 flex-1">
              <div className="font-semibold">{t.votePrompt}</div>
              <div className="text-sm text-mute">{t.voteHint}</div>
            </div>
            <button
              onClick={() => choice !== null && vote(choice)}
              disabled={choice === null}
              className="min-w-28 shrink-0 self-stretch rounded-box bg-task px-4 py-3 font-semibold text-white hover:bg-task-deep disabled:bg-line disabled:text-mute"
            >
              {choice === null ? t.vote : t.voteOut(g.players[choice].name)}
            </button>
          </div>
        )}
      </div>
      {phase.kind === 'result' && <RoundResult app={app} t={t} />}
    </div>
  );
}

function Header({ app, t }: { app: AppState; t: Strings }) {
  const g = app.game!;
  const me = g.players[g.humanId];
  const m = app.model;
  return (
    <header className="sticky top-0 z-10 -mx-4 flex items-center justify-between gap-3 bg-page px-4 py-3">
      <div className="flex items-center gap-2.5">
        <Avatar p={me} size={34} />
        <div className="leading-tight">
          <div className="text-xs text-mute">{t.youAre}</div>
          <div className="font-bold">{me.name}</div>
        </div>
      </div>
      <div className="flex items-center gap-1 text-right text-sm">
        {!g.daily && m.state === 'off' && canUseLlm() && (
          <button className="px-2 py-2 text-task underline underline-offset-4 hover:text-task-deep" onClick={enableLlm}>
            {t.brainOffer}
          </button>
        )}
        {m.state === 'loading' && <span className="px-2 tabular-nums text-mute">{t.brainLoading(Math.round(m.progress * 100))}</span>}
        {g.daily && <span className="px-2 font-semibold">{t.daily(dailyNumber(g.daily))}</span>}
        {!g.daily && m.state === 'ready' && <span className="px-2 font-semibold text-machine">{t.brainReady}</span>}
        {m.state === 'failed' && (
          <span className="px-2 text-warn" title={m.message}>
            {t.brainFailed}
          </span>
        )}
        <button className="shrink-0 px-2 py-2 text-mute hover:text-text" onClick={quit}>
          {t.quit}
        </button>
      </div>
    </header>
  );
}

/** 답변 단계: 캡차 타일 판. 답을 낸 참가자의 타일은 줄어들고 체크가 붙는다. */
function Roster({ app, t }: { app: AppState; t: Strings }) {
  const g = app.game!;
  return (
    <div className="mt-2 grid grid-cols-3 gap-x-1 gap-y-2">
      {alive(g).map((p) => {
        const done = !p.isHuman && app.aiDone.includes(p.id);
        return (
          <div key={p.id} className={`min-w-0 ${done ? 'tile-picked' : ''}`}>
            <div className="relative bg-page">
              <Face id={p.id} className="tile-face max-h-[17dvh] w-full" />
              {done && <CheckBadge className="pop" />}
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-x-2 px-1 pt-1 text-sm">
              <span className="font-semibold">{p.name}</span>
              <span className={done ? 'text-task' : 'text-mute'}>{p.isHuman ? t.you : done ? t.answered : <Dots />}</span>
            </div>
            {p.trait && <div className="px-1 text-xs leading-snug text-mute">{t.traits[p.trait]}</div>}
          </div>
        );
      })}
    </div>
  );
}

function InputBox({
  app,
  t,
  deadline,
  total,
  title,
  placeholder,
  send,
  onSubmit,
  allowEmpty,
  alarm,
  blocked,
  onSkip,
  mission,
}: {
  app: AppState;
  t: Strings;
  deadline: number;
  total: number;
  title?: string;
  placeholder: string;
  send: string;
  onSubmit: () => void;
  allowEmpty?: boolean;
  /** 내가 몰린 상황이라 제목을 붉게 흔든다 */
  alarm?: boolean;
  /** 글을 써도 아직 보낼 수 없음(고발 상대를 안 고름) */
  blocked?: boolean;
  onSkip?: () => void;
  /** 비밀 미션과 달성 여부를 보여준다 */
  mission?: boolean;
}) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, []);
  const left = Math.max(0, deadline - now);
  const frac = left / (total * 1000);
  const canSend = !blocked && (allowEmpty || !!app.draft.trim());
  const order = mission ? app.game!.missions[app.game!.rounds.length] : null;
  const met = !!order && missionMet(app.game!, app.draft);
  const live = useMemo(() => (app.draft.trim() ? analyze(app.draft, app.lang) : null), [app.draft, app.lang]);
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => ref.current?.focus(), []);

  return (
    <div className="sticky bottom-0 -mx-4 border-t border-line bg-sheet px-4 pb-4 sm:mx-0 sm:border-x">
      <div className="-mx-4 h-1.5 bg-page">
        <div className="h-full" style={{ width: `${frac * 100}%`, background: frac < 0.3 ? 'var(--color-human)' : 'var(--color-task)' }} />
      </div>
      {title && (
        <div className="mt-3 flex items-start justify-between gap-3">
          <div className={`text-lg font-semibold leading-snug ${alarm ? 'shake text-human' : ''}`}>{title}</div>
          {onSkip && (
            <button onClick={onSkip} className="-my-1 shrink-0 py-1.5 text-sm text-task underline underline-offset-4 hover:text-task-deep">
              {t.skip}
            </button>
          )}
        </div>
      )}
      {order && (
        <div className="mt-3 flex items-start gap-2.5 leading-snug">
          <span className={`grid size-5 shrink-0 place-items-center rounded-box border-2 ${met ? 'border-machine bg-machine text-white' : 'border-mute'}`}>
            {met && <Check className="pop size-4" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="text-mute">{t.mission}</span> <span className="font-semibold">{order.text[app.lang]}</span>
          </span>
          <span className={`shrink-0 font-semibold tabular-nums ${met ? 'text-machine' : 'text-mute'}`}>{t.points(order.points)}</span>
        </div>
      )}
      <div className="mb-1.5 mt-3 flex items-baseline gap-2 tabular-nums">
        <span className="text-sm font-semibold">{t.humanMeter}</span>
        <span className="font-bold" style={{ color: live ? meterColor(live.score) : 'var(--color-mute)' }}>
          {live ? `${live.score}%` : '0%'}
        </span>
        <span className={`ml-auto text-sm ${frac < 0.3 ? 'font-semibold text-human' : 'text-mute'}`}>
          {Math.ceil(left / 1000)}
          {t.seconds}
        </span>
      </div>
      <MeterBar score={live?.score ?? 0} height={10} zones />
      <div className="mt-1.5 min-h-5">{live ? <SignalChips h={live} t={t} /> : <span className="text-[13px] text-mute">{t.meterIdle}</span>}</div>
      <div className="mt-2 flex gap-2">
        <textarea
          ref={ref}
          rows={2}
          maxLength={160}
          value={app.draft}
          placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            // 한글 조합 중 Enter는 무시한다(Safari는 keyCode 229로만 알려준다).
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229) {
              e.preventDefault();
              if (canSend) onSubmit();
            }
          }}
          aria-label={placeholder}
          className="min-w-0 flex-1 resize-none rounded-box border border-mute bg-sheet px-3 py-2.5 placeholder:text-mute focus:border-task focus:outline-2 focus:outline-offset-0 focus:outline-task"
        />
        <button
          onClick={onSubmit}
          disabled={!canSend}
          className="rounded-box bg-task px-6 font-semibold text-white hover:bg-task-deep disabled:bg-line disabled:text-mute"
        >
          {send}
        </button>
      </div>
    </div>
  );
}

function Answers({ app, t, choice, onChoose }: { app: AppState; t: Strings; choice: PlayerId | null; onChoose: (id: PlayerId) => void }) {
  const g = app.game!;
  const phase = app.phase!;
  const shown = phase.kind === 'revealing' ? phase.shown : app.answers.length;
  const choosing = phase.kind === 'voting' || phase.kind === 'accuse';
  // 고발은 한 줄씩 공개되므로, 지금까지 보여준 고발만 센다.
  const accShown = phase.kind === 'accusing' ? phase.shown : app.accusations.length;
  const list = phase.kind === 'accusing' ? app.accusations.slice(0, accShown) : app.finalAccusations;
  const accusedCount = (id: PlayerId) => list.filter((a) => a.target === id).length;
  const follow = useFollow(phase.kind === 'revealing' ? shown : 0);

  return (
    <div ref={follow} className="mt-2 divide-y divide-line [&>*]:scroll-mb-32">
      {app.answers.slice(0, shown).map((a) => (
        <AnswerCard
          key={a.playerId}
          a={a}
          g={g}
          t={t}
          accused={phase.kind === 'revealing' ? 0 : accusedCount(a.playerId)}
          onChoose={choosing && a.playerId !== g.humanId ? () => onChoose(a.playerId) : undefined}
          picked={(choosing ? choice : app.myVote) === a.playerId}
        />
      ))}
    </div>
  );
}

function AnswerCard(p: { a: Answer; g: GameT; t: Strings; accused: number; onChoose?: () => void; picked: boolean }) {
  const { a, g, t } = p;
  const player = g.players[a.playerId];
  const mine = player.isHuman;
  const body = (
    <>
      <span className="relative block size-14 shrink-0 self-start bg-page sm:size-16">
        <Face id={player.id} className="tile-face" />
        {p.picked ? <CheckBadge className="pop -translate-1.5" /> : p.onChoose && <span className="absolute left-0 top-0 size-6 -translate-1.5 rounded-full border-2 border-mute bg-sheet" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className="font-bold">{player.name}</span>
          {mine && <span className="text-sm text-mute">{t.you}</span>}
          {player.trait && <span className="hidden text-sm text-mute sm:inline">{t.traits[player.trait]}</span>}
          {p.accused > 0 && <span className="pop text-sm font-semibold text-human">{t.accusedBy(p.accused)}</span>}
          <span className="ml-auto font-bold tabular-nums" style={{ color: meterColor(a.humanness.score) }}>
            {a.humanness.score}%
          </span>
        </span>
        <span className={`mt-0.5 block leading-relaxed ${a.text ? '' : 'text-mute'}`}>{a.text || t.timeUp}</span>
        <span className="mt-2 block">
          <MeterBar score={a.humanness.score} height={4} />
        </span>
      </span>
    </>
  );
  const cls = `rise flex w-full gap-3 px-2 py-3 text-left ${mine ? 'bg-[#eaf0ff]' : ''}`;
  if (p.onChoose)
    return (
      <button onClick={p.onChoose} aria-pressed={p.picked} className={`${cls} hover:bg-page/50 ${p.picked ? 'tile-picked' : ''}`}>
        {body}
      </button>
    );
  return <div className={`${cls} ${p.picked ? 'tile-picked' : ''}`}>{body}</div>;
}

/** 새로 공개된 항목이 화면 밖이면 그쪽으로 부드럽게 스크롤한다. */
function useFollow(count: number) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const last = ref.current?.lastElementChild;
    if (count > 0 && last) last.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
  }, [count]);
  return ref;
}

function Accusations({ app, t }: { app: AppState; t: Strings }) {
  const g = app.game!;
  const phase = app.phase!;
  const shown = phase.kind === 'accusing' ? phase.shown : app.accusations.length;
  // 새 발언이 나올 때마다 따라 내려간다. 답변을 고르는 단계에서는 화면을 건드리지 않는다.
  const step = 'shown' in phase ? phase.shown + 1 : 1;
  const steps = ['accusing', 'swaying', 'aiDefense', 'aiReconsidering', 'defense', 'reconsidering'];
  const follow = useFollow(phase.kind === 'accusing' ? shown : steps.indexOf(phase.kind) > 0 ? steps.indexOf(phase.kind) * 100 + step : 0);
  const judging = phase.kind === 'accusing' ? phase.judging : undefined;
  if (!shown && judging === undefined) return null;
  return (
    <section className="mt-6">
      <h3 className="mb-2 font-semibold">{t.analysis}</h3>
      <div ref={follow} className="space-y-2 [&>*]:scroll-mb-32">
        {app.accusations.slice(0, shown).map((a) => (
          <Remark key={a.accuser} g={g} t={t} who={a.accuser} target={a.target} line={a.line} byLlm={a.byLlm} />
        ))}
        {app.myAccusation && (
          <div className="space-y-2">
            <Remark g={g} t={t} who={g.humanId} target={app.myAccusation.target} line={app.myAccusation.line} strong />
            <Reconsider
              g={g}
              t={t}
              title={t.swayed}
              changed={app.swayed.slice(0, phase.kind === 'swaying' ? phase.shown : undefined)}
              pending={phase.kind === 'swaying'}
            />
          </div>
        )}
        {app.aiDefense && <Remark g={g} t={t} who={app.aiDefense.speaker} note={t.defendsSelf} line={app.aiDefense.line} byLlm={app.aiDefense.byLlm} strong />}
        {app.aiDefense && <AiReconsider app={app} t={t} />}
        {phase.kind === 'aiDefense' && phase.line === null && <Pending g={g} who={phase.speaker} text={t.aiDefenseWriting} />}
        {app.defense !== null && <Defense app={app} t={t} />}
        {judging !== undefined && <Pending g={g} who={judging} text={t.judging} />}
      </div>
    </section>
  );
}

/** 참가자의 발언 한 줄. 누구를 지목했는지는 상대 얼굴과 이름으로 보여준다. */
function Remark(p: { g: GameT; t: Strings; who: PlayerId; target?: PlayerId; note?: string; line: string; byLlm?: boolean; strong?: boolean }) {
  const { g, t } = p;
  return (
    <div className={`rise flex gap-3 rounded-box border bg-sheet p-3 ${p.strong ? 'border-task' : 'border-line'}`}>
      <Avatar p={g.players[p.who]} size={34} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 text-sm">
          <span className="font-bold">{g.players[p.who].name}</span>
          {p.note && <span className="font-semibold text-task">{p.note}</span>}
          {p.target !== undefined && (
            <span className={`flex items-center gap-1.5 font-semibold ${p.target === g.humanId ? 'text-human' : 'text-mute'}`}>
              <svg viewBox="0 0 16 10" className="w-4" fill="none" stroke="currentColor" strokeWidth="2" role="img" aria-label={t.accuses}>
                <path d="M0 5h14M10 1l4 4-4 4" />
              </svg>
              <Avatar p={g.players[p.target]} size={18} />
              {g.players[p.target].name}
            </span>
          )}
          {p.byLlm && <span className="ml-auto text-xs text-mute">{t.llmBadge}</span>}
        </div>
        <p className="mt-0.5 leading-relaxed">{p.line}</p>
      </div>
    </div>
  );
}

function Pending({ g, who, text }: { g: GameT; who: PlayerId; text: string }) {
  return (
    <div className="flex items-center gap-2.5 px-3 py-2 text-sm text-mute">
      <Avatar p={g.players[who]} size={22} />
      <span>
        {g.players[who].name} {text} <Dots />
      </span>
    </div>
  );
}

/** 변론을 듣고 지목을 바꾼 AI들. AI 변론과 사람 변론이 같은 목록을 쓴다. */
function Reconsider({ g, t, title = t.reconsider, changed, pending }: { g: GameT; t: Strings; title?: string; changed: Accusation[]; pending: boolean }) {
  return (
    <>
      <h3 className="pt-3 font-semibold">{title}</h3>
      {changed.map((a) => (
        <Remark key={a.accuser} g={g} t={t} who={a.accuser} target={a.target} line={a.line} />
      ))}
      {pending && (
        <div className="px-3 py-2 text-sm text-mute">
          {t.thinking} <Dots />
        </div>
      )}
      {!pending && changed.length === 0 && <div className="text-sm text-mute">{t.noChange}</div>}
    </>
  );
}

function AiReconsider({ app, t }: { app: AppState; t: Strings }) {
  const phase = app.phase!;
  const pending = phase.kind === 'aiDefense' || phase.kind === 'aiReconsidering';
  const shown = phase.kind === 'aiReconsidering' ? phase.shown : app.aiReactions.length;
  return (
    <div className="space-y-2">
      <Reconsider g={app.game!} t={t} changed={app.aiReactions.slice(0, shown)} pending={pending} />
    </div>
  );
}

function Defense({ app, t }: { app: AppState; t: Strings }) {
  const g = app.game!;
  const phase = app.phase!;
  const pending = phase.kind === 'reconsidering';
  const shown = pending ? phase.shown : app.reactions.length;
  return (
    <div className="space-y-2 pt-3">
      <Remark g={g} t={t} who={g.humanId} note={t.myDefense} line={app.defense || '…'} strong />
      <Reconsider g={g} t={t} changed={app.reactions.slice(0, shown)} pending={pending} />
    </div>
  );
}

function RoundResult({ app, t }: { app: AppState; t: Strings }) {
  const g = app.game!;
  const round = g.rounds[g.rounds.length - 1];
  const out = g.players[round.eliminated];
  const caught = out.isHuman;
  const quote = useMemo(() => {
    const pool = caught ? CAUGHT[g.lang] : FAREWELL[g.lang];
    return pool[(round.eliminated + g.rounds.length) % pool.length];
  }, [caught, g.lang, round.eliminated, g.rounds.length]);
  const final = outcome(g) !== 'playing';
  const earned = missionPoints(g, g.rounds.length - 1);

  return (
    <div className="fixed inset-0 z-20 grid place-items-center overflow-y-auto bg-text/60 p-4" role="dialog" aria-modal="true">
      <div className={`widget rise w-full max-w-md p-2 ${caught ? 'shake' : ''}`}>
        <div className={`flex items-center gap-4 p-4 text-white ${caught ? 'bg-human' : 'bg-task'}`}>
          <span className="block size-20 shrink-0">
            <Face id={out.id} blink={caught} />
          </span>
          <div className="min-w-0">
            {caught ? (
              <>
                <div>{out.name}</div>
                <div className="text-3xl font-bold leading-tight">{t.humanDetected}</div>
              </>
            ) : (
              <>
                <div className="text-3xl font-bold leading-tight">{out.name}</div>
                <div>{t.wasAi}</div>
              </>
            )}
          </div>
        </div>
        <div className="px-3 pb-2 pt-4">
          <p className="leading-relaxed">“{quote}”</p>
          <p className="mt-3 flex items-baseline justify-between gap-3 border-t border-line pt-3">
            <span>
              <span className="text-mute">{t.mission}</span> {g.missions[g.rounds.length - 1].text[app.lang]}
            </span>
            <span className={`shrink-0 font-semibold ${earned ? 'text-machine' : 'text-mute'}`}>{earned ? `+${t.points(earned)}` : t.missionFailed}</span>
          </p>
          <div className="mt-3 space-y-2 border-t border-line pt-4">
            {round.tally.map((x) => (
              <div key={x.target} className="flex items-center gap-2.5 text-sm">
                <Avatar p={g.players[x.target]} size={24} />
                <span className="w-18 font-semibold">{g.players[x.target].name}</span>
                <span className="flex gap-1">
                  {Array.from({ length: x.count }, (_, i) => (
                    <span key={i} className={`pop size-3.5 ${x.target === out.id ? 'bg-human' : 'bg-mute'}`} style={{ animationDelay: `${i * 90}ms` }} />
                  ))}
                </span>
                <span className="ml-auto tabular-nums text-mute">
                  {x.count} {t.votes}
                </span>
              </div>
            ))}
          </div>
          <button autoFocus onClick={continueGame} className="mt-5 w-full rounded-box bg-task py-3 text-lg font-semibold text-white hover:bg-task-deep">
            {final ? t.seeResult : t.next}
          </button>
        </div>
      </div>
    </div>
  );
}
