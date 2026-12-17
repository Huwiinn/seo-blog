import type { CategoryId } from "./categories";

/**
 * 홈 화면 문구. 여기만 고치면 화면과 구조화 데이터(JSON-LD)에 함께 반영된다.
 */

/** 홈 H1의 주제어 줄. 사이트 이름(SITE.name)은 그 위에 작게 붙는다. */
export const HOME_HEADLINE = "SEO·GEO·AEO·UX/UI 실무 노트";

/**
 * 자주 묻는 질문. 아코디언으로 표시하고 FAQPage 구조화 데이터로도 내보낸다.
 * 답변은 화면에 보이는 문장 그대로 쓴다(구조화 데이터는 보이는 내용과 같아야 한다).
 */
export const HOME_FAQ = [
  {
    question: "SEO, GEO, AEO는 어떻게 다른가요?",
    answer:
      "SEO는 검색 결과에 노출되는 것, AEO는 답변 영역에 선택되는 것, GEO는 생성형 AI의 답변에 인용되는 것을 목표로 합니다. 세 가지는 서로를 대체하지 않고 같은 글 위에 차례로 쌓입니다.",
  },
  {
    question: "어떤 글부터 읽으면 좋나요?",
    answer:
      "검색 의도를 다룬 SEO 글에서 시작해 AEO, GEO 순서로 읽으면 흐름이 이어집니다. 주제를 고르면 해당 주제의 글만 모아 볼 수 있습니다.",
  },
  {
    question: "UX·UI는 왜 함께 다루나요?",
    answer:
      "검색으로 들어온 방문이 성과로 이어지려면 도착한 페이지가 빠르고 읽기 쉬워야 하기 때문입니다. 로딩 속도, 가독성, 정보 구조처럼 검색 이후의 경험을 다룹니다.",
  },
  {
    question: "누구를 위한 글인가요?",
    answer:
      "콘텐츠를 직접 쓰고 운영하는 마케터, 기획자, 개발자를 위한 글입니다. 개념 설명에 그치지 않고 바로 적용할 수 있는 방법과 점검 순서를 함께 적습니다.",
  },
  {
    question: "새 글은 어떻게 받아 볼 수 있나요?",
    answer:
      "RSS 리더에 이 블로그의 피드 주소(/feed.xml)를 등록하면 새 글이 올라올 때마다 받아 볼 수 있습니다.",
  },
] as const;

/**
 * "먼저 읽으면 좋은 글"을 늘어놓는 주제 순서. FAQ의 읽는 순서 안내(SEO → AEO → GEO)와 맞춘다.
 * 여기에 없는 주제는 뒤에 붙는다.
 */
export const HOME_READING_ORDER: readonly CategoryId[] = ["seo", "aeo", "geo", "ux-ui", "dev"];

/** 홈 상단에서 번갈아 보여 주는 주제어 */
export const HOME_TOPICS = [
  { id: "seo", label: "SEO" },
  { id: "geo", label: "GEO" },
  { id: "aeo", label: "AEO" },
  { id: "ux-ui", label: "UX·UI" },
] as const;

/**
 * 상황별 읽기 안내. 독자가 지금 겪는 문제(검색 의도)에서 출발해 관련 글로 보낸다.
 * slugs에는 글 주소를 적는다. 발행되지 않은 글은 화면에서 빠지고,
 * 연결할 글이 하나도 없는 항목은 통째로 숨긴다.
 */
export const HOME_GUIDES = [
  {
    id: "indexing",
    title: "검색 결과에 글이 나오지 않을 때",
    description: "크롤링과 색인 설정부터 확인하고, 글이 검색 의도에 맞는지 점검합니다.",
    slugs: ["robots-txt-and-sitemap", "search-intent-basics"],
  },
  {
    id: "ai-citation",
    title: "AI 답변에 내 글이 인용되길 바랄 때",
    description: "생성형 AI가 근거로 삼는 글의 조건과 AI 크롤러 허용 범위를 정리합니다.",
    slugs: ["what-is-geo", "ai-crawlers-robots-txt"],
  },
  {
    id: "direct-answer",
    title: "질문에 바로 답하는 글을 쓰고 싶을 때",
    description: "제목 바로 아래 첫 문단에서 답하는 구조와 검색어를 질문형 제목으로 바꾸는 방법을 다룹니다.",
    slugs: ["what-is-aeo", "question-headings"],
  },
  {
    id: "page-experience",
    title: "페이지가 느리거나 읽기 불편할 때",
    description: "로딩·반응성·시각적 안정성 지표를 읽는 법과 본문이 편하게 읽히는 글자 설정을 다룹니다.",
    slugs: ["core-web-vitals-for-ux", "readable-typography"],
  },
  {
    id: "ui-motion",
    title: "AI에 UI 모션을 정확히 요청하고 싶을 때",
    description: "모션의 이름을 알면 긴 설명 없이 한 줄로 요청할 수 있습니다.",
    slugs: ["ui-motion-guide-index", "ui-motion-dictionary", "button-motion-terms"],
  },
  {
    id: "agent-code-quality",
    title: "AI 에이전트가 쓴 코드의 품질이 걱정될 때",
    description: "지시문에 기대지 않고 린트 규칙과 검사로 품질을 지키는 장치를 소개합니다.",
    slugs: ["ai-code-slop-prevention", "ai-agent-pr-quality-at-scale"],
  },
] as const;

export interface GlossaryEntry {
  term: string;
  /** 용어 아래에 작게 붙는 풀이(우리말 이름이나 원어) */
  name: string;
  definition: string;
  /** 관련 글 주소. 발행되어 있을 때만 링크가 붙는다. */
  slug?: string;
  /** 글 하나 대신 주제 전체로 이을 때 */
  category?: CategoryId;
}

/**
 * 핵심 용어. 정의는 한두 문장으로 쓰고, 관련 글(slug)이나 주제(category)로 잇는다.
 * 같은 글을 두 용어에 걸지 않는다.
 */
export const HOME_GLOSSARY: readonly GlossaryEntry[] = [
  {
    term: "SEO",
    name: "검색엔진 최적화",
    definition:
      "검색엔진이 페이지를 찾아 이해하고 검색 결과에 보여 주도록 사이트와 콘텐츠를 다듬는 일입니다.",
    category: "seo",
  },
  {
    term: "AEO",
    name: "답변 엔진 최적화",
    definition:
      "질문의 답이 추천 스니펫이나 음성·AI 답변에 그대로 실리도록 글 구조를 짜는 일입니다.",
    slug: "what-is-aeo",
  },
  {
    term: "GEO",
    name: "생성형 엔진 최적화",
    definition: "생성형 AI가 답변을 만들 때 내 글을 근거로 인용하도록 조건을 갖추는 일입니다.",
    slug: "what-is-geo",
  },
  {
    term: "검색 의도",
    name: "Search Intent",
    definition:
      "사용자가 검색어를 입력할 때 실제로 얻으려는 것입니다. 키워드를 고르기 전에 어떤 의도에 답할지 정합니다.",
    slug: "search-intent-basics",
  },
  {
    term: "Core Web Vitals",
    name: "코어 웹 바이탈",
    definition:
      "구글이 실제 사용자 경험을 재는 핵심 지표 세 가지입니다. 로딩(LCP), 반응성(INP), 시각적 안정성(CLS)을 봅니다.",
    slug: "core-web-vitals-for-ux",
  },
];

/** 이 블로그의 글이 공통으로 지키는 구성. 글 화면에서 실제로 확인할 수 있는 것만 적는다. */
export const HOME_PRINCIPLES = [
  {
    title: "핵심 요약이 먼저",
    description: "글마다 두세 문장의 핵심 요약을 본문 앞에 둡니다. 요약만 읽어도 결론을 알 수 있습니다.",
  },
  {
    title: "건너뛰지 않는 제목 계층",
    description: "제목(H1)은 글에 하나만 두고 H2, H3를 순서대로 씁니다. 제목만 훑어봐도 흐름이 보입니다.",
  },
  {
    title: "발행일과 업데이트 날짜 표시",
    description: "발행 뒤에 글을 고치면 발행일 옆에 업데이트 날짜를 함께 적습니다. 어느 시점의 정보인지 바로 확인할 수 있습니다.",
  },
] as const;
