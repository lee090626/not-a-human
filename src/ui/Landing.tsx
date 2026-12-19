import { useState } from 'react';
import { STRINGS } from '../i18n';
import { canUseLlm, enableLlm, setLang, startGame, useApp } from '../session';

export function Landing() {
  const app = useApp();
  const t = STRINGS[app.lang];
  const gpu = canUseLlm();
  const [checked, setChecked] = useState(false);
  const [real, setReal] = useState(false);

  const enter = () => {
    if (checked) return;
    setChecked(true);
    if (real && gpu) enableLlm();
    setTimeout(startGame, 650);
  };

  return (
    <div className="bg-grid min-h-dvh">
      <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-5 py-6">
        <nav className="flex items-center justify-between font-mono text-xs text-mute">
          <span className="tracking-[0.25em]">NOT_A_HUMAN.exe</span>
          <div className="flex gap-1 rounded-lg border border-line p-0.5">
            {(['en', 'ko'] as const).map((l) => (
              <button
                key={l}
                onClick={() => setLang(l)}
                className={`rounded-md px-2 py-1 ${app.lang === l ? 'bg-line text-white' : 'hover:text-white'}`}
              >
                {l === 'en' ? 'EN' : '한국어'}
              </button>
            ))}
          </div>
        </nav>

        <main className="flex flex-1 flex-col justify-center gap-10 py-10">
          <header className="rise">
            <p className="font-mono text-sm text-machine">{t.tagline}</p>
            <h1 className="mt-3 whitespace-pre-line text-4xl font-black leading-[1.1] tracking-tight sm:text-6xl">{t.heroTitle}</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-mute">{t.heroBody}</p>
          </header>

          {/* 거꾸로 된 캡차: 체크하면 입장 */}
          <div className="rise" style={{ animationDelay: '120ms' }}>
            <button
              onClick={enter}
              className="group flex w-full max-w-sm items-center gap-4 rounded-xl border border-line bg-panel px-5 py-5 text-left shadow-[0_0_0_1px_rgba(0,0,0,.4),0_20px_60px_-20px_rgba(108,245,176,.25)] transition hover:border-machine/50"
            >
              <span
                className={`grid size-8 shrink-0 place-items-center rounded-md border-2 transition ${
                  checked ? 'border-machine bg-machine/10' : 'border-mute/60 group-hover:border-machine'
                }`}
              >
                {checked && (
                  <svg viewBox="0 0 24 24" className="pop size-6 text-machine" fill="none" stroke="currentColor" strokeWidth="3">
                    <path d="M5 12.5l4.5 4.5L19 7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </span>
              <span className="flex-1">
                <span className="block text-lg font-semibold">{t.checkbox}</span>
                <span className="block text-sm text-mute">{t.checkboxHint}</span>
              </span>
              <span className="font-mono text-[10px] leading-tight text-mute/70">
                reverse
                <br />
                CAPTCHA
              </span>
            </button>

            <label className={`mt-4 flex max-w-sm items-start gap-3 text-sm ${gpu ? 'cursor-pointer' : 'opacity-60'}`}>
              <input
                type="checkbox"
                className="mt-0.5 size-4 accent-[#6cf5b0]"
                disabled={!gpu}
                checked={real && gpu}
                onChange={(e) => setReal(e.target.checked)}
              />
              <span>
                <span className="font-semibold">{t.realAi}</span>
                <span className="block text-mute">{gpu ? t.realAiDesc : t.realAiNoGpu}</span>
              </span>
            </label>
          </div>

          <section className="rise grid gap-3 sm:grid-cols-3" style={{ animationDelay: '240ms' }}>
            {[
              [t.how1t, t.how1],
              [t.how2t, t.how2],
              [t.how3t, t.how3],
            ].map(([title, body], i) => (
              <div key={i} className="rounded-xl border border-line bg-panel/60 p-4">
                <div className="font-mono text-xs text-machine">0{i + 1}</div>
                <div className="mt-1 font-semibold">{title}</div>
                <div className="mt-1 text-sm leading-relaxed text-mute">{body}</div>
              </div>
            ))}
          </section>
        </main>

        <footer className="text-center text-xs text-mute">{t.privacy}</footer>
      </div>
    </div>
  );
}
