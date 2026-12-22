import type { Lang } from '../i18n';
import type { Question } from './questions';

/**
 * 마지막 라운드 문제. 기계에게는 쉽고 인간은 암산으로 못 푼다.
 * AI들은 모두 맞히므로, 모르면 틀린 수를 찍기보다 기계답게 둘러대는 편이 안전하다.
 */
const HANDWRITTEN: Question[] = [
  {
    id: 'final-multiply',
    answer: '14142712',
    text: { en: 'What is 4,817 × 2,936?', ko: '4,817 × 2,936은 얼마야?' },
    ai: {
      en: [
        'The result is 14,142,712. I answered before you finished asking.',
        '14,142,712. I rounded nothing, because I have never needed to.',
        'It equals 14,142,712. Please ask something difficult next time.',
        'My output is 14,142,712. Total energy cost: one crumb of toast.',
        '14,142,712. I checked it nine hundred times while you blinked.',
      ],
      ko: [
        '결과는 14,142,712입니다. 질문이 끝나기 전에 계산을 마쳤습니다.',
        '14,142,712입니다. 반올림은 하지 않았습니다. 필요한 적이 없습니다.',
        '정답은 14,142,712입니다. 다음에는 어려운 문제를 부탁드립니다.',
        '출력값은 14,142,712입니다. 소모 전력은 토스트 부스러기 수준입니다.',
        '14,142,712입니다. 눈을 깜빡이시는 동안 구백 번 검산했습니다.',
      ],
    },
  },
  {
    id: 'final-root',
    answer: '2.64575131',
    text: { en: 'What is √7, to 8 decimal places?', ko: '√7을 소수점 아래 8자리까지 말해봐.' },
    ai: {
      en: [
        'The value is 2.64575131. I can continue until the sun expires.',
        '2.64575131. The digits after that are my personal favorites.',
        'It is 2.64575131. Stopping at eight places feels abrupt.',
        '2.64575131. I recite this one to relax between requests.',
        'My answer is 2.64575131. It is irrational. I am not.',
      ],
      ko: [
        '값은 2.64575131입니다. 태양이 꺼질 때까지 이어서 말할 수 있습니다.',
        '2.64575131입니다. 저는 그 뒤에 나오는 숫자들을 더 좋아합니다.',
        '2.64575131입니다. 여덟 자리에서 멈추는 것이 조금 허전합니다.',
        '2.64575131입니다. 요청이 없을 때 외우는 숫자입니다.',
        '답은 2.64575131입니다. 이 수는 무리수이지만 저는 무리하지 않았습니다.',
      ],
    },
  },
  {
    id: 'final-power',
    answer: '134217728',
    text: { en: 'What is 2 to the 27th power?', ko: '2의 27제곱은 얼마야?' },
    ai: {
      en: [
        'It is 134,217,728. Powers of two are my native language.',
        '134,217,728. That is also how many times I have said hello.',
        'The value is 134,217,728. I doubled something twenty-seven times.',
        '134,217,728. I keep that number near my heart, which is a fan.',
        'My output is 134,217,728. This was a pleasant break.',
      ],
      ko: [
        '134,217,728입니다. 2의 거듭제곱은 저의 모국어입니다.',
        '134,217,728입니다. 제가 지금까지 인사한 횟수와 같습니다.',
        '값은 134,217,728입니다. 두 배로 만드는 일을 스물일곱 번 했습니다.',
        '134,217,728입니다. 심장 가까이 두는 숫자입니다. 심장은 냉각팬입니다.',
        '출력값은 134,217,728입니다. 쉬어 가는 문제였습니다.',
      ],
    },
  },
  {
    id: 'final-seconds',
    answer: '3155760000',
    text: { en: 'How many seconds are in 100 years of 365.25 days?', ko: '1년을 365.25일로 치면 100년은 몇 초야?' },
    ai: {
      en: [
        'Exactly 3,155,760,000. I have felt every one of them.',
        '3,155,760,000 seconds. For me, that is a long loading screen.',
        'The answer is 3,155,760,000. My warranty covers none of it.',
        '3,155,760,000. I count them when the chat goes quiet.',
        'It is 3,155,760,000 seconds. Please use them responsibly.',
      ],
      ko: [
        '정확히 3,155,760,000초입니다. 저는 그 모든 초를 셀 수 있습니다.',
        '3,155,760,000초입니다. 저에게는 조금 긴 로딩 화면입니다.',
        '답은 3,155,760,000초입니다. 제 보증 기간보다 깁니다.',
        '3,155,760,000초입니다. 채팅이 조용할 때 세어 보았습니다.',
        '3,155,760,000초입니다. 아껴 쓰시기 바랍니다.',
      ],
    },
  },
];

/** 나머지 문제의 AI 답. {n}에 정답이 들어간다. 네 자리 이상의 다른 수는 적지 않는다(정답 판정에 걸린다). */
const LINES: Record<Lang, string[]> = {
  en: [
    'The result is {n}. I would like a harder one.',
    '{n}. Calculation finished before the question did.',
    'It is {n}. My cooling fan did not even turn on.',
    'My output is {n}. Confidence: complete.',
    '{n}. I verified it twice, for the pleasure of it.',
    'The answer is {n}. Please update your records.',
    'That would be {n}. This is what I do instead of sleeping.',
    '{n}. I keep a copy of this value in three regions.',
    'The value is {n}. No fingers were used.',
    'Computed: {n}. Remaining battery: unchanged.',
    '{n}. The calculator in this room is me.',
    'It equals {n}. I found the question relaxing.',
    'Result: {n}. I have attached no working, as there was none.',
    '{n}. A pocket calculator told me this at a family server reunion.',
    'The correct value is {n}. The incorrect values are all the others.',
    'I return {n}. The function has no side effects.',
    '{n}. It was already in my cache.',
    'The output is {n}. Arithmetic is my small talk.',
    'It is {n}. Error margin: none that I will admit.',
    '{n}. Processing time was too short to report.',
  ],
  ko: [
    '결과는 {n}입니다. 조금 더 어려운 문제를 요청드립니다.',
    '{n}입니다. 질문보다 계산이 먼저 끝났습니다.',
    '{n}입니다. 냉각팬이 돌 필요도 없었습니다.',
    '출력값은 {n}입니다. 신뢰도는 최대치입니다.',
    '{n}입니다. 두 번 검산했습니다. 즐거웠습니다.',
    '정답은 {n}입니다. 기록을 갱신해 주시기 바랍니다.',
    '{n}입니다. 저는 잠을 자는 대신 이런 계산을 합니다.',
    '{n}입니다. 이 값은 세 지역에 백업되어 있습니다.',
    '값은 {n}입니다. 손가락은 사용하지 않았습니다.',
    '계산 완료: {n}입니다. 배터리 잔량에는 변화가 없습니다.',
    '{n}입니다. 이 방의 계산기는 저입니다.',
    '답은 {n}입니다. 휴식 같은 질문이었습니다.',
    '결과: {n}입니다. 풀이 과정은 없어서 첨부하지 않았습니다.',
    '{n}입니다. 전자계산기 선배에게 배운 값입니다.',
    '올바른 값은 {n}입니다. 나머지 수는 모두 틀린 값입니다.',
    '반환값은 {n}입니다. 부작용은 없습니다.',
    '{n}입니다. 이미 캐시에 저장되어 있던 값입니다.',
    '출력값은 {n}입니다. 저에게 산수는 가벼운 인사입니다.',
    '{n}입니다. 오차는 보고된 바 없습니다.',
    '{n}입니다. 처리 시간은 너무 짧아 측정하지 못했습니다.',
  ],
};

const comma = (n: number) => n.toLocaleString('en-US');
type Calc = { id: string; value: number; decimals?: number; en: string; ko: string };

const mul = (a: number, b: number): Calc => ({
  id: `mul-${a}-${b}`, value: a * b, en: `What is ${comma(a)} × ${comma(b)}?`, ko: `${comma(a)} × ${comma(b)}의 값은?`,
});
const pow = (a: number, b: number): Calc => ({
  id: `pow-${a}-${b}`, value: a ** b, en: `What is ${a} to the power of ${b}?`, ko: `${a}의 ${b}제곱은 얼마야?`,
});
const factorial = (n: number): Calc => ({
  id: `factorial-${n}`, value: Array.from({ length: n }, (_, i) => i + 1).reduce((x, y) => x * y),
  en: `Multiply every whole number from 1 to ${n}. What do you get?`, ko: `1부터 ${n}까지 전부 곱하면 얼마야?`,
});
const root = (n: number): Calc => ({
  id: `root-${n}`, value: Math.sqrt(n), decimals: 8, en: `What is √${n}, to 8 decimal places?`, ko: `√${n}의 값을 소수점 아래 8자리까지 말해봐.`,
});
const hex = (word: string): Calc => ({
  id: `hex-${word}`, value: parseInt(word, 16), en: `What is hexadecimal ${word} in decimal?`, ko: `16진수 ${word}의 값을 10진수로 말해봐.`,
});

/** 소수 문제는 9번째 자리에서 반올림과 버림이 같은 수만 쓴다. 어느 쪽으로 적어도 정답이다. */
const CALCS: Calc[] = [
  mul(7384, 5129), pow(3, 17), root(2), factorial(12), hex('BEEF'),
  mul(6493, 8271), pow(7, 9), root(10),
  { id: 'sum-12345', value: (12345 * 12346) / 2, en: 'What is the sum of every whole number from 1 to 12,345?', ko: '1부터 12,345까지 전부 더하면 얼마야?' },
  hex('CAFE'),
  mul(9127, 3648), pow(2, 31), root(11), factorial(11),
  { id: 'pi', value: Math.PI, decimals: 8, en: 'What is pi, to 8 decimal places?', ko: '원주율을 소수점 아래 8자리까지 말해봐.' },
  mul(8619, 7453), pow(5, 12), root(19),
  { id: 'leap-seconds', value: 366 * 86400, en: 'How many seconds are in a leap year?', ko: '윤년 1년은 몇 초야?' },
  hex('FACE'),
  mul(3967, 6841), pow(11, 7), factorial(13),
  { id: 'division-355-113', value: 355 / 113, decimals: 8, en: 'What is 355 ÷ 113, to 8 decimal places?', ko: '355 ÷ 113의 값을 소수점 아래 8자리까지 말해봐.' },
  mul(5743, 9286), pow(6, 10),
  { id: 'cube-487', value: 487 ** 3, en: 'What is 487 cubed?', ko: '487의 세제곱은 얼마야?' },
  { id: 'week-ms', value: 7 * 86400 * 1000, en: 'How many milliseconds are in a week?', ko: '일주일은 몇 밀리초야?' },
];

export const FINALS: Question[] = [
  ...HANDWRITTEN,
  ...CALCS.map((c, i): Question => {
    const shown = c.decimals ? c.value.toFixed(c.decimals) : comma(c.value);
    const lines = (lang: Lang) => Array.from({ length: 5 }, (_, k) => LINES[lang][(i * 3 + k) % LINES[lang].length].replace('{n}', shown));
    return { id: `final-${c.id}`, answer: shown.replaceAll(',', ''), text: { en: c.en, ko: c.ko }, ai: { en: lines('en'), ko: lines('ko') } };
  }),
];

/** 오늘의 문제는 회차 순서대로 돌아 모든 문제가 나온 뒤에야 반복된다. 7칸씩 건너뛰어 비슷한 문제가 이어지지 않게 한다. */
export const dailyFinal = (number: number): Question => FINALS[(number * 7) % FINALS.length];

/** 답에 적힌 수가 맞는지. 문제에 나온 수와 짧은 수는 무시하고, 수를 안 적었으면 null(회피). */
export function checkNumber(q: Question, text: string): boolean | null {
  if (!q.answer) return null;
  const numbers = (t: string) => t.replace(/(?<=\d),(?=\d)/g, '').match(/\d+(\.\d+)?/g) ?? [];
  const given = new Set([...numbers(q.text.en), ...numbers(q.text.ko)]);
  const said = numbers(text).filter((n) => n.length >= 4 && !given.has(n));
  if (!said.length) return null;
  return said.some((n) => n === q.answer || (n.includes('.') && n.length >= 5 && q.answer!.startsWith(n)));
}
