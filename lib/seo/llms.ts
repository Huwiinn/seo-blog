import { CATEGORIES, SITE, absoluteUrl } from "@/constant";
import type { PostCard } from "@/lib/posts/types";
import { FEED_PATH } from "./rss";

/**
 * llms.txt: AI 도구가 사이트를 읽을 때 참고하는 안내 파일 (https://llmstxt.org 형식).
 *   # 사이트 이름
 *   > 한두 문장 소개
 *   ## 구역
 *   - [제목](주소): 설명
 * 사람이 읽는 페이지가 아니므로 sitemap에는 싣지 않는다.
 */
export const LLMS_PATH = "/llms.txt";

/** 한 줄 항목이 깨지지 않도록 줄바꿈을 지우고 대괄호를 이스케이프한다. */
function inline(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function linkText(value: string): string {
  return inline(value).replace(/([\[\]])/g, "\\$1");
}

function item(title: string, path: string, description?: string): string {
  const note = description ? inline(description) : "";
  return `- [${linkText(title)}](${absoluteUrl(path)})${note ? `: ${note}` : ""}`;
}

export function buildLlmsTxt(posts: PostCard[]): string {
  const published = posts.filter((post) => post.publishedAt && post.slug);
  const blocks: string[] = [
    `# ${SITE.name}`,
    `> ${inline(SITE.description)}`,
    [
      "## 주제",
      "",
      ...CATEGORIES.map((category) =>
        item(`${category.label} · ${category.name}`, `/${category.id}`, category.description),
      ),
    ].join("\n"),
  ];

  for (const category of CATEGORIES) {
    const list = published.filter((post) => post.category === category.id);
    if (list.length === 0) continue;
    blocks.push(
      [
        `## ${category.label} 글`,
        "",
        ...list.map((post) => item(post.title, `/posts/${post.slug}`, post.summary)),
      ].join("\n"),
    );
  }

  blocks.push(
    [
      "## 더 보기",
      "",
      item("전체 글", "/posts", "발행한 모든 글을 최신순으로 모은 목록입니다."),
      item("RSS 피드", FEED_PATH, "새 글과 수정한 글을 받아 볼 수 있는 피드입니다."),
      item("사이트맵", "/sitemap.xml", "색인 대상인 전체 주소 목록입니다."),
    ].join("\n"),
  );

  return `${blocks.join("\n\n")}\n`;
}
