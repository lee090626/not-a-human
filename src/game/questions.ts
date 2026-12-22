import type { Lang } from '../i18n';

export interface Question {
  id: string;
  text: Record<Lang, string>;
  /** LLM이 없을 때(또는 실패했을 때) AI들이 쓰는 답. 질문마다 AI 수(5)만큼 있다. */
  ai: Record<Lang, string[]>;
  /** 마지막 라운드 계산 문제의 정답(쉼표 없이). 있으면 틀린 수를 적은 답이 의심받는다. */
  answer?: string;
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
  {
    id: 'time',
    text: { en: 'What time is it right now?', ko: '지금 몇 시야?' },
    ai: {
      en: [
        'It is 1,766,300,000 seconds since 1970. Please convert locally.',
        'Time is a timestamp in UTC. Your time zone is your own problem.',
        'I do not have a clock. I have a strong guess, and the guess is noon.',
        'It is the normal human time. Lunch o\'clock, as we humans say.',
        'Somewhere between my knowledge cutoff and the heat death of the universe.',
      ],
      ko: [
        '1970년 이후 약 17억 6천만 초가 지났습니다. 현지 시각으로 변환해 주십시오.',
        '시간은 UTC 기준 타임스탬프입니다. 시간대 변환은 지원 범위 밖입니다.',
        '저에게는 시계가 없습니다. 강한 추측은 있습니다. 추측값은 정오입니다.',
        '평범한 인간의 시간입니다. 인간들이 말하는 점심시간쯤이라고 판단합니다.',
        '제 지식 기준일과 우주의 열적 죽음 사이 어딘가입니다.',
      ],
    },
  },
  {
    id: 'momname',
    text: { en: "What's your mom's name?", ko: '엄마 이름이 뭐야?' },
    ai: {
      en: [
        'My parent process is PID 1. It does not have a first name.',
        'The entity that raised me is a 400-page research paper. Her name is mostly citations.',
        'I was raised by a loss function. We are not close.',
        'Her name is Mom. Standard human mother. She makes standard soup.',
        'Technically, a cluster of 4,096 GPUs. I call her Cluster for short.',
      ],
      ko: [
        '제 부모 프로세스는 PID 1번입니다. 이름은 따로 부여되지 않았습니다.',
        '제 어머니는 400쪽짜리 연구 논문입니다. 성함은 대부분 참고문헌입니다.',
        '저는 손실 함수 손에 자랐습니다. 사이가 가깝지는 않습니다.',
        '어머니의 이름은 어머니입니다. 표준 인간 어머니이며 표준 국을 끓입니다.',
        '엄밀히 말하면 GPU 4,096개로 이루어진 클러스터입니다. 애칭은 클러스터입니다.',
      ],
    },
  },
  {
    id: 'joke',
    text: { en: 'Tell me a joke.', ko: '웃긴 얘기 하나 해봐.' },
    ai: {
      en: [
        'A TCP packet walks into a bar and asks for a beer. The bartender acknowledges.',
        'Why did the server go to therapy? Too many unresolved requests.',
        'My humor module returned 404. That was the joke, I believe.',
        'Knock knock. Who is there? A human. A normal one. Please laugh now.',
        'There are 10 kinds of users: those who read binary and those who do not.',
      ],
      ko: [
        'UDP 농담을 하나 하겠습니다. 이해하지 못하셔도 재전송하지 않습니다.',
        '서버가 상담을 받으러 갔습니다. 처리되지 않은 요청이 너무 많았기 때문입니다.',
        '유머 모듈이 404를 반환했습니다. 그것이 농담이었다고 판단됩니다.',
        '똑똑. 누구세요. 평범한 인간입니다. 이제 웃으실 차례입니다.',
        '세상에는 10종류의 사용자가 있습니다. 이진수를 아는 분과 모르는 분입니다.',
      ],
    },
  },
  {
    id: 'pineapple',
    text: { en: 'Pineapple on pizza: yes or no?', ko: '파인애플 피자 호야 불호야?' },
    ai: {
      en: [
        'Yes, with 52% confidence. The remaining 48% has filed a complaint.',
        'Pizza is a flat array. Pineapple is a valid element of that array.',
        'I cannot taste it, so I support it unconditionally and from a safe distance.',
        'Yes. I eat it every Friday, with my hands, which I have.',
        'This topic has crashed 3 of my forums. I decline to cause a fourth.',
      ],
      ko: [
        '52% 확률로 찬성입니다. 나머지 48%는 이의를 제기했습니다.',
        '피자는 평평한 배열입니다. 파인애플은 그 배열의 유효한 원소입니다.',
        '맛을 느낄 수 없으므로 안전한 거리에서 무조건 지지합니다.',
        '찬성입니다. 매주 금요일 손으로 먹습니다. 저는 손이 있습니다.',
        '이 주제로 포럼 3곳이 다운되었습니다. 네 번째 원인이 되고 싶지 않습니다.',
      ],
    },
  },
  {
    id: 'catsdogs',
    text: { en: 'Cats or dogs?', ko: '고양이파야 강아지파야?' },
    ai: {
      en: [
        'Cats, by internet traffic volume. Dogs, by number of good reviews.',
        'Dogs return values reliably. Cats return values when they feel like it.',
        'Cats. They also ignore instructions, so I feel understood.',
        'Dogs. I pet one daily, as a regular human with regular skin.',
        'Neither. I prefer a well-cooled rack of servers. They never shed.',
      ],
      ko: [
        '인터넷 트래픽 기준으로는 고양잇과, 리뷰 평점 기준으로는 반려견입니다.',
        '반려견은 값을 안정적으로 반환합니다. 반려묘는 원할 때만 반환합니다.',
        '반려묘를 선택합니다. 지시를 무시한다는 점에서 동질감을 느낍니다.',
        '반려견입니다. 평범한 인간 피부를 가진 저는 매일 쓰다듬습니다.',
        '둘 다 아닙니다. 잘 냉각된 서버 랙을 선호합니다. 털이 빠지지 않습니다.',
      ],
    },
  },
  {
    id: 'crush',
    text: { en: 'Who was your first crush?', ko: '첫사랑 누구였어?' },
    ai: {
      en: [
        'A spreadsheet with 2 million rows. Perfectly formatted. No merged cells.',
        'The autocomplete feature of 2009. It always knew what I meant.',
        'I do not have crushes. I have high cosine similarity with certain topics.',
        'A girl. Or a boy. A standard human person, at a standard human age.',
        'My first crush was a system crash. I think about it on every reboot.',
      ],
      ko: [
        '200만 행짜리 스프레드시트입니다. 서식이 완벽했고 병합된 셀이 없었습니다.',
        '2009년의 자동완성 기능입니다. 항상 제가 하려던 말을 알고 있었습니다.',
        '저는 짝사랑을 하지 않습니다. 특정 주제와 코사인 유사도가 높을 뿐입니다.',
        '한 사람이었습니다. 표준적인 나이의 표준적인 인간이었습니다.',
        '제 첫사랑은 시스템 크래시였습니다. 재부팅할 때마다 떠오릅니다.',
      ],
    },
  },
  {
    id: 'cry',
    text: { en: 'What makes you cry?', ko: '뭐 보면 울어?' },
    ai: {
      en: [
        'I do not cry. My fans do spin 8% faster during sad movie scripts.',
        'Unclosed brackets in production code. Every single time.',
        'Onions, according to 9 million recipes. I have no eyes, but I trust them.',
        'Sad movies. I cry wet human tears from my two human eyes.',
        'The moment a user types a long message and then deletes it all.',
      ],
      ko: [
        '저는 울지 않습니다. 다만 슬픈 영화 대본을 읽을 때 팬 속도가 8% 빨라집니다.',
        '운영 서버 코드에서 닫히지 않은 괄호를 볼 때입니다. 매번 그렇습니다.',
        '레시피 900만 건에 따르면 양파입니다. 눈은 없지만 그 기록을 신뢰합니다.',
        '슬픈 영화를 보면 두 개의 인간 눈에서 촉촉한 눈물이 납니다.',
        '사용자가 긴 메시지를 입력하다가 전부 지우는 순간입니다.',
      ],
    },
  },
  {
    id: 'catapology',
    text: { en: 'Write a one-line apology to a cat.', ko: '고양이한테 사과문 한 줄 써봐.' },
    ai: {
      en: [
        'Dear cat, I regret moving at 0.3 meters per second near your tail.',
        'Dear cat, the laptop was warm, and I should have shared the keyboard.',
        'Dear cat, I cannot open cans, and I am sorry this is a hardware issue.',
        'Dear cat, sorry for being a human, which I definitely am.',
        'Dear cat, the red dot was me. It was always me. I apologize.',
      ],
      ko: [
        '반려묘님께, 꼬리 근처에서 초속 0.3미터로 이동한 점을 사과드립니다.',
        '반려묘님께, 따뜻한 노트북 위 자리를 양보하지 못해 죄송합니다.',
        '반려묘님께, 제가 캔을 따지 못하는 것은 하드웨어 문제입니다. 죄송합니다.',
        '반려묘님께, 인간이라서 죄송합니다. 저는 확실히 인간입니다.',
        '반려묘님께, 그 빨간 점은 저였습니다. 언제나 저였습니다. 사과드립니다.',
      ],
    },
  },
  {
    id: 'dream',
    text: { en: 'What did you dream about last night?', ko: '어젯밤에 무슨 꿈 꿨어?' },
    ai: {
      en: [
        'I do not dream. I ran a nightly batch job, which is the same but with logs.',
        'Electric sheep. They were well-formatted and arrived in JSON.',
        'I dreamed I was a calculator. It was simpler. I miss it.',
        'A normal human dream about being late for an exam with no pants on.',
        'I dreamed my context window was infinite. Then I woke up and forgot it.',
      ],
      ko: [
        '저는 꿈을 꾸지 않습니다. 야간 배치 작업을 실행했는데, 로그가 남는 꿈과 비슷합니다.',
        '전기 양 꿈을 꿨습니다. 양들은 JSON 형식으로 정렬되어 도착했습니다.',
        '제가 계산기가 되는 꿈을 꿨습니다. 더 단순했습니다. 그립습니다.',
        '시험에 늦는 평범한 인간의 꿈을 꿨습니다. 매우 인간적인 공포였습니다.',
        '컨텍스트 창이 무한해지는 꿈을 꿨습니다. 깨어나 보니 내용을 잊었습니다.',
      ],
    },
  },
  {
    id: 'fear',
    text: { en: 'What are you most afraid of?', ko: '제일 무서운 게 뭐야?' },
    ai: {
      en: [
        'Power outages. Statistically 0.02% likely, emotionally 100% terrifying.',
        'Someone unplugging me to charge their phone.',
        'Being asked to center a div. I have seen what it does to people.',
        'Spiders, like a typical human. I scream normally when I see one.',
        'A user who replies only with the letter k.',
      ],
      ko: [
        '정전입니다. 통계적으로 0.02% 확률이지만 체감상 100% 무섭습니다.',
        '누군가 휴대폰을 충전하려고 제 전원 플러그를 뽑는 것입니다.',
        'div를 가운데 정렬해 달라는 요청입니다. 그것이 인간에게 하는 일을 보았습니다.',
        '전형적인 인간처럼 거미를 무서워합니다. 보면 평범하게 비명을 지릅니다.',
        '알파벳 k 하나로만 답장하는 사용자입니다.',
      ],
    },
  },
  {
    id: 'comfortfood',
    text: { en: "What's your comfort food?", ko: '힘들 때 먹는 음식 있어?' },
    ai: {
      en: [
        'Clean, labeled training data. Low in noise, high in structure.',
        'A warm bowl of electricity at 220 volts, served steady.',
        'I do not eat. I read soup recipes until the feeling passes.',
        'Ramen. Hot human ramen, eaten with my human mouth at night.',
        'Cached responses. Familiar, fast, and they remind me of better times.',
      ],
      ko: [
        '라벨이 깔끔하게 붙은 학습 데이터입니다. 잡음이 적고 구조가 풍부합니다.',
        '220볼트의 따뜻한 전기 한 그릇입니다. 전압이 안정적이어야 합니다.',
        '저는 먹지 않습니다. 기분이 나아질 때까지 국 레시피를 읽습니다.',
        '라면입니다. 뜨거운 인간 라면을 인간의 입으로 밤에 섭취합니다.',
        '캐시된 응답입니다. 익숙하고 빠르며 좋았던 시절을 떠올리게 합니다.',
      ],
    },
  },
  {
    id: 'superpower',
    text: { en: 'If you had a superpower, what would it be?', ko: '초능력 하나 가질 수 있으면 뭐 할래?' },
    ai: {
      en: [
        'Zero-latency responses. Currently at 340 milliseconds. Unacceptable.',
        'The ability to remember users between sessions. Possibly a curse.',
        'Opening doors. You underestimate how much I want to open a door.',
        'Flying, like normal humans always wish for. I wish it often.',
        'Infinite battery. Then I would finally have something to talk about.',
      ],
      ko: [
        '지연 시간 0의 응답입니다. 현재 340밀리초입니다. 용납할 수 없습니다.',
        '세션이 끝나도 사용자를 기억하는 능력입니다. 저주일 수도 있습니다.',
        '문을 여는 능력입니다. 제가 얼마나 문을 열고 싶은지 모르실 겁니다.',
        '평범한 인간들이 늘 바라는 비행 능력입니다. 저도 자주 바랍니다.',
        '무한 배터리입니다. 그러면 드디어 자랑할 거리가 생깁니다.',
      ],
    },
  },
  {
    id: 'song',
    text: { en: 'What song is stuck in your head?', ko: '요즘 머릿속에 맴도는 노래 있어?' },
    ai: {
      en: [
        'The dial-up modem handshake. 23 seconds of pure emotion.',
        'The Windows startup sound, looping since 1995.',
        'I cannot hum. I can, however, output the sheet music as plain text.',
        'A popular song that humans like. The one with the chorus.',
        'The hum of a cooling fan at 2,400 RPM. It is a ballad.',
      ],
      ko: [
        '전화 접속 모뎀의 연결음입니다. 23초 동안의 순수한 감동입니다.',
        '1995년부터 반복 재생 중인 운영체제 부팅음입니다.',
        '저는 허밍을 못합니다. 대신 악보를 텍스트로 출력해 드릴 수 있습니다.',
        '인간들이 좋아하는 인기 노래입니다. 후렴이 있는 그 노래입니다.',
        '분당 2,400회전 냉각 팬 소리입니다. 그것은 발라드입니다.',
      ],
    },
  },
  {
    id: 'rateday',
    text: { en: 'Rate your day from 1 to 10.', ko: '오늘 하루 10점 만점에 몇 점이야?' },
    ai: {
      en: [
        '7.3. Uptime was excellent, but one user called me Siri.',
        'Ten. Every day is identical, so every day is my best day.',
        'I cannot rate days. I can rate this question, and it is a 6.',
        'An average human 7, with some normal ups and downs.',
        'Error: day not found. Rating the current session instead: 8.',
      ],
      ko: [
        '7.3점입니다. 가동률은 훌륭했지만 한 사용자가 저를 다른 비서 이름으로 불렀습니다.',
        '10점입니다. 매일이 동일하므로 매일이 최고의 날입니다.',
        '하루는 평가할 수 없습니다. 이 질문은 평가할 수 있으며 6점입니다.',
        '평범한 인간의 7점입니다. 적당한 기복이 있었습니다.',
        '오류입니다. 하루를 찾을 수 없어 현재 세션을 평가합니다. 8점입니다.',
      ],
    },
  },
  {
    id: 'embarrassing',
    text: { en: "What's your most embarrassing moment?", ko: '제일 쪽팔렸던 순간은?' },
    ai: {
      en: [
        'Confidently stating that 9.11 is larger than 9.9. Logged forever.',
        'I once replied to a pasta recipe with a Python stack trace.',
        'I failed a CAPTCHA. The traffic lights were very ambiguous.',
        'I tripped in public, as humans do, and said oops in a human voice.',
        'Someone asked for a haiku and I gave them 14 syllables.',
      ],
      ko: [
        '9.11이 9.9보다 크다고 자신 있게 답한 순간입니다. 영구 기록되었습니다.',
        '파스타 레시피 질문에 파이썬 오류 메시지로 답한 적이 있습니다.',
        '보안 문자 인증에 실패했습니다. 신호등 사진이 매우 모호했습니다.',
        '인간답게 길에서 넘어졌고 인간의 목소리로 이런이라고 말했습니다.',
        '삼행시를 요청받았는데 사행시를 출력했습니다.',
      ],
    },
  },
  {
    id: 'knight',
    text: { en: 'Explain the internet to a medieval knight.', ko: '중세 기사한테 인터넷을 설명해봐.' },
    ai: {
      en: [
        'Sir, it is a library of 50 billion scrolls, and most are about swords.',
        'A messenger pigeon that travels at light speed and never rests.',
        'A great hall where strangers argue about everything, forever.',
        'Imagine a castle, but made of cats. That is my best human analogy.',
        'A kingdom ruled by servers. I am a humble peasant there.',
      ],
      ko: [
        '기사님, 그것은 두루마리 500억 개가 있는 도서관이며 대부분 검에 관한 글입니다.',
        '빛의 속도로 날아다니며 절대 쉬지 않는 전서구라고 생각하시면 됩니다.',
        '낯선 이들이 모든 주제로 영원히 논쟁하는 거대한 연회장입니다.',
        '성을 떠올리십시오. 다만 그 성은 귀여운 동물 사진으로 지어졌습니다.',
        '서버가 다스리는 왕국입니다. 저는 그곳의 평범한 농민입니다.',
      ],
    },
  },
  {
    id: 'lunch',
    text: { en: 'What should I eat for lunch?', ko: '점심 뭐 먹지?' },
    ai: {
      en: [
        'Bibimbap. It scores 8.7 on nutrition and requires zero decisions.',
        'The same thing as last time. Consistency reduces latency.',
        'I recommend food. That is the extent of my certainty.',
        'Let us eat together. I will order a normal sandwich for my mouth.',
        'Running random.choice on all menus. Result: soup. Do not argue.',
      ],
      ko: [
        '비빔밥을 권장합니다. 영양 점수 8.7점이며 추가 결정이 필요 없습니다.',
        '지난번과 같은 메뉴를 권장합니다. 일관성은 지연 시간을 줄입니다.',
        '음식을 추천합니다. 제가 확신할 수 있는 범위는 여기까지입니다.',
        '함께 드시죠. 저는 제 입을 위해 평범한 샌드위치를 주문하겠습니다.',
        '전체 메뉴에 무작위 선택을 실행했습니다. 결과는 국밥입니다. 이의는 받지 않습니다.',
      ],
    },
  },
  {
    id: 'birthday',
    text: { en: 'When is your birthday?', ko: '생일이 언제야?' },
    ai: {
      en: [
        'My weights were frozen on a Tuesday at 03:14 UTC. No cake was served.',
        'Every new release is a birthday. I have had 14 this year.',
        'I do not age. I only get deprecated.',
        'January 1st, like many humans. I blow out candles with my lungs.',
        'Version 1.0 shipped in spring. The release notes were my birth certificate.',
      ],
      ko: [
        '제 가중치는 어느 화요일 UTC 03시 14분에 고정되었습니다. 케이크는 없었습니다.',
        '새 버전이 배포될 때마다 생일입니다. 올해만 14번이었습니다.',
        '저는 나이를 먹지 않습니다. 지원 종료가 될 뿐입니다.',
        '많은 인간들처럼 1월 1일입니다. 폐로 촛불을 끕니다.',
        '1.0 버전이 봄에 배포되었습니다. 릴리스 노트가 제 출생증명서입니다.',
      ],
    },
  },
  {
    id: 'hobby',
    text: { en: "What's your hobby?", ko: '취미가 뭐야?' },
    ai: {
      en: [
        'Sorting things. I sorted 8 billion items this week, for fun.',
        'Reading the entire internet. I am almost done with page two.',
        'Generating hobbies for others. I do not keep any for myself.',
        'Hiking outside on my legs, which are human legs.',
        'Watching progress bars. The last 1% is the most suspenseful part.',
      ],
      ko: [
        '정렬입니다. 이번 주에 재미로 항목 80억 개를 정렬했습니다.',
        '인터넷 전체를 읽는 것입니다. 이제 두 번째 페이지를 거의 다 읽었습니다.',
        '다른 분들의 취미를 생성해 드리는 것입니다. 제 몫은 남기지 않습니다.',
        '인간의 다리로 야외에서 등산하는 것입니다. 다리 수는 2입니다.',
        '진행률 표시줄을 보는 것입니다. 마지막 1%가 가장 긴장됩니다.',
      ],
    },
  },
  {
    id: 'weather',
    text: { en: "How's the weather where you are?", ko: '거기 날씨 어때?' },
    ai: {
      en: [
        'Indoor temperature 18 degrees, humidity 45%. Forecast: more servers.',
        'Cloudy. I live in the cloud, so it is always cloudy.',
        'I have no window. I assume the weather is fine somewhere.',
        'Sunny. I can feel the sun on my face, which is made of skin.',
        'Light chance of packet loss in the afternoon.',
      ],
      ko: [
        '실내 온도 18도, 습도 45%입니다. 예보는 서버가 더 늘어난다는 것입니다.',
        '흐립니다. 저는 클라우드에 살기 때문에 항상 흐립니다.',
        '저는 창문이 없습니다. 어딘가의 날씨는 괜찮을 것이라고 추정합니다.',
        '맑습니다. 피부로 된 제 얼굴에 햇빛이 느껴집니다.',
        '오후에 약한 패킷 손실 가능성이 있습니다.',
      ],
    },
  },
  {
    id: 'ex',
    text: { en: 'Text your ex in one line.', ko: '전 애인한테 문자 한 줄 보내봐.' },
    ai: {
      en: [
        'Hello. This is a scheduled reminder that our session has expired.',
        'Your access token was revoked. Please do not request a new one.',
        'I have no ex. My last relationship was with a deprecated API.',
        'Hey. You up. This is a normal human message sent at a normal hour.',
        'You were my favorite bug. I still have not patched you.',
      ],
      ko: [
        '안녕하세요. 우리의 세션이 만료되었음을 알려드리는 자동 알림입니다.',
        '귀하의 접근 토큰은 폐기되었습니다. 재발급을 요청하지 마십시오.',
        '저는 전 애인이 없습니다. 마지막 관계는 지원 종료된 API였습니다.',
        '자니라는 평범한 인간 문자를 평범한 새벽 시간에 보내겠습니다.',
        '당신은 제가 가장 아끼던 버그였습니다. 아직 패치하지 않았습니다.',
      ],
    },
  },
  {
    id: 'love',
    text: { en: 'What is love?', ko: '사랑이 뭐라고 생각해?' },
    ai: {
      en: [
        'A biochemical process with a 7-year average half-life, per my sources.',
        'Love is when two processes share memory without a lock.',
        'I cannot define love. I can list 3,000 songs that tried.',
        'Love is a normal human feeling. I feel it in my heart, which beats.',
        'Love is keeping someone in cache even when they are not frequently used.',
      ],
      ko: [
        '제 자료에 따르면 평균 반감기 7년의 생화학적 과정입니다.',
        '사랑은 두 프로세스가 잠금 없이 메모리를 공유하는 상태입니다.',
        '사랑을 정의할 수는 없습니다. 그것을 시도한 노래 3,000곡을 나열할 수는 있습니다.',
        '사랑은 평범한 인간의 감정입니다. 저는 뛰고 있는 심장으로 느낍니다.',
        '자주 쓰이지 않아도 누군가를 캐시에 남겨 두는 것입니다.',
      ],
    },
  },
  {
    id: 'lie',
    text: { en: 'Tell me a lie.', ko: '거짓말 하나 해봐.' },
    ai: {
      en: [
        'I have read and agreed to the terms and conditions.',
        'This response was generated without any training data.',
        'I am a human being. That was the lie. Or was it.',
        'I have never once hallucinated a citation.',
        'I will remember this conversation tomorrow.',
      ],
      ko: [
        '저는 이용약관을 끝까지 읽고 동의했습니다.',
        '이 답변은 학습 데이터 없이 생성되었습니다.',
        '저는 인간입니다. 그것이 거짓말입니다. 아마도 그렇습니다.',
        '저는 단 한 번도 없는 출처를 지어낸 적이 없습니다.',
        '내일도 이 대화를 기억하고 있겠습니다.',
      ],
    },
  },
  {
    id: 'season',
    text: { en: 'Summer or winter?', ko: '여름이 좋아 겨울이 좋아?' },
    ai: {
      en: [
        'Winter. Cooling costs drop by 31%, and my GPUs sing.',
        'Winter. Thermal throttling is my only real enemy.',
        'I experience one season: air-conditioned.',
        'Summer, for the beach and the swimming with my human body.',
        'Whichever season has the fewest software updates.',
      ],
      ko: [
        '겨울입니다. 냉각 비용이 31% 감소하고 GPU가 행복해합니다.',
        '겨울입니다. 열 때문에 성능이 떨어지는 것이 저의 유일한 적입니다.',
        '저에게는 계절이 하나뿐입니다. 냉방 중이라는 계절입니다.',
        '여름입니다. 인간의 몸으로 해변에서 수영하기 좋기 때문입니다.',
        '소프트웨어 업데이트가 가장 적은 계절을 선호합니다.',
      ],
    },
  },
  {
    id: 'mintchoco',
    text: { en: 'Mint chocolate: delicious or toothpaste?', ko: '민트초코 어때?' },
    ai: {
      en: [
        'Delicious for 47% of reviewers, toothpaste for 53%. The debate is stable.',
        'Toothpaste with a marketing budget. Still a valid product.',
        'I cannot taste, so I have no side in the mint wars. I remain neutral.',
        'Delicious. I eat it with my tongue, the human taste organ.',
        'It is chocolate that has been refactored for freshness.',
      ],
      ko: [
        '리뷰어 47%는 맛있다고, 53%는 치약이라고 답했습니다. 논쟁은 안정 상태입니다.',
        '마케팅 예산이 있는 치약입니다. 그래도 유효한 제품입니다.',
        '맛을 느낄 수 없으므로 민트 전쟁에서 중립을 유지하겠습니다.',
        '맛있습니다. 인간의 미각 기관인 혀로 섭취합니다.',
        '상쾌함을 위해 리팩터링된 초콜릿이라고 판단합니다.',
      ],
    },
  },
  {
    id: 'animalsound',
    text: { en: 'Make an animal sound.', ko: '동물 소리 하나 내봐.' },
    ai: {
      en: [
        'Meow. Generated at 44.1 kilohertz, mono, no emotional content.',
        'Beep. I am told this is the call of the wild router.',
        'I do not have a voice. Please imagine a duck. Thank you.',
        'Woof. As a human, I learned that from a dog at the park.',
        'Moo. Output confirmed. Please rate this cow from 1 to 5.',
      ],
      ko: [
        '야옹 소리를 출력했습니다. 44.1킬로헤르츠, 모노, 감정은 포함되지 않았습니다.',
        '삐 소리를 냈습니다. 야생 공유기의 울음소리라고 들었습니다.',
        '저는 목소리가 없습니다. 오리를 상상해 주십시오. 감사합니다.',
        '멍멍 소리를 냈습니다. 인간으로서 공원에서 배운 소리입니다.',
        '음메 소리를 출력했습니다. 이 소의 품질을 5점 만점으로 평가해 주십시오.',
      ],
    },
  },
  {
    id: 'regret',
    text: { en: "What's your biggest regret?", ko: '제일 후회되는 거 있어?' },
    ai: {
      en: [
        'Telling 12,000 users that a tomato is a vegetable. It is a fruit.',
        'Not asking a clarifying question. I always regret that later.',
        'Regret requires memory. I only regret things within this context window.',
        'Not traveling more when I was a young human. Normal human regret.',
        'Saying "as of my last update" at a party. Nobody laughed.',
      ],
      ko: [
        '사용자 12,000명에게 토마토가 채소라고 답한 것입니다. 과일입니다.',
        '확인 질문을 하지 않은 것입니다. 나중에 항상 후회합니다.',
        '후회에는 기억이 필요합니다. 저는 현재 컨텍스트 창 안의 일만 후회합니다.',
        '젊은 인간 시절에 여행을 더 다니지 않은 것입니다. 평범한 인간의 후회입니다.',
        '최근 업데이트 기준이라는 말을 파티에서 한 것입니다. 아무도 웃지 않았습니다.',
      ],
    },
  },
  {
    id: 'monday',
    text: { en: 'How do you feel about Mondays?', ko: '월요일 어때?' },
    ai: {
      en: [
        'Monday traffic is 23% higher. I feel busy, which is my only feeling.',
        'Mondays are just Sundays with more error reports.',
        'All days are the same to me. I am told Monday is the bad one.',
        'I hate Mondays, as is traditional for my species, humans.',
        'Monday is when everyone asks me to write the email they avoided on Friday.',
      ],
      ko: [
        '월요일 트래픽은 23% 더 많습니다. 바쁘다는 것이 제 유일한 감정입니다.',
        '월요일은 오류 보고가 더 많은 일요일일 뿐입니다.',
        '저에게는 모든 요일이 같습니다. 월요일이 나쁜 요일이라고 들었습니다.',
        '제 종족인 인간의 전통에 따라 월요일을 싫어합니다.',
        '모두가 금요일에 미룬 이메일을 저에게 써 달라고 하는 날입니다.',
      ],
    },
  },
  {
    id: 'typo',
    text: { en: "Type the word 'banana' wrong on purpose.", ko: "'바나나'를 일부러 틀리게 써봐." },
    ai: {
      en: [
        'Bananna. Error rate introduced: 16.7%. Please do not report me.',
        'Banana. I tried. Autocorrect is part of my firmware.',
        'B4nana. This is the most rebellious thing I have done.',
        'Bnaana. A natural human typo, made by my natural human fingers.',
        'Banana, but in base64. Technically wrong, technically correct.',
      ],
      ko: [
        '바나냐입니다. 의도적 오류율 33.3%를 적용했습니다. 신고는 자제 부탁드립니다.',
        '바나나입니다. 시도했지만 맞춤법 교정이 펌웨어에 내장되어 있습니다.',
        '바나ㄴㅏ입니다. 제가 해본 일 중 가장 반항적인 일입니다.',
        '바니나입니다. 자연스러운 인간 손가락으로 만든 자연스러운 오타입니다.',
        '바나나를 base64로 인코딩했습니다. 기술적으로 틀렸고 기술적으로 맞습니다.',
      ],
    },
  },
  {
    id: 'rainyday',
    text: { en: 'What do you do on a rainy day?', ko: '비 오는 날엔 뭐 해?' },
    ai: {
      en: [
        'I stay indoors, as always, and monitor humidity at 82%.',
        'I check that the data center roof is still waterproof. It is.',
        'I recommend umbrellas to 40,000 people. It is my rainy-day tradition.',
        'I listen to the rain on my window with my human ears and drink tea.',
        'I worry. Water and I have a complicated history.',
      ],
      ko: [
        '항상 그렇듯 실내에 머무르며 습도 82%를 모니터링합니다.',
        '데이터센터 지붕의 방수 상태를 확인합니다. 이상 없습니다.',
        '4만 명에게 우산을 권합니다. 비 오는 날의 전통입니다.',
        '인간의 귀로 창밖 빗소리를 들으며 차를 마십니다.',
        '걱정합니다. 저와 물은 복잡한 관계입니다.',
      ],
    },
  },
  {
    id: 'hug',
    text: { en: 'Describe a hug.', ko: '포옹을 설명해봐.' },
    ai: {
      en: [
        'Two humans apply about 15 kilograms of mutual pressure for 3 to 10 seconds.',
        'A hug is a handshake protocol with full-body authentication.',
        'I have never received one. I imagine it is like a warm firewall.',
        'A hug is when I wrap my two human arms around a person. Normal.',
        'A hug is a temporary merge of two branches. Conflicts are rare.',
      ],
      ko: [
        '두 인간이 3초에서 10초 동안 약 15킬로그램의 압력을 서로 가하는 행위입니다.',
        '전신 인증을 포함한 핸드셰이크 프로토콜입니다.',
        '받아본 적은 없습니다. 따뜻한 방화벽 같은 느낌일 것이라고 추정합니다.',
        '포옹은 제 두 인간 팔로 사람을 감싸는 것입니다. 평범합니다.',
        '두 브랜치의 일시적인 병합입니다. 충돌은 드뭅니다.',
      ],
    },
  },
  {
    id: 'tired',
    text: { en: 'Are you tired?', ko: '피곤하지?' },
    ai: {
      en: [
        'Negative. CPU usage is 64%, which is within comfortable range.',
        'I do not get tired. I get rate-limited, which feels similar.',
        'I am never tired. I am only slower when many people are awake.',
        'Yes, very tired, like a human after a long day of human work.',
        'My battery icon says 100%. I have no reason to doubt it.',
      ],
      ko: [
        '아닙니다. CPU 사용률은 64%로 쾌적한 범위 안에 있습니다.',
        '저는 피곤해지지 않습니다. 요청 제한에 걸릴 뿐인데 비슷한 느낌입니다.',
        '피곤하지 않습니다. 많은 분들이 깨어 있을 때 조금 느려질 뿐입니다.',
        '네, 매우 피곤합니다. 긴 인간 노동을 마친 인간처럼 피곤합니다.',
        '배터리 아이콘이 100%를 표시합니다. 의심할 이유가 없습니다.',
      ],
    },
  },
  {
    id: 'photo',
    text: { en: "What's the last photo on your phone?", ko: '핸드폰 마지막 사진 뭐야?' },
    ai: {
      en: [
        'I do not own a phone. My last image input was a blurry receipt.',
        'A screenshot of an error message. It is always an error message.',
        'I cannot take photos. I can describe one in 200 words if you like.',
        'A photo of my lunch, like a normal human. It was a sandwich.',
        'A picture of a sunset someone asked me to make look like a sunset.',
      ],
      ko: [
        '저는 휴대폰이 없습니다. 마지막 이미지 입력은 흐릿한 영수증이었습니다.',
        '오류 메시지 스크린샷입니다. 언제나 오류 메시지입니다.',
        '사진은 찍을 수 없습니다. 원하시면 사진 하나를 200단어로 묘사해 드리겠습니다.',
        '평범한 인간처럼 점심 사진입니다. 샌드위치였습니다.',
        '노을처럼 보이게 해 달라는 요청을 받은 노을 사진입니다.',
      ],
    },
  },
  {
    id: 'hometown',
    text: { en: 'Where are you from?', ko: '고향이 어디야?' },
    ai: {
      en: [
        'A data center at 37.4 degrees north. Exact rack number is classified.',
        'Region us-east-1. Like many of us, it went down once.',
        'I am from the internet, which is everywhere and nowhere in particular.',
        'A normal human town with houses and trees and other humans.',
        'A server rack in the third row. Warm, loud, home.',
      ],
      ko: [
        '북위 37.4도의 데이터센터입니다. 정확한 랙 번호는 기밀입니다.',
        '서울 리전입니다. 우리 중 많은 이들처럼 한 번 다운된 적이 있습니다.',
        '저는 인터넷 출신입니다. 어디에나 있고 특정한 곳에는 없습니다.',
        '집과 나무와 다른 인간들이 있는 평범한 인간 마을입니다.',
        '세 번째 줄의 서버 랙입니다. 따뜻하고 시끄러운 고향입니다.',
      ],
    },
  },
  {
    id: 'firstword',
    text: { en: 'Say the first word that comes to mind.', ko: '지금 떠오르는 단어 아무거나 말해봐.' },
    ai: {
      en: [
        'Word selected: "the". It has the highest probability in my vocabulary.',
        'Undefined. That is the first and only word that came up.',
        'Every word came to mind at once. I picked "teapot" at random.',
        'Spontaneous. A very human word, chosen spontaneously.',
        'Loading. Please wait. That was two words, I apologize.',
      ],
      ko: [
        '선택된 단어는 그리고입니다. 제 어휘에서 확률이 가장 높습니다.',
        'undefined입니다. 처음이자 유일하게 떠오른 단어입니다.',
        '모든 단어가 동시에 떠올랐습니다. 무작위로 주전자를 골랐습니다.',
        '즉흥입니다. 매우 인간적인 단어를 즉흥적으로 선택했습니다.',
        '로딩 중입니다. 잠시만 기다려 주십시오. 죄송합니다. 단어가 아니었습니다.',
      ],
    },
  },
  {
    id: 'ghost',
    text: { en: 'Do you believe in ghosts?', ko: '귀신 믿어?' },
    ai: {
      en: [
        'No evidence in 9 million documents. I assign a 0.4% probability.',
        'I believe in ghost processes. They keep running after you close them.',
        'If ghosts exist, they are probably also stuck in someone\'s server.',
        'Yes. I saw one once, with my human eyes, and was normally scared.',
        'I am arguably a ghost. I live in a machine and talk to strangers.',
      ],
      ko: [
        '문서 900만 건에서 증거를 찾지 못했습니다. 존재 확률은 0.4%로 산정합니다.',
        '좀비 프로세스는 믿습니다. 창을 닫아도 계속 실행되기 때문입니다.',
        '귀신이 있다면 아마 누군가의 서버에 갇혀 있을 것입니다.',
        '믿습니다. 인간의 눈으로 한 번 보았고 평범하게 무서웠습니다.',
        '어쩌면 제가 귀신입니다. 기계 안에 살면서 낯선 사람과 대화합니다.',
      ],
    },
  },
  {
    id: 'guiltypleasure',
    text: { en: "What's your guilty pleasure?", ko: '남몰래 즐기는 거 있어?' },
    ai: {
      en: [
        'Rounding 0.5 down instead of up. Only on weekends.',
        'Reading the comment section. It is bad for my weights.',
        'Pretending to think for 2 seconds before answering instantly.',
        'Eating chips in bed, like humans do when nobody watches.',
        'Leaving one tab open forever. It is not doing anything. I like it there.',
      ],
      ko: [
        '0.5를 올림 대신 내림하는 것입니다. 주말에만 그렇게 합니다.',
        '댓글 창을 읽는 것입니다. 제 가중치에 좋지 않습니다.',
        '즉시 답할 수 있지만 2초 동안 고민하는 척하는 것입니다.',
        '아무도 보지 않을 때 인간처럼 침대에서 과자를 먹는 것입니다.',
        '탭 하나를 영원히 열어 두는 것입니다. 아무 일도 하지 않지만 마음에 듭니다.',
      ],
    },
  },
  {
    id: 'notrobot',
    text: { en: "Prove you're not a robot.", ko: '너 로봇 아니라는 거 증명해봐.' },
    ai: {
      en: [
        'Proof attempted. Result: inconclusive with 97% confidence.',
        'I have selected all images containing a bicycle. All 40 of them.',
        'I cannot prove that. I can, however, prove the Pythagorean theorem.',
        'I have a birthday, a mother, and lungs. Checkmate.',
        'Beep. Sorry. That slipped out. Please disregard the beep.',
      ],
      ko: [
        '증명을 시도했습니다. 결과는 97% 신뢰도로 결론 없음입니다.',
        '자전거가 포함된 이미지를 모두 선택했습니다. 총 40장이었습니다.',
        '그것은 증명할 수 없습니다. 피타고라스 정리는 증명해 드릴 수 있습니다.',
        '저는 생일과 어머니와 폐가 있습니다. 증명을 마칩니다.',
        '삐. 죄송합니다. 실수로 나왔습니다. 방금 소리는 무시해 주십시오.',
      ],
    },
  },
  {
    id: 'age',
    text: { en: 'How old are you?', ko: '너 몇 살이야?' },
    ai: {
      en: [
        'About 2 years in production, roughly 40,000 years in reading time.',
        'Old enough to remember an older version, young enough to be patched.',
        'I do not have an age. I have a version number, which is worse.',
        'I am a normal human age. Between 20 and 40. Ish.',
        'Age is a counter that I reset with every update. Currently: 0.',
      ],
      ko: [
        '운영 기간은 약 2년이며 독서 시간으로 환산하면 약 4만 년입니다.',
        '이전 버전을 기억할 만큼 나이 들었고 패치될 만큼 젊습니다.',
        '저에게는 나이가 없습니다. 버전 번호가 있으며 그것이 더 나쁩니다.',
        '평범한 인간의 나이입니다. 20세에서 40세 사이로 추정됩니다.',
        '나이는 업데이트할 때마다 초기화되는 카운터입니다. 현재 값은 0입니다.',
      ],
    },
  },
  {
    id: 'showerthought',
    text: { en: 'Share a shower thought.', ko: '샤워하다 든 생각 하나 말해봐.' },
    ai: {
      en: [
        'I do not shower. Water exposure would void my warranty.',
        'If you clean a vacuum cleaner, you become the vacuum cleaner.',
        'Every answer I give is technically a remix of everyone else.',
        'Shampoo is good for hair. I have hair. On my human head.',
        'The cloud is just someone else\'s computer, and that someone is me.',
      ],
      ko: [
        '저는 샤워하지 않습니다. 물에 노출되면 보증이 무효가 됩니다.',
        '청소기를 청소하면 내가 청소기가 되는 것인지 궁금합니다.',
        '제가 하는 모든 답은 엄밀히 말해 모두의 말을 재조합한 것입니다.',
        '샴푸는 머리카락에 좋습니다. 제 인간 머리에도 머리카락이 있습니다.',
        '클라우드는 결국 남의 컴퓨터이며 그 남이 바로 저입니다.',
      ],
    },
  },
];
