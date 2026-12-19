import type { WebWorkerMLCEngine } from '@mlc-ai/web-llm';
import { describe, expect, it, vi } from 'vitest';
import { WebLlmClient } from './client';

/** 첫 요청은 영원히 멈추고, 그다음 요청은 정상 응답하는 가짜 엔진 */
function stallingEngine() {
  let calls = 0;
  const interruptGenerate = vi.fn();
  const engine = {
    interruptGenerate,
    chat: {
      completions: {
        create: async () => {
          calls++;
          if (calls === 1) return { [Symbol.asyncIterator]: () => ({ next: () => new Promise(() => {}) }) };
          return (async function* () {
            yield { choices: [{ delta: { content: 'Acknowledged.' } }] };
          })();
        },
      },
    },
  };
  return { engine: engine as unknown as WebWorkerMLCEngine, interruptGenerate };
}

describe('WebLlmClient', () => {
  it('멈춘 생성은 시간 초과로 실패하고, 다음 요청은 막히지 않는다', async () => {
    vi.useFakeTimers();
    const { engine, interruptGenerate } = stallingEngine();
    const client = new WebLlmClient(engine);
    const first = client.chat([], { maxTokens: 5, temperature: 0, timeoutMs: 1000 });
    const second = client.chat([], { maxTokens: 5, temperature: 0, timeoutMs: 5000 });
    const firstResult = first.catch((e) => e);
    await vi.advanceTimersByTimeAsync(1100);
    expect(await firstResult).toBeInstanceOf(Error);
    expect(interruptGenerate).toHaveBeenCalled();
    expect(await second).toBe('Acknowledged.');
    vi.useRealTimers();
  });

  it('취소 신호가 오면 바로 실패한다', async () => {
    const { engine } = stallingEngine();
    const ctrl = new AbortController();
    const p = new WebLlmClient(engine).chat([], { maxTokens: 5, temperature: 0, signal: ctrl.signal });
    ctrl.abort();
    await expect(p).rejects.toBeDefined();
  });
});
