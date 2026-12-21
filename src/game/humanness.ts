import type { Lang } from '../i18n';

/**
 * "인간력" 분류기. 답변 하나가 얼마나 사람이 쓴 것 같은지 1~99로 매긴다.
 * 문체 특징(stylometry) 몇 개에 가중치를 곱해 더하는 선형 모델이다.
 * 브라우저에서 키 입력마다 즉시 돌고, 점수마다 이유가 붙어서 설명 가능하다.
 */

export type Signal =
  | 'emoji'
  | 'laugh'
  | 'slang'
  | 'casual'
  | 'formal'
  | 'lowercase'
  | 'noPunct'
  | 'short'
  | 'anecdote'
  | 'elongation'
  | 'aiSpeak'
  | 'slow'
  | 'fast';

export interface Hit {
  signal: Signal;
  weight: number;
  /** 걸린 실제 문자열(있으면). 고발 대사에 인용한다. */
  match?: string;
}

export interface Humanness {
  score: number;
  hits: Hit[];
}

const BASE = 30;

const RX = {
  emoji: /\p{Extended_Pictographic}/u,
  laugh: { en: /\b(lol+|lmao+|haha[ha]*|hehe+|rofl|xd)\b/i, ko: /(ㅋ{2,}|ㅎ{2,}|ㅠ+|ㅜ+|lol)/i },
  slang: {
    en: /\b(idk|tbh|omg|gonna|wanna|gotta|kinda|bruh|nah|yeah|yep|yup|dunno|ngl|fr|btw|ugh|meh|dude|bro)\b/i,
    ko: /(ㄹㅇ|존나|졸라|개(?=[가-힣]{1,3}(다|음|함|임|네))|헐|ㅇㅇ|ㄴㄴ|ㅇㅋ|진짜|완전|대박|레전드|아니 |근데|걍|그냥|뭐지|에휴|아 )/,
  },
  anecdote: {
    en: /\b(my (mom|dad|mother|father|sister|brother|friend|gf|bf|girlfriend|boyfriend|wife|husband|boss|cat|dog|ex|roommate)|yesterday|last night|this morning i|i ate|i went|i had)\b/i,
    ko: /(엄마|아빠|어제|친구|여친|남친|동생|언니|오빠|누나|형이|형아|강아지|고양이|회사|학교|알바|편의점|자취)/,
  },
  aiSpeak: {
    en: /\b(as an ai|language model|data|algorithm|optimal|processing|processed|certainly|great question|tokens?|gpus?|servers?|nominal|executing|execution|parameters?|weights|training|operational|system|i do not|i cannot|i am not able)\b/gi,
    ko: /(AI|인공지능|언어 ?모델|데이터|알고리즘|학습|처리|최적|시스템|토큰|GPU|서버|가동|실행|파라미터|가중치|해당 없음)/g,
  },
  koFormal: /(습니다|입니다|니다|세요|어요|아요|에요|예요|해요|죠|요)[.!?…\s]*$/,
  koFormalAny: /(습니다|입니다|니다|세요|어요|아요|에요|예요|해요|요)[.!?\s]/,
  enContraction: /\b(dont|cant|wont|im|ive|didnt|isnt|doesnt|thats|whats|youre|theyre)\b/i,
  enLowerI: /(^|\s)i(\s|$|')/,
  elongation: /(.)\1{3,}|[!?]{2,}|~|\.{3,}|…/,
  finalPunct: /[.!?。…)"'’”]\s*$/,
} as const;

/** 사람이 한 글자 치는 데 드는 넉넉한 시간(모바일 한글 기준). */
export const TYPING_MS = 350;

export function analyze(text: string, lang: Lang, ms?: number): Humanness {
  const t = text.trim();
  const hits: Hit[] = [];
  const add = (signal: Signal, weight: number, match?: string) => hits.push({ signal, weight, match });
  const found = (rx: RegExp) => t.match(rx)?.[0];

  if (!t) return { score: 99, hits: [{ signal: 'short', weight: 69 }] };

  const emoji = found(RX.emoji);
  if (emoji) add('emoji', 28, emoji);
  const laugh = found(RX.laugh[lang]) ?? (lang === 'ko' ? found(RX.laugh.en) : undefined);
  if (laugh) add('laugh', 26, laugh);
  const slang = found(RX.slang[lang]);
  if (slang) add('slang', 18, slang.trim());
  const story = found(RX.anecdote[lang]);
  if (story) add('anecdote', 12, story);

  if (lang === 'ko') {
    const sentences = t.split(/(?<=[.!?…])\s+/).filter(Boolean);
    const formal = sentences.filter((s) => RX.koFormal.test(s) || RX.koFormalAny.test(s + ' ')).length;
    if (formal === 0 && /[가-힣]/.test(t)) add('casual', 14);
    else if (formal === sentences.length) add('formal', -8);
  } else {
    const contraction = found(RX.enContraction);
    if (contraction) add('casual', 10, contraction);
    else if (RX.enLowerI.test(t)) add('casual', 10, 'i');
    if (/^[a-z]/.test(t)) add('lowercase', 8);
  }

  const elong = found(RX.elongation);
  if (elong && !laugh) add('elongation', 8, elong);
  if (!RX.finalPunct.test(t) && !emoji) add('noPunct', 8);
  if ([...t].length < 10) add('short', 14);

  const ai = t.match(RX.aiSpeak[lang]);
  if (ai) add('aiSpeak', -Math.min(30, ai.length * 12), ai[0]);

  if (ms !== undefined) {
    // 타자 치는 시간은 봐준다: 글자당 TYPING_MS를 빼고 남은 '머뭇거린 시간'만 본다.
    // 그래야 길고 공들인 답을 쓰는 사람이 시간 때문에 손해 보지 않는다.
    const hesitation = ms - [...t].length * TYPING_MS;
    const s = (ms / 1000).toFixed(1);
    if (hesitation > 20_000) add('slow', 18, s);
    else if (hesitation > 12_000) add('slow', 10, s);
    else if (ms < 6_000) add('fast', -6, s);
  }

  const raw = BASE + hits.reduce((sum, h) => sum + h.weight, 0);
  return { score: Math.max(1, Math.min(99, Math.round(raw))), hits };
}

/** 가장 사람 같아 보이게 만든 신호(양수 중 최대). 고발 대사의 근거로 쓴다. */
export function strongestTell(h: Humanness): Hit | null {
  const pos = h.hits.filter((x) => x.weight > 0).sort((a, b) => b.weight - a.weight);
  return pos[0] ?? null;
}
