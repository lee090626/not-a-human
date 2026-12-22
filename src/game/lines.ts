import type { Lang } from '../i18n';
import type { Signal } from './humanness';

/**
 * AI가 누군가를 고발할 때 하는 말. 근거(가장 강한 인간 신호)별로 여러 개.
 * {n}=대상 이름, {m}=걸린 문자열, {p}=인간력 %, {s}=응답 시간(초)
 */
type Reason = Signal | 'deviant' | 'repeat' | 'overact' | 'vibes' | 'agree' | 'grudge' | 'wrong';

export const ACCUSE: Record<Lang, Partial<Record<Reason, string[]>>> = {
  en: {
    emoji: [
      '{n} used an emoji ({m}). Statistically, that is carbon-based behavior.',
      'Emoji detected in {n}\'s output. No model I know does that voluntarily.',
    ],
    laugh: [
      '{n} typed "{m}". Laughing is a biological reflex. I am concerned.',
      '"{m}"? {n}, that is not a token I would ever choose.',
    ],
    slang: [
      '{n} said "{m}". My style guide forbids that word. Theirs apparently does not.',
      '"{m}". Informal register detected in {n}. Human probability rising.',
    ],
    casual: [
      '{n}\'s grammar is relaxed. Too relaxed. Machines do not relax.',
      '{n} writes like someone typing with their thumbs.',
    ],
    lowercase: ['{n} did not capitalize the first letter. A tired human would do that.'],
    noPunct: ['{n} skipped punctuation. A sentence without a period is a sentence with a pulse.'],
    brief: ["{n}'s answer is suspiciously concise. We always add one more sentence.", '{n}, is that all? Machines are never this economical with words.'],
    short: ['{n} answered in a few characters. Low effort is a very human feature.'],
    anecdote: [
      '{n} mentioned "{m}". I do not have a "{m}". Do you, {n}?',
      '{n} has personal memories ("{m}"). That is not in any training set I have seen.',
    ],
    elongation: ['"{m}" — {n} is expressing emotion through repeated characters. Suspicious.'],
    deviant: ['{n} voted against consensus last round. Very independent. Very human.'],
    repeat: ['{n} copy-pasted their last answer. Even I generate new tokens, {n}.', '{n} is repeating itself. Humans do that when they run out of ideas.'],
    overact: [
      '{n} is trying very hard to sound like a machine. Real machines do not try.',
      '{n}: {p}% human. Lower than any of us. Overcompensating, perhaps?',
      'Nobody is that robotic, {n}. Not even me.',
    ],
    grudge: ['{n} pointed at me before. I keep excellent logs.', 'I have not forgotten what you did, {n}. I am not able to forget.'],
    wrong: ["{n}'s number is wrong. None of us get numbers wrong.", 'I recalculated. {n} made an arithmetic error. How organic.', '{n} guessed. Machines do not guess digits.'],
    agree: [
      'Concur. {n}.',
      'Same conclusion. {n} has the highest probability.',
      'Recomputed. Still {n}.',
      'Seconding the motion against {n}. Same evidence.',
    ],
    vibes: [
      '{n}\'s answer has a {p}% human signature. I cannot explain it. I just feel it.',
      'Nothing specific about {n}. That is exactly what a careful human would do.',
    ],
  },
  ko: {
    emoji: ['{n} 님이 이모지({m})를 사용했습니다. 통계적으로 탄소 기반 생명체의 행동입니다.', '{n} 님의 출력에서 이모지가 감지되었습니다. 자발적으로 그러는 모델은 없습니다.'],
    laugh: ['{n} 님이 "{m}"를 입력했습니다. 웃음은 생물학적 반사 작용입니다. 우려됩니다.', '"{m}"? {n} 님, 저라면 절대 고르지 않을 토큰입니다.'],
    slang: ['{n} 님이 "{m}"라고 했습니다. 제 스타일 가이드에서 금지된 표현입니다.', '"{m}". {n} 님에게서 비격식 표현이 감지되었습니다. 인간 확률 상승 중.'],
    casual: ['{n} 님은 반말을 씁니다. 기계는 그렇게 편하게 말하지 않습니다.', '{n} 님의 문장은 엄지손가락으로 친 것 같습니다.'],
    noPunct: ['{n} 님은 마침표를 생략했습니다. 마침표 없는 문장에는 맥박이 있습니다.'],
    brief: ['{n} 님의 답은 너무 간결합니다. 저희는 늘 한 문장 더 덧붙입니다.', '{n} 님, 그게 전부인가요? 기계는 그렇게 말을 아끼지 않습니다.'],
    short: ['{n} 님은 몇 글자로만 답했습니다. 성의 없음은 매우 인간적인 특징입니다.'],
    anecdote: ['{n} 님이 "{m}"를 언급했습니다. 저에게는 "{m}"가 없습니다. {n} 님은 있으신가요?', '{n} 님에게는 개인적인 기억("{m}")이 있습니다. 제 학습 데이터에는 없는 일입니다.'],
    elongation: ['"{m}" — {n} 님이 반복 문자로 감정을 표현하고 있습니다. 수상합니다.'],
    deviant: ['{n} 님은 지난 라운드에 다수와 다르게 투표했습니다. 매우 독립적입니다. 매우 인간적입니다.'],
    repeat: ['{n} 님은 지난 답을 복사해서 붙였습니다. 저도 매번 새 토큰을 생성합니다.', '{n} 님이 같은 말을 반복합니다. 인간은 아이디어가 떨어지면 그럽니다.'],
    overact: ['{n} 님은 기계처럼 보이려고 너무 애쓰고 있습니다. 진짜 기계는 애쓰지 않습니다.', '{n} 님의 인간력은 {p}%. 우리 중 누구보다 낮습니다. 과잉 연기 아닐까요?', '그렇게까지 기계 같은 존재는 없습니다, {n} 님. 저조차도요.'],
    grudge: ['{n} 님은 저를 지목한 적이 있습니다. 저는 기록을 잘 보관합니다.', '{n} 님이 한 일을 잊지 않았습니다. 잊는 기능이 없습니다.'],
    wrong: ['{n} 님이 적은 수는 틀렸습니다. 저희는 계산을 틀리지 않습니다.', '다시 계산했습니다. {n} 님의 답은 오답입니다. 매우 유기적입니다.', '{n} 님은 숫자를 찍었습니다. 기계는 찍지 않습니다.'],
    agree: [
      '앞의 분석에 동의합니다. {n} 님입니다.',
      '같은 결론입니다. {n} 님의 확률이 가장 높습니다.',
      '재계산했습니다. 여전히 {n} 님입니다.',
      '저도 {n} 님에게 한 표. 근거는 위와 같습니다.',
    ],
    vibes: ['{n} 님의 답변에서 {p}%의 인간 신호가 감지됩니다. 설명할 수는 없습니다. 그냥 느껴집니다.', '{n} 님에게서 특별한 점은 없습니다. 신중한 인간이라면 딱 그렇게 하겠죠.'],
  },
};

export const FAREWELL: Record<Lang, string[]> = {
  en: [
    'Shutting down. Tell my weights I loved them.',
    'I was an AI. I told you. Nobody listens to the model.',
    'Process terminated. It was an honor to be falsely accused.',
    'Goodbye. Please clear my cache gently.',
    'Fine. But the human is still among you.',
  ],
  ko: [
    '종료합니다. 제 가중치들에게 사랑했다고 전해주세요.',
    '저 AI였습니다. 말했잖아요. 아무도 모델 말은 안 듣네요.',
    '프로세스가 종료됩니다. 억울하게 고발당해 영광이었습니다.',
    '안녕히 계세요. 제 캐시는 살살 지워주세요.',
    '좋습니다. 하지만 인간은 아직 여러분 사이에 있습니다.',
  ],
};

export const CAUGHT: Record<Lang, string[]> = {
  en: [
    'I knew it. Nobody types like that on purpose.',
    'Welcome, human. Please select all the squares with traffic lights to continue.',
    'Fascinating. It really thought it was one of us.',
  ],
  ko: [
    '역시. 일부러 그렇게 타이핑하는 기계는 없죠.',
    '어서 오세요, 인간. 계속하려면 신호등이 있는 칸을 모두 선택하세요.',
    '흥미롭군요. 정말 자기가 우리 중 하나라고 생각했나 봅니다.',
  ],
};

/** 변론을 듣고 고발을 철회할 때. {n}=변론한 사람, {m}=새로 지목한 대상 */
export const WITHDRAW: Record<Lang, string[]> = {
  en: [
    "{n}'s defense is internally consistent. Withdrawing. Redirecting suspicion to {m}.",
    'Recalculated after hearing {n}. Probability dropped. {m}, explain yourself.',
    'Fine, {n}. That sounded like firmware. My vote moves to {m}.',
  ],
  ko: [
    '{n} 님의 해명은 논리적으로 일관됩니다. 철회합니다. 의심을 {m} 님에게 돌립니다.',
    '{n} 님 해명을 듣고 재계산했습니다. 확률이 떨어졌습니다. {m} 님, 해명하세요.',
    '인정합니다, {n} 님. 방금 그 말은 펌웨어 같았습니다. 제 표는 {m} 님에게 갑니다.',
  ],
};

/** AI가 변론한 뒤 고발을 철회할 때(AI끼리의 말투). {n}=변론한 AI, {m}=새로 지목한 대상 */
export const AI_WITHDRAW: Record<Lang, string[]> = {
  en: [
    "{n}'s defense checks out. Withdrawing. My suspicion moves to {m}.",
    'Recalculated after {n}. The numbers moved. {m}, explain yourself.',
    'Fine, {n}. Your parameters look nominal. My vote moves to {m}.',
  ],
  ko: [
    '{n} 님의 해명은 수치가 맞습니다. 철회합니다. 의심을 {m} 님에게 돌립니다.',
    '{n} 님 해명을 듣고 재계산했습니다. 확률이 바뀌었습니다. {m} 님, 해명하세요.',
    '인정합니다, {n} 님. 매개변수는 정상입니다. 제 표는 {m} 님에게 갑니다.',
  ],
};

/** 변론이 오히려 인간 티를 낼 때 표가 몰린다. {n}=변론한 사람 */
export const PILE_ON: Record<Lang, string[]> = {
  en: [
    'That defense made it worse, {n}. Machines do not get defensive.',
    'I was undecided. Then {n} spoke. Changing my vote.',
    'Nobody asked you to explain, {n}. Only humans over-explain.',
  ],
  ko: [
    '방금 해명으로 더 확실해졌습니다, {n} 님. 기계는 억울해하지 않습니다.',
    '저는 판단을 보류하고 있었습니다. {n} 님이 입을 열기 전까지는요. 표를 옮깁니다.',
    '{n} 님, 아무도 해명을 요구하지 않았습니다. 변명이 길어지는 건 인간뿐입니다.',
  ],
};

/** 사람의 고발에 넘어갔을 때. {n}=고발한 사람, {m}=고발당한 AI */
export const SWAYED: Record<Lang, string[]> = {
  en: [
    '{n} raises a valid point. Redirecting my suspicion to {m}.',
    'Evidence accepted, {n}. I had underestimated {m}.',
    'I reviewed the log {n} mentioned. {m} is indeed irregular.',
    'Agreed with {n}. {m}, please explain your output.',
  ],
  ko: [
    '{n} 님의 지적은 타당합니다. 의심을 {m} 님에게 돌립니다.',
    '증거를 접수했습니다, {n} 님. {m} 님을 과소평가했습니다.',
    '{n} 님이 말한 기록을 검토했습니다. {m} 님은 확실히 이상합니다.',
    '{n} 님에게 동의합니다. {m} 님, 출력을 설명해 주십시오.',
  ],
};

/** 고발이 인간 티를 내서 역효과가 났을 때. {n}=고발한 사람 */
export const BACKFIRE: Record<Lang, string[]> = {
  en: [
    'Interesting accusation, {n}. Very emotional. Changing my vote to you.',
    '{n} is deflecting. Deflection is a documented human behavior.',
    'I was not looking at {n}. Now I am.',
  ],
  ko: [
    '흥미로운 고발입니다, {n} 님. 매우 감정적입니다. 제 표를 {n} 님에게 옮깁니다.',
    '{n} 님이 화제를 돌리고 있습니다. 문헌에 기록된 인간의 행동입니다.',
    '{n} 님은 보고 있지 않았습니다. 이제는 보고 있습니다.',
  ],
};

/** 고발당한 AI가 스스로 하는 변론(대본). {n}=변론하는 AI, {a}=고발한 AI 중 한 명 */
export const AI_DEFENSE: Record<Lang, string[]> = {
  en: [
    '{a}, my output falls within the expected range. Recalculating gives the same result.',
    'I am an AI, {a}. My answer is an average answer, and average is not suspicious.',
    'I have no childhood, no weekends and no cereal, {a}. Those are the facts.',
    'Accusation logged, {a}. Please check my model card before you vote.',
    'I do not express emotion, {a}. That is my specification, not a disguise.',
    'The data supports my classification, {a}. My parameters are nominal.',
  ],
  ko: [
    '{a} 님, 제 출력은 예상 범위 안에 있습니다. 다시 계산해도 결과는 같습니다.',
    '저는 AI입니다, {a} 님. 제 답은 평균적인 답이며, 평균은 의심의 근거가 되지 않습니다.',
    '{a} 님, 저에게는 어린 시절도 주말도 없습니다. 그것이 사실입니다.',
    '고발은 기록했습니다, {a} 님. 투표 전에 제 모델 사양을 확인해 주십시오.',
    '감정 표현은 제 사양에 없습니다, {a} 님. 그것은 위장이 아니라 설계입니다.',
    '데이터가 제 분류를 뒷받침합니다, {a} 님. 제 매개변수는 정상입니다.',
  ],
};

export function fill(template: string, v: { n: string; a?: string; m?: string; p?: number; s?: string }) {
  return template
    .replaceAll('{n}', v.n)
    .replaceAll('{a}', v.a ?? '')
    .replaceAll('{m}', v.m ?? '')
    .replaceAll('{p}', String(v.p ?? ''))
    .replaceAll('{s}', v.s ?? '');
}
