import { describe, expect, it } from "vitest";
import { MIN_SCORE, pickRelated, relatedScore } from "@/lib/posts/related";
import type { PostCard } from "@/lib/posts/types";

function card(slug: string, overrides: Partial<PostCard> = {}): PostCard {
  return {
    id: slug,
    slug,
    category: "seo",
    title: slug,
    summary: "",
    tags: [],
    cover: null,
    featured: false,
    publishedAt: "2026-11-01T00:00:00.000Z",
    modifiedAt: null,
    readingMinutes: 3,
    ...overrides,
  };
}

describe("관련 글 고르기", () => {
  const geo = card("what-is-geo", {
    category: "geo",
    title: "GEO란 무엇인가: 생성형 AI가 인용하는 글의 조건",
    tags: ["GEO", "생성형 AI", "AI 검색"],
  });
  const crawlers = card("ai-crawlers", {
    category: "geo",
    title: "AI 크롤러와 robots.txt: 무엇을 허용하고 무엇을 막을까",
    tags: ["AI 크롤러", "robots.txt", "GEO"],
  });
  const robots = card("robots-sitemap", {
    category: "seo",
    title: "robots.txt와 sitemap.xml을 함께 설계해야 하는 이유",
    tags: ["크롤링", "색인", "사이트맵"],
  });
  const aeo = card("what-is-aeo", {
    category: "aeo",
    title: "AEO란 무엇인가: 답변 엔진에 선택되는 글 구조",
    tags: ["AEO", "추천 스니펫"],
  });
  const dev = card("code-slop", {
    category: "dev",
    title: "코드 슬롭 막는 법",
    tags: ["코드 품질", "린트 규칙"],
  });
  const ux = card("typography", {
    category: "ux-ui",
    title: "읽기 좋은 본문 타이포그래피",
    tags: ["가독성"],
  });
  // 최신순: 관련 없는 글이 가장 최근
  const all = [dev, ux, geo, crawlers, robots, aeo];

  it("같은 주제 > 같은 묶음 > 무관한 주제 순으로 점수가 매겨진다", () => {
    expect(relatedScore(geo, crawlers)).toBeGreaterThan(relatedScore(geo, aeo));
    expect(relatedScore(geo, aeo)).toBeGreaterThanOrEqual(MIN_SCORE);
    expect(relatedScore(geo, dev)).toBeLessThan(MIN_SCORE);
  });

  it("관련 없는 최신 글로 자리를 채우지 않는다", () => {
    const picked = pickRelated(geo, all, 5).map((post) => post.slug);
    expect(picked).toEqual(["ai-crawlers", "what-is-aeo", "robots-sitemap"]);
    expect(picked).not.toContain("code-slop");
    expect(picked).not.toContain("typography");
  });

  it("주제가 달라도 같은 낱말을 다루는 글을 앞에 둔다", () => {
    const picked = pickRelated(crawlers, all, 5).map((post) => post.slug);
    expect(picked[0]).toBe("what-is-geo");
    expect(picked[1]).toBe("robots-sitemap");
  });

  it("자기 자신은 빼고, 개수 제한을 지킨다", () => {
    expect(pickRelated(geo, all, 1)).toHaveLength(1);
    expect(pickRelated(geo, all).map((post) => post.slug)).not.toContain("what-is-geo");
    expect(pickRelated(dev, [dev])).toEqual([]);
  });
});
