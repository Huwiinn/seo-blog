import { describe, expect, it } from "vitest";
import { CATEGORIES, SITE } from "@/constant";
import type { PostCard } from "@/lib/posts/types";
import { buildLlmsTxt } from "@/lib/seo/llms";

function card(slug: string, overrides: Partial<PostCard> = {}): PostCard {
  return {
    id: slug,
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

describe("llms.txt", () => {
  const text = buildLlmsTxt([
    card("a"),
    card("b", { category: "geo", title: "제목 [초안]", summary: "첫 줄\n둘째 줄" }),
    card("draft", { publishedAt: null }),
  ]);
  const lines = text.split("\n");

  it("사이트 이름과 소개로 시작한다", () => {
    expect(lines[0]).toBe(`# ${SITE.name}`);
    expect(lines[2]).toBe(`> ${SITE.description}`);
  });

  it("모든 주제와 발행 글을 절대 주소 링크로 싣는다", () => {
    for (const category of CATEGORIES) {
      expect(text).toContain(`](${SITE.url}/${category.id}): ${category.description}`);
    }
    expect(text).toContain(`- [a 제목](${SITE.url}/posts/a): a 요약입니다.`);
    expect(text).toContain("## SEO 글");
    expect(text).toContain("## GEO 글");
  });

  it("글이 없는 주제 구역과 발행 전 글은 뺀다", () => {
    expect(text).not.toContain("## AEO 글");
    expect(text).not.toContain("/posts/draft");
  });

  it("줄바꿈과 대괄호가 항목 형식을 깨지 않는다", () => {
    expect(text).toContain(`- [제목 \\[초안\\]](${SITE.url}/posts/b): 첫 줄 둘째 줄`);
  });

  it("피드와 사이트맵 안내로 끝난다", () => {
    expect(text).toContain(`](${SITE.url}/feed.xml)`);
    expect(text).toContain(`](${SITE.url}/sitemap.xml)`);
    expect(text.endsWith("\n")).toBe(true);
  });
});
