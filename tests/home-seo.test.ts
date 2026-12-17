import { describe, expect, it } from "vitest";
import { CATEGORIES, SITE } from "@/constant";
import {
  HOME_FAQ,
  HOME_GLOSSARY,
  HOME_GUIDES,
  HOME_HEADLINE,
  HOME_PRINCIPLES,
} from "@/constant/home";
import { lastUpdated, pickPosts, readFirstPosts } from "@/designs/data";
import type { PostCard } from "@/lib/posts/types";
import { collectionJsonLd, homeJsonLd, postItemList } from "@/lib/seo/jsonld";
import { estimateTextWidth } from "@/lib/seo/measure";
import { SEO_RULES } from "@/lib/seo/rules";

function card(slug: string, overrides: Partial<PostCard> = {}): PostCard {
  return {
    id: `id-${slug}`,
    slug,
    category: "seo",
    title: `${slug} 제목`,
    summary: `${slug} 요약입니다.`,
    tags: [],
    cover: null,
    featured: false,
    publishedAt: "2026-11-01T00:00:00.000Z",
    modifiedAt: null,
    readingMinutes: 3,
    ...overrides,
  };
}

type Node = Record<string, unknown>;
const graphOf = (data: Node) => data["@graph"] as Node[];
const byType = (data: Node, type: string) => graphOf(data).find((node) => node["@type"] === type)!;

describe("홈 구조화 데이터", () => {
  const posts = [
    card("a", { modifiedAt: "2026-11-20T03:00:00.000Z" }),
    card("b"),
    card("c", { category: "geo" }),
  ];
  const data = homeJsonLd({ posts, faq: HOME_FAQ, listLimit: 2 });

  it("운영 주체 → 사이트 → 홈 페이지 → FAQ가 @id로 이어진다", () => {
    expect(graphOf(data).map((node) => node["@type"])).toEqual([
      "Organization",
      "WebSite",
      "CollectionPage",
      "FAQPage",
    ]);
    const org = byType(data, "Organization");
    const site = byType(data, "WebSite");
    const page = byType(data, "CollectionPage");
    const faq = byType(data, "FAQPage");
    expect(site.publisher).toEqual({ "@id": org["@id"] });
    expect(page.isPartOf).toEqual({ "@id": site["@id"] });
    expect(faq.isPartOf).toEqual({ "@id": page["@id"] });
    expect(site.url).toBe(SITE.url);
    expect(page.url).toBe(SITE.url);
  });

  it("홈 페이지는 모든 주제와 최신 글 목록, 가장 최근 수정일을 담는다", () => {
    const page = byType(data, "CollectionPage");
    expect((page.about as Node[]).map((item) => item.alternateName)).toEqual(
      CATEGORIES.map((category) => category.label),
    );
    const list = page.mainEntity as Node;
    expect(list["@type"]).toBe("ItemList");
    expect(list.numberOfItems).toBe(2);
    expect(list.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, url: `${SITE.url}/posts/a`, name: "a 제목" },
      { "@type": "ListItem", position: 2, url: `${SITE.url}/posts/b`, name: "b 제목" },
    ]);
    expect(page.dateModified).toBe("2026-11-20T12:00:00+09:00");
  });

  it("FAQ는 화면 문구와 같은 질문·답변을 그대로 싣는다", () => {
    const entities = byType(data, "FAQPage").mainEntity as Node[];
    expect(entities).toHaveLength(HOME_FAQ.length);
    expect(entities[0]).toEqual({
      "@type": "Question",
      name: HOME_FAQ[0].question,
      acceptedAnswer: { "@type": "Answer", text: HOME_FAQ[0].answer },
    });
  });

  it("글과 FAQ가 없으면 해당 항목을 빼고도 유효한 그래프를 만든다", () => {
    const empty = homeJsonLd({ posts: [], faq: [] });
    expect(graphOf(empty).map((node) => node["@type"])).toEqual([
      "Organization",
      "WebSite",
      "CollectionPage",
    ]);
    const page = byType(empty, "CollectionPage");
    expect(page.mainEntity).toBeUndefined();
    expect(page.dateModified).toBeUndefined();
  });
});

describe("목록 페이지 구조화 데이터", () => {
  it("주제 페이지는 자신의 주소와 글 목록을 가진 CollectionPage", () => {
    const data = collectionJsonLd({
      path: "/seo",
      name: "SEO · 검색엔진 최적화",
      description: "설명",
      posts: [card("a"), card("b")],
    });
    expect(data).toMatchObject({
      "@type": "CollectionPage",
      "@id": `${SITE.url}/seo#webpage`,
      url: `${SITE.url}/seo`,
      name: "SEO · 검색엔진 최적화",
      isPartOf: { "@type": "WebSite", "@id": `${SITE.url}/#website` },
    });
    expect((data.mainEntity as Node).numberOfItems).toBe(2);
  });

  it("글 목록은 정한 개수까지만 싣는다", () => {
    const many = Array.from({ length: 60 }, (_, index) => card(`p${index}`));
    const list = postItemList(many);
    expect(list.numberOfItems).toBe(50);
    expect(list.itemListElement).toHaveLength(50);
  });
});

describe("홈 문구 설정", () => {
  it("H1 주제어 줄은 사이트가 다루는 핵심 주제를 담는다", () => {
    for (const keyword of ["SEO", "GEO", "AEO", "UX/UI"]) {
      expect(HOME_HEADLINE).toContain(keyword);
    }
    expect(HOME_HEADLINE).not.toContain(SITE.name);
  });

  it("상황별 안내는 id가 겹치지 않고 글을 하나 이상 가리킨다", () => {
    const ids = HOME_GUIDES.map((guide) => guide.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const guide of HOME_GUIDES) {
      expect(guide.slugs.length).toBeGreaterThan(0);
      expect(guide.title.length).toBeLessThanOrEqual(44);
    }
  });

  it("문구는 줄표 없이 합니다체 문장으로 끝난다", () => {
    const sentences = [
      ...HOME_FAQ.map((item) => item.answer),
      ...HOME_GUIDES.map((item) => item.description),
      ...HOME_GLOSSARY.map((item) => item.definition),
      ...HOME_PRINCIPLES.map((item) => item.description),
    ];
    for (const text of sentences) {
      expect(text).not.toContain("—");
      expect(text).toMatch(/(니다|세요)\.$/);
    }
  });
});

describe("홈 데이터 고르기", () => {
  const site = { posts: [card("a"), card("b", { modifiedAt: "2026-12-01T00:00:00.000Z" })] };

  it("주소 순서대로 고르고 발행되지 않은 주소는 건너뛴다", () => {
    expect(pickPosts(site, ["b", "missing", "a"]).map((post) => post.slug)).toEqual(["b", "a"]);
    expect(pickPosts(site, ["missing"])).toEqual([]);
  });

  it("마지막 업데이트는 수정일과 발행일 중 가장 늦은 날", () => {
    expect(lastUpdated(site)).toBe("2026-12-01T00:00:00.000Z");
    expect(lastUpdated({ posts: [] })).toBeNull();
  });
});

describe("핵심 용어", () => {
  it("용어마다 연결 대상이 하나씩 있고 서로 겹치지 않는다", () => {
    const targets = HOME_GLOSSARY.map((entry) => entry.slug ?? `category:${entry.category}`);
    expect(targets).not.toContain("category:undefined");
    expect(new Set(targets).size).toBe(targets.length);
  });
});

describe("검색 결과에 보이는 제목과 설명 길이", () => {
  const { titleFontPx, titleMaxPx, descriptionFontPx, descriptionMaxPx, descriptionMinPx } =
    SEO_RULES.serp;
  const titleWidth = (text: string) => estimateTextWidth(text, titleFontPx);
  const descriptionWidth = (text: string) => estimateTextWidth(text, descriptionFontPx);

  it("홈 제목과 설명이 잘리지 않는다", () => {
    expect(titleWidth(SITE.title)).toBeLessThanOrEqual(titleMaxPx);
    expect(descriptionWidth(SITE.description)).toBeLessThanOrEqual(descriptionMaxPx);
    expect(descriptionWidth(SITE.description)).toBeGreaterThanOrEqual(descriptionMinPx);
  });

  it("주제 페이지 제목과 설명이 잘리지 않는다", () => {
    for (const category of CATEGORIES) {
      expect(titleWidth(`${category.label} · ${category.name} | ${SITE.name}`)).toBeLessThanOrEqual(
        titleMaxPx,
      );
      expect(descriptionWidth(category.description)).toBeLessThanOrEqual(descriptionMaxPx);
      expect(descriptionWidth(category.description)).toBeGreaterThanOrEqual(descriptionMinPx);
    }
  });
});

describe("먼저 읽으면 좋은 글", () => {
  it("추천 글만, 읽는 주제 순서대로 싣는다", () => {
    const site = {
      posts: [
        card("geo-new", { category: "geo", featured: true }),
        card("plain"),
        card("ux", { category: "ux-ui", featured: true }),
        card("aeo", { category: "aeo", featured: true }),
        card("seo", { category: "seo", featured: true }),
        card("dev", { category: "dev", featured: true }),
      ],
    };
    expect(readFirstPosts(site).map((post) => post.slug)).toEqual(["seo", "aeo", "geo-new", "ux"]);
    expect(readFirstPosts({ posts: [card("plain")] })).toEqual([]);
  });
});
