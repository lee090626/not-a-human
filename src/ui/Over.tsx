import { useEffect, useMemo, useState } from 'react';
import { dailyNumber, loadDaily, today, untilTomorrow } from '../daily';
import { missionPoints, outcome, summarize } from '../game/engine';
import { STRINGS, type Strings } from '../i18n';
import { quit, startGame, type AppState } from '../session';
import { Face, MeterBar, SignalChips, meterColor } from './common';
import { renderShareCard } from './shareCard';

const pageUrl = () => location.href.split(/[?#]/)[0];

export function Over({ app }: { app: AppState }) {
  const t = STRINGS[app.lang];
  const g = app.game!;
  const won = outcome(g) === 'survived';
  const s = useMemo(() => summarize(g), [g]);
  const daily = g.daily ? dailyNumber(g.daily) : null;
  const streak = (g.daily && loadDaily(g.daily)?.streak) || 1;
  const [card, setCard] = useState<{ blob: Blob; url: string } | null>(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    let revoke = '';
    renderShareCard(t, s, won, pageUrl(), g.humanId, daily)
      .then((blob) => {
        revoke = URL.createObjectURL(blob);
        setCard({ blob, url: revoke });
      })
      .catch((err) => console.warn('공유 카드를 그리지 못했습니다', err));
    return () => {
      if (revoke) URL.revokeObjectURL(revoke);
    };
  }, [t, s, won, g.humanId, daily]);

  const url = pageUrl();
  // 단톡방에 붙여넣기 좋은 짧은 문구. 버틴 라운드는 초록, 들킨 라운드는 빨강.
  const squares = [0, 1, 2].map((i) => (i < s.roundsSurvived ? '🟩' : i === s.roundsSurvived ? '🟥' : '⬜')).join('');
  const dailyText = `${t.checkbox} #${daily}\n${squares} ${t.points(s.score)}${streak > 1 ? `, ${t.streak(streak)}` : ''}`;

  const notify = () => {
    setToast(t.copied);
    setTimeout(() => setToast(''), 2500);
  };

  const copyDaily = async () => {
    try {
      await navigator.clipboard.writeText(`${dailyText}\n${url}`);
      notify();
    } catch (err) {
      console.warn('클립보드에 복사하지 못했습니다', err);
    }
  };

  const share = async () => {
    const text = daily ? dailyText : t.shareText(s.roundsSurvived, s.avgHumanness, won);
    const file = card && new File([card.blob], 'not-a-human.png', { type: 'image/png' });
    try {
      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text, url });
        return;
      }
      if (navigator.share) {
        await navigator.share({ text, url });
        return;
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
    }
    try {
      await navigator.clipboard?.writeText(`${text}${daily ? '\n' : ' '}${url}`);
    } catch {
      // 클립보드가 막혀도 이미지 저장은 계속한다.
    }
    if (card) {
      const a = document.createElement('a');
      a.href = card.url;
      a.download = 'not-a-human.png';
      a.click();
    }
    notify();
  };

  const mine = g.rounds.map((r, i) => ({ q: r.question, mission: g.missions[i], earned: missionPoints(g, i), a: r.answers.find((x) => x.playerId === g.humanId)! })).filter((x) => x.a);

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:py-10">
      <div className="widget rise p-2">
        <div className={`px-5 pb-5 pt-4 text-white ${won ? 'bg-task' : 'bg-human'}`}>
          <h1 className="text-[2.1rem] font-bold leading-tight tracking-tight sm:text-5xl">{won ? t.survivedTitle : t.caughtTitle}</h1>
          <p className="mt-2 text-lg leading-snug">{won ? t.survivedBody : t.caughtBody}</p>
        </div>
        <div className="mt-2 grid grid-cols-6 gap-1">
          {g.players.map((p) => (
            <div key={p.id} className="min-w-0 text-center">
              <Face id={p.id} blink={p.isHuman} />
              <div className={`mt-1 pb-0.5 text-[11px] leading-tight sm:text-sm ${p.isHuman ? 'bg-human text-white' : ''}`}>
                <div className="font-semibold">{p.name}</div>
                <div>{p.isHuman ? t.human : 'AI'}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="px-3 pb-3 pt-5">
          <p className="text-2xl font-bold">{t.rank(s.avgHumanness)}</p>
          <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-3">
            <Stat label={daily ? t.daily(daily) : t.score} value={t.points(s.score)} />
            <Stat label={t.avgHuman} value={`${s.avgHumanness}%`} color={meterColor(s.avgHumanness)} />
            <Stat label={t.roundsSurvived} value={`${s.roundsSurvived}/3`} />
          </dl>
          <div className="mt-5 flex gap-2">
            <button onClick={startGame} className="flex-1 rounded-box bg-task py-3.5 text-lg font-semibold text-white hover:bg-task-deep">
              {g.daily ? t.playNormal : t.playAgain}
            </button>
            <button onClick={share} className="flex-1 rounded-box border border-task py-3.5 text-lg font-semibold text-task hover:bg-task/5">
              {t.share}
            </button>
          </div>
          {daily && (
            <div className="mt-2 border border-line px-4 py-3">
              <div className="flex items-center justify-between gap-4">
                <p className="select-text whitespace-pre-line leading-relaxed">{dailyText}</p>
                <button onClick={copyDaily} className="shrink-0 rounded-box px-3 py-2 font-semibold text-task hover:bg-task/5">
                  {t.copyText}
                </button>
              </div>
              <NextDaily t={t} date={g.daily!} streak={streak} />
            </div>
          )}
          <div role="status" className="text-center text-sm text-machine">
            {toast && <div className="pt-3">{toast}</div>}
          </div>
        </div>
      </div>

      <section className="mt-8 divide-y divide-line border-y border-line">
        {mine.map(({ q, a, mission, earned }) => (
          <div key={q.id} className="py-4">
            <div className="text-sm text-mute">{q.text[app.lang]}</div>
            <div className="mt-1 flex items-baseline justify-between gap-4">
              <p className={`text-lg leading-relaxed ${a.text ? '' : 'text-mute'}`}>{a.text || t.timeUp}</p>
              <span className="shrink-0 text-lg font-bold tabular-nums" style={{ color: meterColor(a.humanness.score) }}>
                {a.humanness.score}%
              </span>
            </div>
            <div className="my-2 bg-sheet">
              <MeterBar score={a.humanness.score} height={4} />
            </div>
            <SignalChips h={a.humanness} t={t} />
            <div className="mt-2 flex items-baseline justify-between gap-4 text-sm">
              <span>
                <span className="text-mute">{t.mission}</span> {mission.text[app.lang]}
              </span>
              <span className={`shrink-0 font-semibold ${earned ? 'text-machine' : 'text-mute'}`}>{earned ? `+${t.points(earned)}` : t.missionFailed}</span>
            </div>
          </div>
        ))}
      </section>

      {card && <img src={card.url} alt={t.share} className="mt-8 w-full border border-line" />}

      <button onClick={quit} className="mx-auto mt-6 block px-4 py-2 text-mute hover:text-text">
        {t.quit}
      </button>
    </div>
  );
}

/** 다음 문제까지 남은 시간. 자정을 넘겨 이미 새 문제가 나왔으면 보여주지 않는다. */
function NextDaily({ t, date, streak }: { t: Strings; date: string; streak: number }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  if (today(now) !== date) return null;
  return (
    <p className="mt-2 border-t border-line pt-2 text-sm tabular-nums text-mute">
      {t.dailyNext(untilTomorrow(now))}
      <span className="block">{t.streakTomorrow(streak + 1)}</span>
    </p>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div>
      <dt className="text-sm text-mute">{label}</dt>
      <dd className="text-3xl font-bold tabular-nums" style={{ color }}>
        {value}
      </dd>
    </div>
  );
}
