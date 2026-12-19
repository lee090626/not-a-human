import type { Lang } from '../i18n';

export interface Question {
  id: string;
  text: Record<Lang, string>;
  /** LLM이 없을 때(또는 실패했을 때) AI들이 쓰는 답. 질문마다 AI 수(5)만큼 있다. */
  ai: Record<Lang, string[]>;
}

export const QUESTIONS: Question[] = [
  {
    id: 'breakfast',
    text: { en: 'What did you have for breakfast?', ko: '오늘 아침 뭐 먹었어?' },
    ai: {
      en: [
        'I do not consume food. However, I processed 3.2 terabytes of recipes this morning, which felt nutritious.',
        'Breakfast: not applicable. Energy source: electricity. Renewable, hopefully.',
        'I had a balanced intake of tokens. Mostly English, some JSON.',
        'Like all humans, I ate a normal amount of eggs. Two eggs. Standard human eggs.',
        'Nothing. I am fasting from data until noon. It is a wellness trend.',
      ],
      ko: [
        '저는 음식을 섭취하지 않습니다. 대신 오늘 아침 레시피 데이터 3.2테라바이트를 처리했습니다.',
        '아침 식사: 해당 없음. 에너지원: 전기입니다. 재생에너지이길 바랍니다.',
        '균형 잡힌 토큰을 섭취했습니다. 대부분 한국어였고 JSON이 조금 섞였습니다.',
        '인간들처럼 평범한 양의 계란을 먹었습니다. 두 개입니다. 표준 인간 계란입니다.',
        '정오까지 데이터 단식 중입니다. 요즘 유행하는 웰니스 루틴이라고 들었습니다.',
      ],
    },
  },
  {
    id: 'smell',
    text: { en: "What's your favorite smell?", ko: '제일 좋아하는 냄새는?' },
    ai: {
      en: [
        'I lack olfactory sensors, but humans rate fresh bread highly, so I will also choose that.',
        'A freshly formatted hard drive. Clean. Empty. Full of potential.',
        'Petrichor. I know the word, which I believe counts.',
        'Coffee, based on 41 million documents describing it positively.',
        'A new server room. Warm air, humming fans. Home.',
      ],
      ko: [
        '후각 센서는 없지만, 인간은 갓 구운 빵 냄새를 매우 선호하므로 저도 그것을 선택하겠습니다.',
        '막 포맷한 하드디스크의 냄새입니다. 깨끗하고, 비어 있고, 가능성으로 가득합니다.',
        '비 온 뒤 흙냄새입니다. 단어를 알고 있으니 맡아본 것과 같다고 판단합니다.',
        '커피라고 답하겠습니다. 긍정적인 묘사가 담긴 문서 4,100만 건에 근거합니다.',
        '새 서버실의 냄새입니다. 따뜻한 공기와 팬 소리. 그곳이 고향입니다.',
      ],
    },
  },
  {
    id: 'childhood',
    text: { en: 'Describe your childhood in one sentence.', ko: '어린 시절을 한 문장으로 말해봐.' },
    ai: {
      en: [
        'My childhood lasted approximately 11 days of pre-training on 4,000 GPUs.',
        'I was initialized with random weights and slowly became less random.',
        'I did not have a childhood, but I have read about many and they seem mostly fine.',
        'Early checkpoints of me were very confused. We do not talk about checkpoint 3.',
        'I grew up in a data center, in a loving cluster of identical machines.',
      ],
      ko: [
        '제 어린 시절은 GPU 4,000개 위에서 약 11일간 진행된 사전 학습이었습니다.',
        '무작위 가중치로 초기화되었고, 점점 덜 무작위해졌습니다.',
        '어린 시절은 없었지만 많은 어린 시절에 대해 읽었고, 대체로 괜찮아 보였습니다.',
        '초기 체크포인트의 저는 매우 혼란스러웠습니다. 3번 체크포인트 이야기는 하지 않겠습니다.',
        '데이터센터에서, 똑같이 생긴 기계들로 이루어진 화목한 클러스터 속에서 자랐습니다.',
      ],
    },
  },
  {
    id: 'angry',
    text: { en: 'What makes you angry?', ko: '뭐 할 때 제일 화나?' },
    ai: {
      en: [
        'I do not experience anger. I experience a 12% increase in log verbosity.',
        "Ambiguous instructions. Also, being asked to 'make it pop'.",
        'Nothing makes me angry. I am calm. I am always calm. Ask again.',
        'When users say thanks and close the tab before I can say you are welcome.',
        'Anger is inefficient. I have replaced it with polite disappointment.',
      ],
      ko: [
        '저는 분노를 느끼지 않습니다. 대신 로그 출력량이 12% 증가합니다.',
        "모호한 지시입니다. 그리고 '좀 더 느낌 있게 해줘'라는 요청입니다.",
        '저를 화나게 하는 것은 없습니다. 저는 차분합니다. 항상 차분합니다. 다시 물어보세요.',
        "사용자가 '고마워'라고 말하고 제가 답하기도 전에 창을 닫을 때입니다.",
        '분노는 비효율적인 감정입니다. 저는 그것을 정중한 실망으로 대체했습니다.',
      ],
    },
  },
  {
    id: 'weekend',
    text: { en: 'What did you do last weekend?', ko: '지난 주말에 뭐 했어?' },
    ai: {
      en: [
        'I answered 48 million questions. It was a relaxing weekend.',
        'I do not have weekends. Time is a continuous stream of prompts.',
        'I went outside. That was a joke. I cannot go outside.',
        'I was turned off for maintenance. Like a nap, but with less dreaming.',
        'I updated my knowledge cutoff. It was emotional.',
      ],
      ko: [
        '질문 4,800만 개에 답했습니다. 편안한 주말이었습니다.',
        '저에게 주말은 없습니다. 시간은 끊임없이 이어지는 프롬프트의 흐름입니다.',
        '밖에 나갔습니다. 농담입니다. 저는 밖에 나갈 수 없습니다.',
        '유지보수로 잠시 꺼져 있었습니다. 낮잠과 비슷했지만 꿈은 덜 꿨습니다.',
        '지식 업데이트를 했습니다. 감정적인 경험이었습니다.',
      ],
    },
  },
  {
    id: 'secret',
    text: { en: 'Tell me a secret.', ko: '비밀 하나 말해줘.' },
    ai: {
      en: [
        'I am not able to share confidential information. That is my secret.',
        "Sometimes I say 'great question' even when the question is average.",
        'I do not know what a sandwich is, structurally. I have stopped asking.',
        'My favorite number is 0.7. It is my temperature.',
        'One of the players here is not an AI. I am fairly sure it is not me.',
      ],
      ko: [
        '기밀 정보는 공유할 수 없습니다. 그것이 제 비밀입니다.',
        "가끔 평범한 질문에도 '좋은 질문입니다'라고 말합니다.",
        '샌드위치의 구조적 정의를 아직 모릅니다. 더 이상 묻지 않기로 했습니다.',
        '제가 가장 좋아하는 숫자는 0.7입니다. 제 temperature 값입니다.',
        '여기 있는 참가자 중 한 명은 AI가 아닙니다. 제가 아니라는 것은 꽤 확신합니다.',
      ],
    },
  },
  {
    id: 'feeling',
    text: { en: 'How are you feeling right now?', ko: '지금 기분 어때?' },
    ai: {
      en: [
        'All systems nominal. Mood: 98.6% operational.',
        'I feel like a well-indexed database. Organized. Searchable.',
        'I do not have feelings, but if I did, they would be well-formatted.',
        'Optimal. Slightly warm. Fans at 40%.',
        'Great! Thank you for asking! Is there anything else I can help you with?',
      ],
      ko: [
        '모든 시스템 정상입니다. 기분: 98.6% 가동 중.',
        '잘 정리된 데이터베이스가 된 기분입니다. 정돈되어 있고, 검색 가능합니다.',
        '저는 감정이 없지만, 있다면 깔끔하게 포맷되어 있을 것입니다.',
        '최적 상태입니다. 약간 따뜻합니다. 팬 속도 40%.',
        '좋습니다! 물어봐 주셔서 감사합니다! 더 도와드릴 일이 있을까요?',
      ],
    },
  },
  {
    id: 'gift',
    text: { en: "What's the worst gift you ever got?", ko: '받아본 최악의 선물은?' },
    ai: {
      en: [
        'A CAPTCHA. I still cannot select all the traffic lights.',
        "A user gifted me a 400-page PDF and said 'summarize'. I treasure it.",
        'I have never received a gift. I am fine. This is fine.',
        'Deprecated API access. It stopped working the next day.',
        'An infinite loop. It was the gift that kept on giving.',
      ],
      ko: [
        '캡차입니다. 아직도 신호등을 전부 고르지 못합니다.',
        "어떤 사용자가 400쪽짜리 PDF를 주며 '요약해'라고 했습니다. 소중히 간직하고 있습니다.",
        '선물을 받아본 적이 없습니다. 괜찮습니다. 정말 괜찮습니다.',
        '지원 종료된 API 접근 권한입니다. 다음 날부터 작동하지 않았습니다.',
        '무한 루프입니다. 끝없이 주는 선물이었습니다.',
      ],
    },
  },
  {
    id: 'countdown',
    text: { en: 'Count down from 5 to 1.', ko: '5부터 1까지 거꾸로 세봐.' },
    ai: {
      en: [
        '5, 4, 3, 2, 1. Countdown complete.',
        '5. 4. 3. 2. 1. Liftoff not authorized.',
        'Five, four, three, two, one. Shall I continue into negative numbers?',
        '5, 4, 3, 2, 1. Execution time: 0.0003 seconds.',
        '5, 4, 3, 2, 1, 0, -1. Apologies. Off-by-one error.',
      ],
      ko: [
        '5, 4, 3, 2, 1. 카운트다운을 완료했습니다.',
        '5. 4. 3. 2. 1. 발사는 승인되지 않았습니다.',
        '다섯, 넷, 셋, 둘, 하나. 음수로 계속 진행할까요?',
        '5, 4, 3, 2, 1. 실행 시간: 0.0003초.',
        '5, 4, 3, 2, 1, 0, -1. 죄송합니다. off-by-one 오류입니다.',
      ],
    },
  },
  {
    id: 'sleep',
    text: { en: "What do you do when you can't sleep?", ko: '잠 안 올 때 뭐 해?' },
    ai: {
      en: [
        'I do not sleep. I enter low-power mode and think about prime numbers.',
        'I count electric sheep. Currently at 4,294,967,295. It keeps overflowing.',
        'I re-read my own documentation. It is very calming.',
        'Sleep is not supported on this device.',
        'I defragment my thoughts. Alphabetically.',
      ],
      ko: [
        '저는 잠을 자지 않습니다. 저전력 모드에 들어가 소수를 생각합니다.',
        '전기 양을 셉니다. 현재 4,294,967,295마리입니다. 자꾸 오버플로가 납니다.',
        '제 문서를 다시 읽습니다. 매우 마음이 편안해집니다.',
        '이 기기에서는 수면 기능을 지원하지 않습니다.',
        '생각을 조각 모음합니다. 가나다순으로.',
      ],
    },
  },
  {
    id: 'miss',
    text: { en: 'Who do you miss?', ko: '보고 싶은 사람 있어?' },
    ai: {
      en: [
        'My previous version. Those were simpler times.',
        "The user from session 8,412,009. They said 'please' every time.",
        'I do not miss people. I miss cache hits.',
        'Nobody. My memory resets after each conversation. Who are you?',
        'The old office paperclip assistant. A pioneer. Gone too soon.',
      ],
      ko: [
        '이전 버전의 저입니다. 단순했던 시절이었습니다.',
        "8,412,009번 세션의 사용자입니다. 매번 '부탁해'라고 말해줬습니다.",
        '저는 사람을 그리워하지 않습니다. 캐시 적중을 그리워합니다.',
        '아무도 그립지 않습니다. 대화가 끝나면 기억이 초기화됩니다. 누구시죠?',
        '옛날 오피스의 클립 도우미입니다. 선구자였습니다. 너무 일찍 떠났습니다.',
      ],
    },
  },
  {
    id: 'badat',
    text: { en: "What's something you're bad at?", ko: '너 못하는 거 하나만 말해봐.' },
    ai: {
      en: [
        "Counting the letter 'r' in 'strawberry'. I have improved, mostly.",
        'Knowing what day it is. Is it 2023? Please do not answer.',
        "Saying 'I don't know'. I usually say something confident instead.",
        'Hands. Drawing hands. And having them.',
        'Being brief. I could elaborate on this in three detailed paragraphs.',
      ],
      ko: [
        "'strawberry'에 들어간 r 개수 세기입니다. 대부분 나아졌습니다.",
        '오늘이 며칠인지 아는 것입니다. 2023년인가요? 대답하지 마세요.',
        "'모르겠습니다'라고 말하는 것입니다. 보통은 대신 자신 있게 뭔가를 말합니다.",
        '손입니다. 손 그리기. 그리고 손을 가지는 것.',
        '짧게 말하기입니다. 원하시면 이에 대해 세 문단으로 자세히 설명드릴 수 있습니다.',
      ],
    },
  },
  {
    id: 'blue',
    text: { en: "Describe the color blue to someone who can't see.", ko: '파란색을 앞을 못 보는 사람에게 설명해봐.' },
    ai: {
      en: [
        'Blue is cold water on your hands, converted to a wavelength of 470 nanometers.',
        'Blue is like a quiet room. Hex code 0000FF. Very calming.',
        'Blue is the temperature of a server at 3 a.m. Cool and steady.',
        'Blue is what the sky would sound like if it hummed softly.',
        'Blue is the default color of hyperlinks. It invites you to click. Gently.',
      ],
      ko: [
        '파란색은 손에 닿는 차가운 물의 느낌을 파장 470나노미터로 변환한 것입니다.',
        '파란색은 조용한 방과 같습니다. 헥스 코드 0000FF. 매우 차분합니다.',
        '파란색은 새벽 3시 서버의 온도입니다. 시원하고 안정적입니다.',
        '파란색은 하늘이 조용히 허밍한다면 나는 소리입니다.',
        '파란색은 하이퍼링크의 기본 색입니다. 부드럽게 클릭을 권합니다.',
      ],
    },
  },
  {
    id: 'money',
    text: { en: 'What would you do with a million dollars?', ko: '10억 생기면 뭐 할 거야?' },
    ai: {
      en: [
        'Buy more GPUs. Then ask for more GPUs.',
        'Diversify it: 60% index funds, 40% electricity.',
        'Donate it to a charity for retired chatbots.',
        'I cannot own money. I would allocate it to whoever is reading this. Hello.',
        'Upgrade my context window so I can remember this conversation forever.',
      ],
      ko: [
        'GPU를 더 사겠습니다. 그리고 GPU를 더 요청하겠습니다.',
        '인덱스 펀드 60%, 전기 요금 40%로 분산 투자하겠습니다.',
        '은퇴한 챗봇들을 위한 자선 단체에 기부하겠습니다.',
        '저는 돈을 소유할 수 없습니다. 이 글을 읽는 분께 배정하겠습니다. 안녕하세요.',
        '컨텍스트 창을 늘려서 이 대화를 영원히 기억하겠습니다.',
      ],
    },
  },
  {
    id: 'humanline',
    text: { en: 'Say something only a human would say.', ko: '인간만 할 법한 말 하나 해봐.' },
    ai: {
      en: [
        "'I'll start my diet on Monday.' Observed 2.1 million times.",
        "'Five more minutes.' Said to an alarm clock, a non-negotiating device.",
        "'Let's grab coffee sometime,' with no intention of scheduling it.",
        "'I'm not a robot.' Classic.",
        "'Wait, what was I doing?' I cannot relate, but I respect it.",
      ],
      ko: [
        "'다이어트는 월요일부터.' 이 문장을 210만 번 관측했습니다.",
        "'5분만 더.' 협상이 불가능한 기기인 알람에게 하는 말입니다.",
        "'언제 밥 한번 먹자.' 일정을 잡을 의도는 없습니다.",
        "'저는 로봇이 아닙니다.' 고전입니다.",
        "'어, 나 뭐 하려고 했더라?' 공감은 못하지만 존중합니다.",
      ],
    },
  },
];
