import { WebWorkerMLCEngineHandler } from '@mlc-ai/web-llm';

// 모델 추론은 전부 이 워커에서 돈다. 메인 스레드(UI)는 토큰 생성 중에도 멈추지 않는다.
const handler = new WebWorkerMLCEngineHandler();
self.onmessage = (msg: MessageEvent) => handler.onmessage(msg);
