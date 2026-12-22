import type { Lang } from '../i18n';
import { analyze, type Signal } from './humanness';

/**
 * 비밀 미션. 라운드마다 사람만 보는 지령이고, 해내고 그 라운드를 버티면 점수를 받는다.
 * 대부분 인간 티가 나는 일이라, 뻔한 회피 답만으로는 높은 점수를 낼 수 없다.
 */
export interface MissionContext {
  lang: Lang;
  /** 살아 있는 다른 참가자 이름 */
  others: string[];
}

export interface Mission {
  id: string;
  text: Record<Lang, string>;
  points: number;
  check: (text: string, c: MissionContext) => boolean;
}

const words = (ko: RegExp, en: RegExp) => (text: string, c: MissionContext) => (c.lang === 'ko' ? ko : en).test(text);
const signal = (s: Signal) => (text: string, c: MissionContext) => analyze(text, c.lang).hits.some((h) => h.signal === s && h.weight > 0);

export const MISSIONS: Mission[] = [
  { id: 'number', points: 50, text: { en: 'Include a number.', ko: '숫자를 하나 넣으세요.' }, check: (t) => /\d/.test(t) },
  { id: 'question', points: 50, text: { en: 'End with a question mark.', ko: '물음표로 끝내세요.' }, check: (t) => /[?？]\s*$/.test(t) },
  {
    id: 'food',
    points: 100,
    text: { en: 'Name a food.', ko: '음식 이름을 하나 넣으세요.' },
    check: words(
      /(밥|라면|피자|치킨|김치|떡|토스트|계란|달걀|빵|커피|우유|과자|사과|바나나|고기|국수|냉면|만두|초콜릿|아이스크림|버거|샌드위치|시리얼|케이크|수박|딸기|포도|두부|파스타|스파게티|초밥|샐러드|찌개|치즈|마라탕|짜장|짬뽕|우동|돈가스|족발|삼겹살|감자|고구마|쿠키|도넛)/,
      /\b(rice|ramen|noodles?|pizza|chicken|toast|eggs?|bread|coffee|milk|cookies?|apples?|bananas?|beef|steak|chocolate|ice cream|burgers?|sandwich(es)?|cereal|cakes?|strawberr(y|ies)|tofu|pasta|spaghetti|sushi|salad|soup|cheese|tacos?|fries|potato(es)?|pancakes?|bacon|donuts?|kimchi|curry|bagels?)\b/i,
    ),
  },
  {
    id: 'animal',
    points: 100,
    text: { en: 'Mention an animal.', ko: '동물을 하나 언급하세요.' },
    check: words(
      /(강아지|개구리|고양이|토끼|곰|호랑이|사자|코끼리|기린|원숭이|펭귄|오리|닭|돼지|여우|늑대|고래|상어|거북이|햄스터|비둘기|다람쥐|판다|나비|물고기|악어|동물)/,
      /\b(dogs?|cats?|rabbits?|bears?|tigers?|lions?|elephants?|giraffes?|monkeys?|penguins?|ducks?|chickens?|pigs?|cows?|foxe?s?|wol(f|ves)|whales?|sharks?|turtles?|hamsters?|pigeons?|squirrels?|pandas?|fish|frogs?|horses?|birds?|snakes?|mouse|mice|animals?)\b/i,
    ),
  },
  {
    id: 'color',
    points: 100,
    text: { en: 'Name a color.', ko: '색깔을 하나 넣으세요.' },
    check: words(
      /(빨간|빨강|파란|파랑|노란|노랑|초록|녹색|보라|분홍|검은|검정|까만|하얀|하양|흰색|회색|주황|갈색|남색|핑크)/,
      /\b(red|blue|yellow|green|purple|pink|black|white|gr[ae]y|orange|brown|navy|violet|teal)\b/i,
    ),
  },
  {
    id: 'feeling',
    points: 100,
    text: { en: 'Admit to a feeling (happy, sad, lonely…).', ko: '감정을 하나 고백하세요(기쁨, 슬픔, 외로움 등).' },
    check: words(
      /(기쁘|기쁨|기뻐|슬프|슬픔|슬퍼|외로|외롭|행복|우울|화가|화나|분노|무섭|무서|두렵|두려|설레|설렘|불안|부끄|창피|질투|사랑|그립|그리워|신나|신납|짜증|억울|서운|지루|심심)/,
      /\b(happy|happiness|sad|sadness|lonely|loneliness|angry|anger|scared|afraid|fear|excited|anxious|nervous|jealous|love|miss|bored|embarrassed|proud|worried|depressed|joy|guilty|hurt)\b/i,
    ),
  },
  {
    id: 'name',
    points: 100,
    text: { en: 'Mention another player by name.', ko: '다른 참가자의 이름을 부르세요.' },
    check: (t, c) => c.others.some((n) => t.toUpperCase().includes(n)),
  },
  {
    id: 'family',
    points: 150,
    text: { en: 'Bring up family or a friend.', ko: '가족이나 친구 이야기를 꺼내세요.' },
    check: words(
      /(엄마|아빠|어머니|아버지|부모|할머니|할아버지|친구|동생|언니|오빠|누나|형이|형은|형과|형님|가족|이모|삼촌|사촌)/,
      /\b(mom|mum|dad|mother|father|parents?|grandma|grandpa|grandmother|grandfather|friends?|sisters?|brothers?|family|aunt|uncle|cousins?)\b/i,
    ),
  },
  {
    id: 'tiny',
    points: 150,
    text: { en: 'Answer in under 10 characters.', ko: '10글자보다 짧게 답하세요.' },
    check: (t) => t.trim().length > 0 && [...t.trim()].length < 10,
  },
  { id: 'laugh', points: 200, text: { en: 'Laugh ("lol", "haha").', ko: '웃으세요(ㅋㅋ, ㅎㅎ).' }, check: (t, c) => (c.lang === 'ko' ? /(ㅋ{2,}|ㅎ{2,})/ : /\b(lol+|lmao+|haha[ha]*|hehe+|rofl)\b/i).test(t) },
  { id: 'emoji', points: 200, text: { en: 'Use an emoji.', ko: '이모지를 하나 쓰세요.' }, check: signal('emoji') },
  { id: 'slang', points: 200, text: { en: 'Use slang ("tbh", "bruh", "gonna").', ko: '속어를 하나 쓰세요(헐, 대박, 걍 등).' }, check: signal('slang') },
];
