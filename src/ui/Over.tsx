import { useEffect, useMemo, useState } from 'react';
import { outcome, summarize } from '../game/engine';
import { STRINGS } from '../i18n';
import { quit, startGame, type AppState } from '../session';
import { Avatar, MeterBar, SignalChips, meterColor } from './common';
import { renderShareCard } from './shareCard';

const pageUrl = () => location.href.split(/[?#]/)[0];

export function Over({ app }: { app: AppState }) {
  const t = STRINGS[app.lang];
  const g = app.game!;
  const won = outcome(g) === 'survived';
  const s = useMemo(() => summarize(g), [g]);
  const [card, setCard] = useState<{ blob: Blob; url: string } | null>(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    let revoke = '';
    renderShareCard(t, s, won, pageUrl())
      .then((blob) => {
        revoke = URL.createObjectURL(blob);
        setCard({ blob, url: revoke });
      })
      .catch((err) => console.warn('공유 카드를 그리지 못했습니다', err));
    return () => {
      if (revoke) URL.revokeObjectURL(revoke);
    };
  }, [t, s, won]);

  const share = async () => {
    const text = t.shareText(s.roundsSurvived, s.avgHumanness, won);
    const url = pageUrl();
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
      await navigator.clipboard?.writeText(`${text} ${url}`);
    } catch {
      // 클립보드가 막혀도 이미지 저장은 계속한다.
    }
    if (card) {
      const a = document.createElement('a');
      a.href = card.url;
      a.download = 'not-a-human.png';
      a.click();
    }
    setToast(t.copied);
    setTimeout(() => setToast(''), 2500);
  };

  const mine = g.rounds.map((r) => ({ q: r.question, a: r.answers.find((x) => x.playerId === g.humanId)! })).filter((x) => x.a);

  return (
    <div className="bg-grid min-h-dvh">
      <div className="mx-auto max-w-2xl px-4 py-10">
        <div className="rise text-center">
          <div className={`font-mono text-sm ${won ? 'text-machine' : 'text-human'}`}>{won ? '☑' : '☒'} {t.checkbox}</div>
          <h1 className={`mt-3 text-4xl font-black sm:text-5xl ${won ? '' : 'glitch text-human'}`}>{won ? t.survivedTitle : t.caughtTitle}</h1>
          <p className="mt-3 text-mute">{won ? t.survivedBody : t.caughtBody}</p>
          <p className="mt-4 inline-block rounded-full border border-line px-4 py-1.5 font-mono text-sm">{t.rank(s.avgHumanness)}</p>
        </div>

        <div className="rise mt-8 grid grid-cols-2 gap-3" style={{ animationDelay: '120ms' }}>
          <Stat label={t.roundsSurvived} value={`${s.roundsSurvived}/3`} />
          <Stat label={t.avgHuman} value={`${s.avgHumanness}%`} color={meterColor(s.avgHumanness)} />
        </div>

        {card && (
          <img
            src={card.url}
            alt=""
            className="rise mt-6 w-full rounded-xl border border-line"
            style={{ animationDelay: '200ms' }}
          />
        )}

        <div className="rise mt-6 flex flex-col gap-2 sm:flex-row" style={{ animationDelay: '260ms' }}>
          <button onClick={share} className="flex-1 rounded-xl bg-machine py-4 text-lg font-bold text-ink transition hover:brightness-110">
            {t.share}
          </button>
          <button onClick={startGame} className="flex-1 rounded-xl border border-line py-4 text-lg font-bold transition hover:border-white">
            {t.playAgain}
          </button>
        </div>
        {toast && <div className="mt-3 text-center text-sm text-machine">{toast}</div>}

        <section className="mt-10 space-y-3">
          {mine.map(({ q, a }, i) => (
            <div key={q.id} className="rounded-xl border border-line bg-panel p-4">
              <div className="font-mono text-xs text-mute">
                Q{i + 1} · {q.text[app.lang]}
              </div>
              <div className="mt-2 flex items-start justify-between gap-3">
                <p className={a.text ? '' : 'italic text-mute'}>{a.text || `(${t.timeUp})`}</p>
                <span className="font-mono font-bold" style={{ color: meterColor(a.humanness.score) }}>
                  {a.humanness.score}%
                </span>
              </div>
              <div className="mt-2">
                <MeterBar score={a.humanness.score} height={4} />
              </div>
              <div className="mt-2">
                <SignalChips h={a.humanness} t={t} />
              </div>
            </div>
          ))}
        </section>

        <div className="mt-8 flex flex-wrap justify-center gap-2">
          {g.players.map((p) => (
            <div key={p.id} className="flex items-center gap-1.5 rounded-lg border border-line px-2 py-1 font-mono text-xs">
              <Avatar p={p} size={18} />
              {p.name}
              <span className={p.isHuman ? 'text-human' : 'text-machine'}>{p.isHuman ? 'HUMAN' : 'AI'}</span>
            </div>
          ))}
        </div>

        <button onClick={quit} className="mx-auto mt-8 block text-sm text-mute hover:text-white">
          ← {t.quit}
        </button>
      </div>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="rounded-xl border border-line bg-panel p-4 text-center">
      <div className="text-xs text-mute">{label}</div>
      <div className="mt-1 font-mono text-3xl font-black" style={{ color }}>
        {value}
      </div>
    </div>
  );
}
