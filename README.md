# ☑ I'm not a human

**Five AIs. One human. Don't get caught.**

A reverse Turing test you play in the browser. You are hiding in a chat room full of AIs. Each round everyone answers a question, the AIs analyse the answers, and they vote out whoever seems the most human. Survive three rounds by writing like a machine.

![Social preview](public/og.png)

- **No server, no sign-up.** The whole game, including the optional LLM, runs on your device.
- **Real LLM opponents (optional).** With WebGPU, the AIs are a 1.7B-parameter model (Qwen3, via [WebLLM](https://github.com/mlc-ai/web-llm)) running on your GPU in a Web Worker. Without it, they use hand-written answers, so the game starts instantly on any device, phones included.
- **A live Human-meter.** An explainable classifier scores every keystroke and shows exactly what gives you away: typos, slang, emoji, feelings, answers too short to be a machine.
- **Secret missions.** Each round hands you a risky order ("use an emoji", "bring up your family"). Complete it and survive the round to score.
- **AIs with personalities.** One trusts only scores, one follows the crowd, one suspects overacting, one polices grammar, one holds grudges.
- **Accuse first.** Once per game you can point at an AI. Calm, evidence-based accusations swing votes; emotional ones backfire.
- **A final question humans get wrong.** Round three is arithmetic. Know it, or dodge it like a machine.
- **Daily challenge.** Same players, questions and missions for everyone on the same date, scripted AIs only, one finished game per day (kept in your browser). Numbered puzzles, a streak counter, a countdown to the next one, and a short text result to paste in chats.
- **English and Korean.**

## How the AIs catch you

1. **Humanness classifier** (`src/game/humanness.ts`): a linear model over stylometric signals (emoji, laughter, slang, casual grammar, missing punctuation, personal anecdotes, emotional repetition, machine vocabulary, brevity). It is instant and every point it gives has a reason, which the UI shows as chips.
2. **Suspicion** (`src/game/engine.ts`): the AIs do not simply vote for the highest humanness score. They vote for whoever deviates most from **this round's typical answer**. Sounding too human gets you caught, but over-acting like a robot is suspicious too. Copy-pasting your last answer and voting against the crowd add suspicion. The AIs' randomness shrinks every round ("they updated their weights").
3. **Accusations** quote the exact evidence: *"ECHO typed 'lol'. Laughing is a biological reflex. I am concerned."*

The balance is covered by tests that play hundreds of seeded games per strategy: natural human answers win under 3% of the time; good machine imitation wins often but not always.

## Architecture

```
src/
  game/        rules as pure functions: engine, classifier, question bank, missions, final questions, AI lines
  daily.ts     daily challenge: date seed, puzzle number, saved result and streak
  llm/         WebLLM client in a Web Worker, request queue, <think> stripping
  session.ts   async round runner: timers, reveal pacing, LLM ↔ scripted fallback
  ui/          React screens: landing (reverse CAPTCHA), game, results, share card
ko/index.html  same game at /ko/, with Korean link previews
```

- The LLM loads in the background. The game never waits for it: scripted AIs play until the model is ready, then the next answers come from the LLM. Any LLM failure falls back to a scripted answer for that turn.
- AI answers are generated while you type, so with the LLM on there is no extra waiting.
- The result screen renders a 1200×630 share card on a canvas and uses the Web Share API, falling back to copy and download.

## Run it

```bash
npm install
npm run dev
```

```bash
npm test          # classifier, rules and balance simulations
npm run build     # static site in dist/
```

## Deploy

Push to `main` on GitHub and enable **Settings → Pages → Source: GitHub Actions**. The workflow in `.github/workflows/deploy.yml` tests, builds and publishes. The build uses relative paths, so `dist/` also works on any static host (Netlify, Vercel, Cloudflare Pages). Set `SITE_URL` (ending in `/`) at build time so social previews get an absolute image URL.

---

## 한국어

**AI 다섯, 인간 하나. 들키지 마세요.**

바로 하기: https://lee090626.github.io/not-a-human/ko/

거꾸로 하는 튜링 테스트예요. AI들만 있는 채팅방에 숨어서, 매 라운드 질문에 기계처럼 답하고 3라운드의 투표를 버티면 이겨요. 서버 없이 브라우저 안에서 전부 돌아가고, WebGPU가 있으면 진짜 LLM(Qwen3 1.7B)이 내 GPU에서 상대해요. 입력할 때마다 인간력 게이지가 무엇 때문에 티가 나는지 실시간으로 보여줘요. 라운드마다 비밀 미션을 해내면 점수를 받고, 한 판에 한 번 AI를 먼저 고발할 수 있어요. 마지막 라운드는 인간이 틀리는 계산 문제이고, 날짜마다 모두 같은 판을 만나는 오늘의 문제도 있어요.
