import { useEffect, useMemo, useRef, useState } from 'react';
import { alive, ANSWER_SECONDS, DEFENSE_SECONDS, currentQuestion, outcome, ROUNDS, type Answer, type Game as GameT, type PlayerId } from '../game/engine';
import { analyze } from '../game/humanness';
import { CAUGHT, FAREWELL } from '../game/lines';
import { STRINGS, type Strings } from '../i18n';
import { canUseLlm, continueGame, enableLlm, quit, setDraft, submitAnswer, submitDefense, useApp, vote, type AppState } from '../session';
import { Avatar, Dots, MeterBar, SignalChips, meterColor } from './common';
import { Over } from './Over';

export function Game() {
  const app = useApp();
  const t = STRINGS[app.lang];
  const g = app.game!;
  const phase = app.phase!;
  if (phase.kind === 'over') return <Over app={app} />;

  // 결과 단계에서는 이미 이번 라운드가 기록돼 있으므로 질문은 마지막 라운드 것을 쓴다.
  const roundIdx = phase.kind === 'result' ? g.rounds.length - 1 : g.rounds.length;
  const question = phase.kind === 'result' ? g.rounds[roundIdx].question : currentQuestion(g);

  return (
    <div className="bg-grid min-h-dvh">
      <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-4">
        <Header app={app} t={t} round={roundIdx} />

        <section key={question.id} className="rise mt-4 rounded-2xl border border-line bg-panel p-5">
          <div className="font-mono text-xs text-mute">
            Q{roundIdx + 1} · {t.round} {roundIdx + 1} {t.of} {ROUNDS}
          </div>
          <h2 className="mt-2 text-2xl font-bold leading-snug sm:text-3xl">{question.text[app.lang]}</h2>
          {roundIdx > 0 && phase.kind === 'answering' && <p className="mt-3 font-mono text-xs text-warn">⚠ {t.learning}</p>}
        </section>

        <div className={`flex-1 py-4 ${phase.kind === 'voting' ? 'pb-28' : ''}`}>
          {phase.kind === 'answering' ? <Roster app={app} t={t} /> : <Answers app={app} t={t} />}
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
            onSubmit={submitAnswer}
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
          />
        )}
        {phase.kind === 'revealing' && phase.shown === 0 && (
          <div className="sticky bottom-0 py-4 text-center font-mono text-sm text-mute">
            {t.waitingOthers} <Dots />
          </div>
        )}
        {phase.kind === 'voting' && (
          <div className="sticky bottom-0 border-t border-line bg-ink/90 py-4 text-center backdrop-blur">
            <div className="font-semibold">{t.votePrompt}</div>
            <div className="text-sm text-mute">{t.voteHint}</div>
          </div>
        )}
      </div>
      {phase.kind === 'result' && <RoundResult app={app} t={t} />}
    </div>
  );
}

function Header({ app, t, round }: { app: AppState; t: Strings; round: number }) {
  const g = app.game!;
  const me = g.players[g.humanId];
  const m = app.model;
  return (
    <header className="sticky top-0 z-10 -mx-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line bg-ink/85 px-4 py-3 backdrop-blur">
      <div className="flex items-center gap-2.5">
        <Avatar p={me} size={30} />
        <div className="leading-tight">
          <div className="text-xs text-mute">{t.youAre}</div>
          <div className="font-mono font-bold">{me.name}</div>
        </div>
      </div>
      <div className="hidden items-center gap-1.5 sm:flex">
        {Array.from({ length: ROUNDS }, (_, i) => (
          <span key={i} className={`h-1.5 w-6 rounded-full ${i < round ? 'bg-machine' : i === round ? 'bg-white' : 'bg-line'}`} />
        ))}
      </div>
      <div className="flex items-center gap-3 font-mono text-xs">
        {m.state === 'off' && canUseLlm() && (
          <button className="rounded-md border border-line px-2 py-1 text-mute hover:border-machine hover:text-machine" onClick={enableLlm}>
            {t.brainOffer}
          </button>
        )}
        {m.state === 'loading' && <span className="text-mute">{t.brainLoading(Math.round(m.progress * 100))}</span>}
        {m.state === 'ready' && <span className="text-machine">● {t.brainReady}</span>}
        {m.state === 'failed' && (
          <span className="text-warn" title={m.message}>
            {t.brainFailed}
          </span>
        )}
        <button className="text-mute hover:text-white" onClick={quit}>
          {t.quit}
        </button>
      </div>
    </header>
  );
}

/** 답변 단계: 누가 아직 입력 중인지 보여준다. */
function Roster({ app, t }: { app: AppState; t: Strings }) {
  const g = app.game!;
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {alive(g).map((p) => {
        const done = p.isHuman ? false : app.aiDone.includes(p.id);
        return (
          <div key={p.id} className="flex items-center gap-2.5 rounded-xl border border-line bg-panel/70 px-3 py-2.5">
            <Avatar p={p} size={28} />
            <div className="min-w-0 leading-tight">
              <div className="font-mono text-sm font-semibold">
                {p.name}
                {p.isHuman && <span className="ml-1 text-mute">({t.you})</span>}
              </div>
              <div className={`text-xs ${done ? 'text-machine' : 'text-mute'}`}>
                {p.isHuman ? '…' : done ? `✓ ${t.answered}` : <Dots />}
              </div>
            </div>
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
}) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, []);
  const left = Math.max(0, deadline - now);
  const frac = left / (total * 1000);
  const canSend = allowEmpty || !!app.draft.trim();
  const live = useMemo(() => (app.draft.trim() ? analyze(app.draft, app.lang) : null), [app.draft, app.lang]);
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => ref.current?.focus(), []);

  return (
    <div className="sticky bottom-0 -mx-4 border-t border-line bg-ink/90 px-4 pb-4 pt-3 backdrop-blur">
      {title && <div className="shake mb-2 font-semibold text-human">⚖ {title}</div>}
      <div className="mb-2 h-1 overflow-hidden rounded-full bg-line">
        <div className="h-full" style={{ width: `${frac * 100}%`, background: frac < 0.3 ? 'var(--color-human)' : 'var(--color-mute)' }} />
      </div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="font-mono text-xs text-mute">{t.humanMeter}</span>
        <span className="font-mono text-sm font-bold tabular-nums" style={{ color: live ? meterColor(live.score) : undefined }}>
          {live ? `${live.score}%` : '--'}
        </span>
      </div>
      <MeterBar score={live?.score ?? 0} />
      <div className="mt-2 min-h-6">{live ? <SignalChips h={live} t={t} /> : <span className="text-xs text-mute">{t.meterIdle}</span>}</div>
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
          className="flex-1 resize-none rounded-xl border border-line bg-panel px-4 py-3 outline-none transition focus:border-machine/60"
        />
        <button
          onClick={onSubmit}
          disabled={!canSend}
          className="rounded-xl bg-machine px-5 font-bold text-ink transition hover:brightness-110 disabled:opacity-30"
        >
          {send}
        </button>
      </div>
      <div className="mt-1 text-right font-mono text-xs tabular-nums text-mute">{(left / 1000).toFixed(1)}{t.seconds}</div>
    </div>
  );
}

function Answers({ app, t }: { app: AppState; t: Strings }) {
  const g = app.game!;
  const phase = app.phase!;
  const shown = phase.kind === 'revealing' ? phase.shown : app.answers.length;
  const voting = phase.kind === 'voting';
  // 고발은 한 줄씩 공개되므로, 지금까지 보여준 고발만 센다.
  const accShown = phase.kind === 'accusing' ? phase.shown : app.accusations.length;
  const list = voting || phase.kind === 'result' ? app.finalAccusations : app.accusations.slice(0, accShown);
  const accusedCount = (id: PlayerId) => list.filter((a) => a.target === id).length;
  const follow = useFollow(phase.kind === 'revealing' ? shown : 0);

  return (
    <div ref={follow} className="space-y-2 [&>*]:scroll-mb-32">
      {app.answers.slice(0, shown).map((a) => (
        <AnswerCard
          key={a.playerId}
          a={a}
          g={g}
          t={t}
          accused={phase.kind === 'revealing' ? 0 : accusedCount(a.playerId)}
          onVote={voting && a.playerId !== g.humanId ? () => vote(a.playerId) : undefined}
          myVote={app.myVote === a.playerId}
        />
      ))}
    </div>
  );
}

function AnswerCard(p: { a: Answer; g: GameT; t: Strings; accused: number; onVote?: () => void; myVote: boolean }) {
  const { a, g, t } = p;
  const player = g.players[a.playerId];
  const mine = player.isHuman;
  const body = (
    <>
      <div className="flex items-center gap-2.5">
        <Avatar p={player} size={30} />
        <div className="flex-1 leading-tight">
          <span className="font-mono text-sm font-bold">{player.name}</span>
          {mine && <span className="ml-1 text-xs text-mute">({t.you})</span>}
        </div>
        {p.accused > 0 && (
          <span className="pop rounded-md bg-human/15 px-2 py-0.5 font-mono text-xs font-bold text-human">
            ⚠ {p.accused}
          </span>
        )}
        <span className="font-mono text-sm font-bold tabular-nums" style={{ color: meterColor(a.humanness.score) }}>
          {a.humanness.score}%
        </span>
      </div>
      <p className={`mt-2 leading-relaxed ${a.text ? '' : 'italic text-mute'}`}>{a.text || `(${t.timeUp})`}</p>
      {p.onVote && <div className="mt-2 font-mono text-xs text-human">→ {t.voteThis}</div>}
      <div className="mt-2.5">
        <MeterBar score={a.humanness.score} height={4} />
      </div>
    </>
  );
  const cls = `rise block w-full rounded-xl border p-4 text-left transition ${
    mine ? 'border-machine/30 bg-machine/[0.04]' : 'border-line bg-panel'
  }`;
  if (p.onVote)
    return (
      <button onClick={p.onVote} className={`${cls} cursor-pointer hover:border-human hover:bg-human/5`}>
        {body}
      </button>
    );
  return <div className={`${cls} ${p.myVote ? 'border-human' : ''}`}>{body}</div>;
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
  const follow = useFollow(phase.kind === 'accusing' ? shown : 0);
  const judging = phase.kind === 'accusing' ? phase.judging : undefined;
  if (!shown && judging === undefined) return null;
  return (
    <section className="mt-6">
      <h3 className="mb-2 font-mono text-xs tracking-widest text-mute">// {t.analysis.toUpperCase()}</h3>
      <div ref={follow} className="space-y-2 [&>*]:scroll-mb-32">
        {app.accusations.slice(0, shown).map((a) => (
          <div key={a.accuser} className="rise flex gap-2.5 rounded-xl border border-line bg-panel/70 p-3">
            <Avatar p={g.players[a.accuser]} size={26} />
            <div className="min-w-0 text-sm leading-relaxed">
              <span className="font-mono font-bold">{g.players[a.accuser].name}</span>
              <span className="mx-1.5 font-mono text-human">→ {g.players[a.target].name}</span>
              <span className="text-[#c8ccd8]">{a.line}</span>
              {a.byLlm && (
                <span className="ml-1.5 rounded border border-machine/40 px-1 align-middle font-mono text-[10px] text-machine">{t.llmBadge}</span>
              )}
            </div>
          </div>
        ))}
        {app.aiDefense && <AiDefense app={app} t={t} />}
        {app.aiDefense && <AiReconsider app={app} t={t} />}
        {phase.kind === 'aiDefense' && phase.line === null && (
          <div className="flex items-center gap-2.5 px-3 py-2 font-mono text-xs text-mute">
            <Avatar p={g.players[phase.speaker]} size={20} />
            {g.players[phase.speaker].name} {t.aiDefenseWriting} <Dots />
          </div>
        )}
        {app.defense !== null && <Defense app={app} t={t} />}
        {judging !== undefined && (
          <div className="flex items-center gap-2.5 px-3 py-2 font-mono text-xs text-mute">
            <Avatar p={g.players[judging]} size={20} />
            {g.players[judging].name} {t.judging} <Dots />
          </div>
        )}
      </div>
    </section>
  );
}

/** 고발당한 AI의 변론. 사람 변론 카드보다 먼저, 고발 아래에 보인다. */
function AiDefense({ app, t }: { app: AppState; t: Strings }) {
  const g = app.game!;
  const d = app.aiDefense!;
  const p = g.players[d.speaker];
  return (
    <div className="rise flex gap-2.5 rounded-xl border border-machine/40 bg-machine/[0.04] p-3">
      <Avatar p={p} size={26} />
      <div className="min-w-0 text-sm leading-relaxed">
        <div className="font-mono text-xs text-machine">
          ⚖ {t.aiDefenseTitle(p.name)}
          {d.byLlm && (
            <span className="ml-1.5 rounded border border-machine/40 px-1 align-middle font-mono text-[10px] text-machine">{t.llmBadge}</span>
          )}
        </div>
        <span className="text-[#c8ccd8]">{d.line}</span>
      </div>
    </div>
  );
}

/** AI 변론을 듣고 고발을 바꾼 AI들. 사람 재심 목록과 같은 모양이고, 생각 중이면 표시한다. */
function AiReconsider({ app, t }: { app: AppState; t: Strings }) {
  const g = app.game!;
  const phase = app.phase!;
  const pending = phase.kind === 'aiDefense' || phase.kind === 'aiReconsidering';
  const shown = phase.kind === 'aiReconsidering' ? phase.shown : app.aiReactions.length;
  return (
    <div className="rise space-y-2 pt-3">
      <h3 className="font-mono text-xs tracking-widest text-mute">// {t.reconsider.toUpperCase()}</h3>
      {app.aiReactions.slice(0, shown).map((a) => (
        <div key={`a${a.accuser}`} className="rise flex gap-2.5 rounded-xl border border-warn/40 bg-panel/70 p-3">
          <Avatar p={g.players[a.accuser]} size={26} />
          <div className="min-w-0 text-sm leading-relaxed">
            <span className="font-mono font-bold">{g.players[a.accuser].name}</span>
            <span className={`mx-1.5 font-mono ${a.target === g.humanId ? 'text-human' : 'text-machine'}`}>→ {g.players[a.target].name}</span>
            <span className="text-[#c8ccd8]">{a.line}</span>
          </div>
        </div>
      ))}
      {pending && (
        <div className="px-3 py-2 font-mono text-xs text-mute">
          {t.thinking} <Dots />
        </div>
      )}
      {!pending && app.aiReactions.length === 0 && <div className="px-3 py-2 font-mono text-xs text-mute">{t.noChange}</div>}
    </div>
  );
}

function Defense({ app, t }: { app: AppState; t: Strings }) {
  const g = app.game!;
  const phase = app.phase!;
  const shown = phase.kind === 'reconsidering' ? phase.shown : app.reactions.length;
  const done = phase.kind !== 'reconsidering';
  return (
    <div className="rise space-y-2 pt-3">
      <div className="flex gap-2.5 rounded-xl border border-human/50 bg-human/10 p-3">
        <Avatar p={g.players[g.humanId]} size={26} />
        <div className="min-w-0 text-sm leading-relaxed">
          <span className="font-mono font-bold">{g.players[g.humanId].name}</span>
          <span className="mx-1.5 font-mono text-human">⚖ {t.myDefense}</span>
          <span>{app.defense || '…'}</span>
        </div>
      </div>
      <h3 className="pt-2 font-mono text-xs tracking-widest text-mute">// {t.reconsider.toUpperCase()}</h3>
      {app.reactions.slice(0, shown).map((a) => (
        <div key={`r${a.accuser}`} className="rise flex gap-2.5 rounded-xl border border-warn/40 bg-panel/70 p-3">
          <Avatar p={g.players[a.accuser]} size={26} />
          <div className="min-w-0 text-sm leading-relaxed">
            <span className="font-mono font-bold">{g.players[a.accuser].name}</span>
            <span className={`mx-1.5 font-mono ${a.target === g.humanId ? 'text-human' : 'text-machine'}`}>→ {g.players[a.target].name}</span>
            <span className="text-[#c8ccd8]">{a.line}</span>
          </div>
        </div>
      ))}
      {!done && shown < app.reactions.length + 1 && (
        <div className="px-3 py-2 font-mono text-xs text-mute">
          {t.thinking} <Dots />
        </div>
      )}
      {done && app.reactions.length === 0 && <div className="px-3 py-2 font-mono text-xs text-mute">{t.noChange}</div>}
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

  return (
    <div className="fixed inset-0 z-20 grid place-items-center bg-ink/80 p-4 backdrop-blur-sm">
      <div className={`rise w-full max-w-md rounded-2xl border bg-panel p-6 ${caught ? 'shake border-human/60' : 'border-line'}`}>
        <div className="space-y-1.5">
          {round.tally.map((x) => (
            <div key={x.target} className="flex items-center gap-2 font-mono text-sm">
              <Avatar p={g.players[x.target]} size={20} />
              <span className="w-20 font-bold">{g.players[x.target].name}</span>
              <span className="flex gap-1">
                {Array.from({ length: x.count }, (_, i) => (
                  <span key={i} className="pop size-2.5 rounded-sm bg-human" style={{ animationDelay: `${i * 90}ms` }} />
                ))}
              </span>
              <span className="text-mute">
                {x.count} {t.votes}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-6 text-center">
          <div className="mx-auto w-fit">
            <Avatar p={out} size={56} />
          </div>
          {caught ? (
            <div className="glitch mt-3 font-mono text-3xl font-black tracking-wider text-human">{t.humanDetected}</div>
          ) : (
            <div className="mt-3 text-xl font-bold">
              <span className="font-mono">{out.name}</span> <span className="text-machine">{t.wasAi}</span>
            </div>
          )}
          <p className="mt-2 text-sm italic text-mute">“{quote}”</p>
        </div>

        <button
          autoFocus
          onClick={continueGame}
          className={`mt-6 w-full rounded-xl py-3 font-bold transition hover:brightness-110 ${caught ? 'bg-human text-white' : 'bg-machine text-ink'}`}
        >
          {final ? '→' : t.next}
        </button>
      </div>
    </div>
  );
}
