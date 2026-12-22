import { useState } from 'react';
import { STRINGS } from '../i18n';
import { canUseLlm, enableLlm, setLang, startGame, useApp } from '../session';
import { Check, Face } from './common';

export function Landing() {
  const app = useApp();
  const t = STRINGS[app.lang];
  const gpu = canUseLlm();
  const [checked, setChecked] = useState(false);
  const [real, setReal] = useState(false);
  // 여섯 중 하나만 눈을 깜빡인다.
  const [human] = useState(() => Math.floor(Math.random() * 6));
  const [lead, order] = t.heroTitle.split('\n');

  const enter = () => {
    if (checked) return;
    setChecked(true);
    if (real && gpu) enableLlm();
    setTimeout(startGame, 650);
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-4 py-4 sm:px-6 sm:py-6">
      <nav className="flex items-center justify-between text-sm">
        <span className="font-semibold">{t.tagline}</span>
        <div className="flex">
          {(['en', 'ko'] as const).map((l) => (
            <button
              key={l}
              onClick={() => setLang(l)}
              aria-pressed={app.lang === l}
              className={`px-2.5 py-2 ${app.lang === l ? 'font-semibold underline decoration-2 underline-offset-4' : 'text-mute hover:text-text'}`}
            >
              {l === 'en' ? 'English' : '한국어'}
            </button>
          ))}
        </div>
      </nav>

      <main className="grid flex-1 content-center items-center gap-10 py-5 lg:grid-cols-[27rem_1fr] lg:gap-16">
        {/* 거꾸로 된 캡차: 체크하면 입장 */}
        <div className="widget mx-auto w-full max-w-[27rem] p-2">
          <h1 className="bg-task px-5 pb-5 pt-4 text-white">
            <span className="block text-lg">{lead}</span>
            <span className="mt-0.5 block text-[2.1rem] font-bold leading-tight tracking-tight sm:text-[2.5rem]">{order}</span>
          </h1>
          <div className="mt-2 grid grid-cols-3 gap-1">
            {Array.from({ length: 6 }, (_, i) => (
              <Face key={i} id={i} blink={i === human} />
            ))}
          </div>
          <button onClick={enter} className="group mt-2 flex w-full items-center gap-4 border border-line bg-[#f7f9fc] px-4 py-4 text-left hover:border-task">
            <span
              className={`grid size-9 shrink-0 place-items-center rounded-box border-2 ${
                checked ? 'border-machine bg-machine text-white' : 'border-mute bg-sheet group-hover:border-task'
              }`}
            >
              {checked && <Check className="pop size-7" />}
            </span>
            <span>
              <span className="block text-xl font-semibold leading-snug">{t.checkbox}</span>
              <span className="block text-sm text-mute">{t.checkboxHint}</span>
            </span>
          </button>
        </div>

        <div className="mx-auto w-full max-w-[27rem] lg:mx-0 lg:max-w-lg">
          <p className="text-lg leading-relaxed">{t.heroBody}</p>

          <dl className="mt-7 space-y-4">
            {[
              [t.how1t, t.how1],
              [t.how2t, t.how2],
              [t.how3t, t.how3],
            ].map(([title, body]) => (
              <div key={title}>
                <dt className="font-semibold">{title}</dt>
                <dd className="mt-0.5 leading-relaxed text-mute">{body}</dd>
              </div>
            ))}
          </dl>

          <label className={`mt-7 flex items-start gap-3 border-t border-line pt-5 ${gpu ? 'cursor-pointer' : ''}`}>
            <input
              type="checkbox"
              className="mt-1 size-4.5 shrink-0 accent-task"
              disabled={!gpu}
              checked={real && gpu}
              onChange={(e) => setReal(e.target.checked)}
            />
            <span>
              <span className="font-semibold">{t.realAi}</span>
              <span className="mt-0.5 block text-sm leading-relaxed text-mute">{gpu ? t.realAiDesc : t.realAiNoGpu}</span>
            </span>
          </label>
        </div>
      </main>

      <footer className="text-sm text-mute lg:text-center">{t.privacy}</footer>
    </div>
  );
}
