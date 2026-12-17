import { CATEGORIES, getCategory } from "../../constant/categories";
import { absoluteUrl, SITE } from "../../constant/site";
import { contentBodyText, countWords, truncateText } from "../content/text";
import { toKstIso } from "../format";
import type { PostArticle, PostCard } from "../posts/types";
import { extractFaq } from "./analyze";
import { resolvePostMeta } from "./meta";
import { SEO_RULES } from "./rules";

export type JsonLd = Record<string, unknown>;

function author(): JsonLd {
  return { "@type": SITE.author.type, name: SITE.author.name, url: SITE.author.url };
}

/**
 * 사이트·운영 주체를 가리키는 고정 식별자. 페이지마다 같은 @id를 쓰면
 * 검색엔진이 홈의 WebSite·Organization과 각 글의 publisher를 같은 대상으로 묶는다.
 */
const WEBSITE_ID = `${SITE.url}/#website`;
const ORGANIZATION_ID = `${SITE.url}/#organization`;
const LANGUAGE = "ko-KR";

function publisher(): JsonLd {
  return { "@type": "Organization", "@id": ORGANIZATION_ID, name: SITE.name, url: SITE.url };
}

function websiteRef(): JsonLd {
  return { "@type": "WebSite", "@id": WEBSITE_ID, name: SITE.name, url: SITE.url };
}

export interface Crumb {
  name: string;
  path: string;
}

export function breadcrumbJsonLd(crumbs: Crumb[]): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  };
}

export function postCrumbs(post: Pick<PostArticle, "category" | "title" | "slug">): Crumb[] {
  const category = getCategory(post.category);
  return [
    { name: "홈", path: "/" },
    { name: category.label, path: `/${category.id}` },
    { name: post.title, path: `/posts/${post.slug}` },
  ];
}

export function websiteJsonLd(): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: SITE.name,
    url: SITE.url,
    description: SITE.description,
    inLanguage: LANGUAGE,
    publisher: publisher(),
  };
}

/** 글 목록을 순서 있는 목록으로 표현한다 (홈·주제·전체 글 페이지 공용). */
export function postItemList(posts: Pick<PostCard, "slug" | "title">[], limit = 50): JsonLd {
  return {
    "@type": "ItemList",
    numberOfItems: Math.min(posts.length, limit),
    itemListElement: posts.slice(0, limit).map((post, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: absoluteUrl(`/posts/${post.slug}`),
      name: post.title,
    })),
  };
}

function latestModified(posts: Pick<PostCard, "modifiedAt" | "publishedAt">[]): string | null {
  const times = posts
    .map((post) => post.modifiedAt ?? post.publishedAt)
    .filter((value): value is string => Boolean(value))
    .map((value) => new Date(value).getTime());
  return times.length > 0 ? toKstIso(Math.max(...times)) : null;
}

export interface FaqPair {
  question: string;
  answer: string;
}

function faqEntities(pairs: readonly FaqPair[]): JsonLd[] {
  return pairs.map((pair) => ({
    "@type": "Question",
    name: pair.question,
    acceptedAnswer: { "@type": "Answer", text: pair.answer },
  }));
}

/**
 * 홈 구조화 데이터. 한 그래프 안에서 운영 주체 → 사이트 → 홈 페이지 → 글 목록·FAQ를 잇는다.
 *  - Organization: 사이트를 운영하는 주체
 *  - WebSite: 사이트 이름과 대표 주소
 *  - CollectionPage: 홈이 다루는 주제(about)와 최신 글 목록(mainEntity)
 *  - FAQPage: 화면에 보이는 자주 묻는 질문
 */
export function homeJsonLd(input: {
  posts: PostCard[];
  faq: readonly FaqPair[];
  /** 목록에 실을 최신 글 수 */
  listLimit?: number;
}): JsonLd {
  const image = absoluteUrl(SITE.ogImage.path);
  const modified = latestModified(input.posts);
  const page: JsonLd = {
    "@type": "CollectionPage",
    "@id": `${SITE.url}/#webpage`,
    url: SITE.url,
    name: SITE.title,
    description: SITE.description,
    inLanguage: LANGUAGE,
    isPartOf: { "@id": WEBSITE_ID },
    about: CATEGORIES.map((category) => ({
      "@type": "Thing",
      name: category.name,
      alternateName: category.label,
      url: absoluteUrl(`/${category.id}`),
    })),
    primaryImageOfPage: {
      "@type": "ImageObject",
      url: image,
      width: SITE.ogImage.width,
      height: SITE.ogImage.height,
    },
  };
  if (modified) page.dateModified = modified;
  if (input.posts.length > 0) page.mainEntity = postItemList(input.posts, input.listLimit ?? 10);

  const graph: JsonLd[] = [
    {
      "@type": "Organization",
      "@id": ORGANIZATION_ID,
      name: SITE.name,
      url: SITE.url,
      description: SITE.description,
      image,
    },
    {
      "@type": "WebSite",
      "@id": WEBSITE_ID,
      name: SITE.name,
      url: SITE.url,
      description: SITE.description,
      inLanguage: LANGUAGE,
      publisher: { "@id": ORGANIZATION_ID },
    },
    page,
  ];
  if (input.faq.length > 0) {
    graph.push({
      "@type": "FAQPage",
      "@id": `${SITE.url}/#faq`,
      isPartOf: { "@id": `${SITE.url}/#webpage` },
      inLanguage: LANGUAGE,
      mainEntity: faqEntities(input.faq),
    });
  }
  return { "@context": "https://schema.org", "@graph": graph };
}

/** 주제·전체 글 목록 페이지: 어떤 글을 모은 페이지인지 알려 준다. */
export function collectionJsonLd(input: {
  path: string;
  name: string;
  description: string;
  posts: PostCard[];
}): JsonLd {
  const url = absoluteUrl(input.path);
  const modified = latestModified(input.posts);
  const data: JsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${url}#webpage`,
    url,
    name: input.name,
    description: input.description,
    inLanguage: LANGUAGE,
    isPartOf: websiteRef(),
  };
  if (modified) data.dateModified = modified;
  if (input.posts.length > 0) data.mainEntity = postItemList(input.posts);
  return data;
}

export function blogPostingJsonLd(post: PostArticle): JsonLd {
  const meta = resolvePostMeta(post);
  const category = getCategory(post.category);
  const image = post.cover ? absoluteUrl(post.cover.src) : absoluteUrl(SITE.ogImage.path);
  const data: JsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    mainEntityOfPage: { "@type": "WebPage", "@id": meta.url },
    url: meta.url,
    headline: truncateText(post.title, SEO_RULES.headline.maxChars),
    description: meta.description,
    image: [image],
    author: author(),
    publisher: publisher(),
    isPartOf: websiteRef(),
    articleSection: category.label,
    inLanguage: LANGUAGE,
    wordCount: countWords(contentBodyText(post.content)),
  };
  if (post.summary) data.abstract = post.summary;
  if (post.tags.length > 0) data.keywords = post.tags.join(", ");
  if (post.publishedAt) data.datePublished = toKstIso(post.publishedAt);
  const modified = post.modifiedAt ?? post.publishedAt;
  if (modified) data.dateModified = toKstIso(modified);
  return data;
}

/** FAQ로 표시한 섹션이 있을 때만 만든다. */
export function faqJsonLd(post: PostArticle): JsonLd | null {
  const pairs = extractFaq(post.content);
  if (pairs.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqEntities(pairs),
  };
}

export function postJsonLd(post: PostArticle): JsonLd[] {
  const faq = faqJsonLd(post);
  return [blogPostingJsonLd(post), breadcrumbJsonLd(postCrumbs(post)), ...(faq ? [faq] : [])];
}

/**
 * <script type="application/ld+json">에 넣을 문자열.
 * "<"를 유니코드 이스케이프로 바꿔 </script> 주입을 막는다.
 */
export function serializeJsonLd(data: JsonLd | JsonLd[]): string {
  const escapedLessThan = "\\" + "u003c";
  return JSON.stringify(data).replace(/</g, escapedLessThan);
}
