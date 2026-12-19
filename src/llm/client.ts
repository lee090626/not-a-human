import type { InitProgressReport, WebWorkerMLCEngine } from '@mlc-ai/web-llm';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ChatParams {
  maxTokens: number;
  temperature: number;
  onToken?: (partial: string) => void;
  signal?: AbortSignal;
  /** 이 시간 안에 끝나지 않으면 중단하고 실패로 처리한다(기본 15초). */
  timeoutMs?: number;
}

/** LLM 호출 추상화. 실제로는 WebLLM, 테스트에서는 가짜 구현을 넣는다. */
export interface LlmClient {
  chat(messages: ChatMessage[], p: ChatParams): Promise<string>;
}

export function hasWebGPU(): boolean {
  return typeof navigator !== 'undefined' && 'gpu' in navigator;
}

/** Qwen3의 <think> 블록 등 발언에 섞이면 안 되는 부분을 지운다. */
export function stripThinking(text: string): string {
  return text.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').trim();
}

export class WebLlmClient implements LlmClient {
  /** 엔진은 한 번에 요청 하나만 처리한다. 호출을 줄 세운다. */
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private engine: WebWorkerMLCEngine) {}

  chat(messages: ChatMessage[], p: ChatParams): Promise<string> {
    const signal = AbortSignal.any([AbortSignal.timeout(p.timeoutMs ?? 15_000), ...(p.signal ? [p.signal] : [])]);
    let onAbort = () => {};
    const aborted = new Promise<never>((_, reject) => {
      onAbort = () => {
        this.engine.interruptGenerate();
        reject(signal.reason);
      };
    });
    aborted.catch(() => {}); // 정상 종료 뒤에는 아무도 기다리지 않으므로 처리되지 않은 거부로 남기지 않는다
    signal.addEventListener('abort', onAbort, { once: true });
    const run = () => (signal.aborted ? Promise.reject(signal.reason) : this.run(messages, { ...p, signal }));
    // 생성이 멈춰서 끝나지 않더라도, 시간 초과나 취소 시점에 바로 실패시키고 다음 요청으로 넘어간다.
    const next = Promise.race([this.queue.then(run, run), aborted]).finally(() => signal.removeEventListener('abort', onAbort));
    this.queue = next.catch(() => {});
    return next;
  }

  private async run(messages: ChatMessage[], p: ChatParams): Promise<string> {
    p.signal?.throwIfAborted();
    const stream = await this.engine.chat.completions.create({
      messages,
      stream: true,
      max_tokens: p.maxTokens,
      temperature: p.temperature,
      extra_body: { enable_thinking: false },
    });
    let text = '';
    for await (const chunk of stream) {
      if (p.signal?.aborted) {
        this.engine.interruptGenerate();
        throw p.signal.reason;
      }
      text += chunk.choices[0]?.delta?.content ?? '';
      p.onToken?.(stripThinking(text));
    }
    return stripThinking(text);
  }
}

export async function loadWebLlm(modelId: string, onProgress: (r: InitProgressReport) => void): Promise<LlmClient> {
  const { CreateWebWorkerMLCEngine } = await import('@mlc-ai/web-llm');
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  const engine = await CreateWebWorkerMLCEngine(worker, modelId, { initProgressCallback: onProgress });
  return new WebLlmClient(engine);
}
