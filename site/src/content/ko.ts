import { en } from "./en";
import { translateLinks, translateMedia } from "./translate";
import type { SiteContent } from "./types";

// Korean. English is the original: when a fact changes in en.ts, change it here
// too. The rules in CONTENT.md about what to claim apply in every language.

const [echo, autoapply, gymTracker] = en.projects;

export const ko: SiteContent = {
  lang: "ko",

  meta: {
    title: "Eunjun Ko",
    description:
      "맥길 대학교 소프트웨어 공학과(코업) 1학년 Eunjun Ko의 포트폴리오입니다.",
    about:
      "한국, 중국, 캐나다에서 자란 이야기와 경력, 학력, 축구를 소개합니다.",
    projects:
      "ECHØ, Internship AutoApply, Gym Tracker를 왜 만들었고 어떻게 작동하는지, 무엇이 어려웠는지 소개합니다.",
    goals:
      "몬트리올 질 빌뇌브 서킷 한 바퀴에 담은 올해의 목표입니다. 직접 운전해 볼 수도 있습니다.",
    shareImageAlt: "해 질 녘 산골짜기의 한옥과 Hi, I'm EJ.라는 문구",
  },

  nav: {
    label: "주 메뉴",
    home: "홈",
    languages: "다른 언어",
    resume: "이력서",
    links: [
      { label: "프로젝트", href: "/projects" },
      { label: "소개", href: "/about" },
      { label: "목표", href: "/goals" },
      { label: "연락처", href: "/#contact" },
    ],
  },

  home: {
    heading: "안녕하세요, EJ입니다.",
    intro: "맥길 대학교 소프트웨어 공학과(코업) 1학년 Eunjun Ko입니다.",
    status: "2027년 여름 인턴십을 찾고 있습니다.",
    notice:
      "아직 만들고 있는 사이트라서 빠지거나 틀린 정보가 있을 수 있습니다.",
    story: {
      seeProjects: "프로젝트 보기",
      seeProject: "자세히 보기",
      learn: "실제로 쓸 것을 만들 때 가장 많이 배웁니다",
      journey: {
        text: "고등학교를 세 군데 다니면서 여러 번 처음부터 다시 시작해야 했고, 그 덕분에 새로운 곳에 빨리 적응하는 법을 배웠습니다.",
        link: "소개 더 보기",
      },
      soccer: {
        heading: "좋은 수비는 경기를 이깁니다",
        text: "어릴 때부터 대회에 나가는 팀에서 센터백으로 뛰면서 뒤에서 팀을 이끄는 법을 배웠습니다.",
      },
      goals: {
        heading: "한 바퀴가 1년입니다",
        label: "몬트리올 질 빌뇌브 서킷",
        text: "깃발 하나하나가 제 목표이고, 날짜에 맞춰 트랙 위에 꽂혀 있습니다.",
        link: "목표 보기",
      },
      contact: "함께 만들어 봐요",
    },
  },

  scene: {
    label: "풍경",
    korea: "한국",
    canada: "캐나다",
    replayGate: "대문 다시 열기",
  },

  projectList: { heading: "프로젝트" },

  projectPage: {
    back: "모든 프로젝트",
    caveat: "참고해 주세요",
    builtWith: "사용한 기술",
    next: "다음 프로젝트",
  },

  projects: [
    {
      ...echo,
      pitch: {
        headline: "노트북이 손의 움직임을 듣습니다",
        label: "ECHØ, McGill CodeJam 16 Human First 부문 우승",
        text: "ECHØ는 카메라나 추가 장비 없이 평범한 노트북을 손동작을 읽는 소나로 바꿉니다. 네 명이 36시간 만에 만들었습니다.",
        shape: "hand",
      },
      summary:
        "노트북이 손의 움직임을 듣습니다. ECHØ는 카메라나 추가 장비 없이 평범한 노트북을 손동작을 읽는 소나로 바꿉니다.",
      date: "2026년 11월",
      result:
        "2026년 11월 McGill CodeJam 16 Human First 트랙 우승. 네 명이 한 팀으로 36시간 만에 만들었습니다.",
      media: translateMedia(echo.media, [
        {
          alt: "하얀 점으로 그린 꽃과 Your laptop can hear your hands.라는 문구가 있는 ECHØ 웹사이트",
          caption: "ECHØ 웹사이트",
        },
        {
          alt: "침대에 누운 환자가 손동작으로 간병인의 휴대폰에 신호를 보내는 3D 장면",
          caption: "Care: 버튼에 손이 닿지 않아도 도움을 요청합니다.",
        },
        {
          alt: "차단된 사이트가 떠 있는 노트북 앞에서 손동작을 하는 3D 장면",
          caption: "Lock: 차단된 사이트가 마치 접속 장애처럼 보입니다.",
        },
        {
          alt: "노트북 옆에서 팔을 긁는 사람과 Hands down for a moment.라는 메시지가 나오는 3D 장면",
          caption: "Habit: 긁는 것을 멈추도록 부드럽게 알려 줍니다.",
        },
      ]),
      sections: [
        {
          heading: "작동 방식",
          text: "스피커가 대부분의 성인에게는 들리지 않는 20kHz 소리를 냅니다. 손이 움직이면 메아리의 음높이가 달라지고, 브라우저에서 돌아가는 작은 신경망이 그 변화를 1초에 약 12번씩 손동작으로 읽어 냅니다. 소리는 저장하지 않습니다.",
        },
        {
          heading: "세 가지 앱",
          items: [
            "Care: 호출 버튼에 손이 닿지 않는 환자가 손동작으로 간병인에게 신호를 보냅니다.",
            "Lock: 부모가 비밀 손동작을 순서대로 입력할 때까지 차단된 사이트를 접속 장애처럼 보이게 하는 크롬 확장 프로그램입니다.",
            "Habit: 긁는 동작을 알아차리고, 타자 치는 동작은 무시하며, 부드럽게 알려 줍니다.",
          ],
        },
        {
          heading: "제가 한 일",
          text: "긁는 동작을 감지하는 기능을 만들고 학습시켰습니다. 3D 장면을 포함한 웹사이트 작업에도 참여했고, 어떤 앱을 만들지, 무엇을 시연할지, 테스트를 어떻게 제시간에 끝낼지 팀이 정하는 과정을 도왔습니다.",
        },
        {
          heading: "어려웠던 점",
          text: "주변 소음 때문에 모델의 정확도가 떨어졌습니다. 신뢰도 기준값을 조정하고 방에 맞춰 다시 보정해서 해결했습니다.",
        },
        {
          heading: "숫자로 보기",
          items: [
            "실시간 테스트에서 손동작 50번 중 48번 인식(96%), 보정을 마친 시연용 노트북 기준",
            "실시간 테스트에서 긁는 동작 15번 중 14번 감지",
            "5명에게서 모은 녹음 202개",
            "파라미터 약 32,000개, 128KB",
          ],
        },
        {
          heading: "팀",
          text: "Ian Wilson, Yahya Hallani, Michael Lulic, Eunjun Ko",
        },
        {
          heading: "일한 방식",
          text: "네 사람이 하나의 GitHub 보드를 함께 쓰면서 AI 코딩 에이전트 다섯 개를 이끌었습니다.",
        },
      ],
      caveat:
        "의료 기기가 아니라 개념 증명입니다. 처음 보는 사람의 손동작은 훨씬 잘 인식하지 못합니다.",
      links: translateLinks(echo.links, ["사이트 보기", "코드"]),
    },
    {
      ...autoapply,
      pitch: {
        headline: "클릭 한 번으로 채우는 지원서",
        label: "Internship AutoApply, 2026년 12월",
        text: "브라우저에만 저장된 프로필로 입사 지원서를 채워 주는 무료 크롬 확장 프로그램입니다.",
        shape: "form",
      },
      summary:
        "브라우저에만 저장된 프로필로 입사 지원서를 클릭 한 번에 채워 주는 무료 크롬 확장 프로그램입니다.",
      date: "2026년 12월",
      media: translateMedia(autoapply.media, [
        {
          alt: "연습용 지원서 위에 떠 있는 확장 프로그램 창. Fill this page를 한 번 누르면 양식이 채워지고, 27개 항목 중 23개를 채웠으며 4개는 직접 입력, 2개는 확인이 필요하다고 표시됩니다.",
          caption:
            "가상의 지원자로 연습용 양식을 채우는 모습입니다. 실제 속도입니다.",
        },
      ]),
      sections: [
        {
          heading: "만든 이유",
          text: "인턴십에 지원하면서 같은 정보를 계속 다시 입력하는 데 지쳤습니다.",
        },
        {
          heading: "작동 방식",
          text: "페이지를 훑어 각 칸이 무엇을 묻는지 파악하고, 저장된 프로필과 맞춘 뒤, “Filled 18 of 22 fields”(22개 중 18개 입력)처럼 아직 확인할 것을 알려 줍니다.",
        },
        {
          heading: "가장 중요한 선택",
          text: "AI가 필요한 일이 아니어서 AI 호출 대신 규칙을 썼습니다. 덕분에 무료이고, 결과를 예측할 수 있고, 개인 정보도 지켜집니다.",
        },
        {
          heading: "결정은 사용자가 합니다",
          text: "확실하지 않은 항목은 확인하도록 표시하고, 이미 있는 답은 절대 덮어쓰지 않으며, 제출 버튼도 절대 누르지 않습니다.",
        },
        {
          heading: "어려웠던 점",
          text: "Workday 양식에는 느린 검색형 드롭다운과, 코드로 넣은 값을 되돌리는 칸이 있습니다. 확장 프로그램은 실제 타자 입력을 흉내 내고, 목록이 뜰 때까지 기다린 다음, 값이 제대로 남았는지 하나씩 확인합니다.",
        },
        {
          heading: "기억에 남는 버그",
          text: "09/2026 대신 09/2009를 입력한 적이 있습니다. 월과 연도를 한꺼번에 인식하는 것이 원인이었고, 둘을 따로 처리해서 고쳤습니다.",
        },
        {
          heading: "가장 뿌듯했던 순간",
          text: "처음으로 한 페이지 전체를 혼자서 다 채웠을 때입니다.",
        },
        {
          heading: "테스트",
          text: "영어와 프랑스어로 된 로컬 연습용 양식에서 60개가 넘는 종단 간(E2E) 테스트를 돌립니다.",
        },
        {
          heading: "만든 방법",
          text: "Claude Code를 코딩 도우미로 쓰면서, 검토와 디버깅을 맡는 맞춤 에이전트도 활용했습니다.",
        },
      ],
      builtWith: [
        "TypeScript",
        "크롬 확장 프로그램(Manifest V3)",
        "Vite",
        "Playwright",
      ],
      links: translateLinks(autoapply.links, ["코드와 설치 방법"]),
    },
    {
      ...gymTracker,
      pitch: {
        headline: "한 주의 운동이 쌓이는 것을 보세요",
        label: "Gym Tracker, 제 첫 개인 프로젝트",
        text: "루틴을 만들고, 세트를 기록하고, 한 주의 운동이 쌓이는 것을 볼 수 있는 운동 기록 앱입니다. 2026년 9월에 시작해 지금도 만들고 있습니다.",
        shape: "dumbbell",
      },
      summary:
        "루틴을 만들고, 세트를 기록하고, 한 주의 운동이 쌓이는 것을 볼 수 있는 운동 기록 앱입니다.",
      date: "2026년 9월에 시작해 지금도 만들고 있습니다. 제 첫 개인 프로젝트입니다.",
      media: translateMedia(gymTracker.media, [
        {
          alt: "한 주의 대시보드. 운동 3회, 볼륨 1,480kg, 90분과 최근 운동 목록이 보입니다.",
          caption: "새 웹 버전의 대시보드입니다. 예시 운동 기록을 넣었습니다.",
        },
        {
          alt: "6세트 중 3세트를 체크한 Pull Day 운동. 세트마다 횟수와 무게가 따로 있습니다.",
          caption: "웹 버전에서 세트를 하나씩 체크하는 화면입니다.",
        },
      ]),
      sections: [
        {
          heading: "만든 이유",
          text: "쓰던 운동 앱들이 불편해서, 제가 실제로 운동하는 방식에 맞춘 앱을 갖고 싶었습니다.",
        },
        {
          heading: "작동 방식",
          text: "루틴을 만들고, 그 루틴으로 운동을 시작하고, 세트를 하나씩 체크하면 한 주의 운동 횟수와 볼륨, 시간을 볼 수 있습니다.",
        },
        {
          heading: "지금 상태",
          text: "로컬 Streamlit 버전은 실제 운동을 기록합니다. 지금은 FastAPI와 Next.js로 풀스택 웹 앱으로 다시 만들고 있습니다. 웹 버전에서는 아직 루틴을 만들고 운동을 시작하는 것까지만 되고, 끝낸 운동은 저장되지 않습니다.",
        },
        {
          heading: "어려웠던 점",
          text: "운동을 여러 세트와 조인하면 운동 시간이 두 번 이상 더해질 수 있었습니다. 운동과 세트를 따로 합산한 뒤, 손으로 계산한 값과 비교해 확인했습니다.",
        },
        {
          heading: "내부 구조",
          text: "테이블 다섯 개로 된 SQLite 데이터베이스, 같은 운동이 두 번 저장되지 않게 하는 장치, 시간대와 서머타임까지 처리하는 주간 합계로 이루어져 있습니다.",
        },
        {
          heading: "테스트",
          text: "무게 단위 변환과 주간 리포트를 포함해 pytest 테스트가 30개 넘게 있습니다.",
        },
      ],
      links: translateLinks(gymTracker.links, ["코드"]),
    },
  ],

  aboutPage: {
    heading: "소개",
    experience: "경력",
    education: "학력",
    soccer: "축구",
    languages: "언어",
    tools: "도구",
  },

  about: {
    resume: { label: "이력서 (PDF, 영어)", href: "/Eunjun-Ko-resume.pdf" },
    bio: "저는 한국에서 자랐고 세 나라에서 살아 봤습니다. 고등학교를 세 군데 다니면서 여러 번 처음부터 다시 시작해야 했고, 그 덕분에 새로운 곳에 빨리 적응하는 법을 배웠습니다. 소프트웨어는 파이썬을 잘해서 시작했고, AI 때문에 계속하고 있습니다. 기술이 가장 빠르게 움직이는 곳에서 사람들의 삶을 더 편하게 해 주는 도구를 만들고 싶습니다.",
    building:
      "어릴 때부터 무언가를 만드는 것을 좋아했습니다. 몇 시간씩 붙잡고 있던 레고와 퍼즐에서 시작해 지금은 소프트웨어를 만듭니다.",
    soccer:
      "어릴 때부터 대회에 나가는 팀에서 센터백으로 뛰면서 뒤에서 팀을 이끄는 법을 배웠습니다. 좋은 공격은 골을 넣지만, 좋은 수비는 경기를 이깁니다. 토트넘을 응원합니다.",
    saying: {
      label: "어릴 때부터 듣고 자란 말",
      text: "가는 말이 고와야 오는 말이 곱다.",
    },
    experience: [
      {
        when: "2026년 9월~현재",
        role: "소프트웨어 및 제어",
        organisation: "McGill Formula Electric",
        what: "MATLAB/Simulink로 토크 벡터링 제어기를 다시 만들고 IPG CarMaker에서 테스트합니다. STM32 기반 CAN 노드의 C++ 펌웨어를 검토하고, MoTeC으로 차량 데이터를 분석합니다.",
      },
      {
        when: "2026년 5월~6월",
        role: "한국어 QA 테스터",
        organisation: "Altagram",
        what: "다른 언어를 맡은 테스터 10여 명과 함께 출시 전 게임의 플레이 버그와 한국어 번역 오류를 찾았습니다.",
      },
      {
        when: "2026년 1월~6월",
        role: "수학·과학 과외 교사",
        organisation: "Tutorax",
        what: "세젭(CEGEP) 학생과 고등학생을 온라인에서 일대일로 가르쳤습니다.",
      },
    ],
    education: [
      {
        school: "맥길 대학교",
        programme: "공학 학사, 소프트웨어 공학(코업)",
        when: "2026년 8월~2029년 12월",
      },
      {
        school: "마리아노폴리스 칼리지",
        programme: "순수·응용과학 우등 과정(Honours)",
        when: "2024년 8월~2026년 5월",
        note: "성적 우수자 명단(Dean's List)",
      },
    ],
    languages: [
      { name: "한국어", level: "모국어" },
      { name: "영어", level: "원어민 수준" },
      { name: "프랑스어", level: "업무 가능" },
      { name: "중국어", level: "초급" },
    ],
    tools: en.about.tools,
  },

  journey: {
    heading: "세 나라, 하나의 지도",
    stops: [
      {
        place: "korea",
        country: "한국",
        city: "성남",
        when: "태어나서 4학년까지",
        placeholder: {
          story: "한국 이야기",
          photos: ["한국 사진 1", "한국 사진 2"],
        },
      },
      {
        place: "china",
        country: "중국",
        city: "충칭",
        when: "4학년부터 6학년까지",
        placeholder: {
          story: "중국 이야기",
          photos: ["중국 사진 1", "중국 사진 2"],
        },
      },
      {
        place: "canada",
        country: "캐나다",
        city: "몬트리올",
        when: "중·고등학교, 세젭(마리아노폴리스), 대학교(맥길)",
        placeholder: {
          story: "캐나다 이야기",
          photos: ["캐나다 사진 1", "캐나다 사진 2"],
        },
      },
    ],
  },

  goalsPage: {
    heading: "목표",
    intro:
      "몬트리올 질 빌뇌브 서킷 한 바퀴가 1년입니다. 자동차는 오늘 날짜에 있고, 깃발 하나하나가 목표입니다.",
    lap: "{year}년 한 바퀴",
    oneDayToStart: "출발까지 1일",
    daysToStart: "출발까지 {count}일",
    progress: "목표 {total}개 중 {done}개 달성",
    film: {
      watch: "한 바퀴 보기",
      label: "레이스 시뮬레이터로 찍은 서킷 한 바퀴",
      pause: "일시정지",
      play: "재생",
      failed:
        "이 기기에서는 영상을 재생할 수 없어요. 지도와 목록은 그대로 볼 수 있어요.",
    },
    nextGoal: "다음 목표: {goal}",
    noMoreGoals: "이제 결승선까지",
    years: "연도",
    done: "달성",
    private: "비공개, 이 컴퓨터에서만 보임",
    examples:
      "예시 목표입니다. 진짜 목표로 바꾸기 전까지 이 페이지는 공개되지 않습니다.",
    race: {
      drive: "직접 운전하기",
      exit: "지도로 돌아가기",
      loading: "트랙 준비 중: {percent}%",
      failed:
        "이 기기에서는 레이스를 시작할 수 없어요. 지도와 목록은 그대로 볼 수 있어요.",
      again: "다시 달리기",
      camera: "카메라",
      cameras: {
        chase: "뒤에서",
        onboard: "운전석",
        trackside: "트랙 옆",
        cinema: "중계 화면",
      },
      car: "차",
      cars: { mfe: "MFE 26", f1: "F1 스타일" },
      assists: {
        on: "주행 보조: 켜짐",
        off: "주행 보조: 꺼짐",
        about:
          "주행 보조는 코너 앞에서 브레이크를 밟고 핸들 조작을 도와줘요. 끄면 모두 직접 해야 해요.",
      },
      rain: "비",
      sound: "소리",
      full: "전체 화면",
      keys: "방향키나 WASD로 운전하고, 스페이스로 브레이크, C로 카메라 전환, Esc로 나가요.",
      touch:
        "차는 저절로 속도를 내요. 버튼으로 방향을 잡고 브레이크를 밟으세요.",
      left: "왼쪽",
      right: "오른쪽",
      brake: "브레이크",
      place: "6대 중 {place}위",
      speed: "{speed} km/h",
      go: "출발!",
      result: "6대 중 {place}위, 기록은 {time}이에요.",
      credits: [
        {
          before: "레이스: 서킷 데이터 출처",
          link: {
            label: "TUM racetrack database",
            href: "https://github.com/TUMFTM/racetrack-database",
          },
        },
        {
          before: "나무 제작",
          link: {
            label: "EZ-Tree",
            href: "https://github.com/dgreenheck/ez-tree",
          },
        },
      ],
      notice: "Formula 1과 관련이 없습니다.",
    },
    mapCredit: {
      before: "지도 데이터 ©",
      link: {
        label: "OpenStreetMap 기여자",
        href: en.goalsPage.mapCredit.link.href,
      },
    },
  },

  shootout: {
    open: "페널티킥 차기",
    aim: "찰 곳을 고르세요. 기회는 {count}번입니다.",
    goal: "골!",
    saved: "막혔어요!",
    score: "{shots}번 중 {goals}골",
    result: "경기 끝! {shots}번 중 {goals}골을 넣었습니다.",
    again: "다시 하기",
    spots: [
      "왼쪽 위",
      "가운데 위",
      "오른쪽 위",
      "왼쪽 아래",
      "가운데 아래",
      "오른쪽 아래",
    ],
  },

  contact: {
    heading: "연락처",
    links: en.contact.links,
  },

  notFound: {
    heading: "페이지를 찾을 수 없습니다",
    text: "없는 페이지이거나 주소가 바뀌었습니다.",
    links: [
      { label: "홈으로 가기", href: "/" },
      { label: "프로젝트 보기", href: "/projects" },
    ],
  },
};
