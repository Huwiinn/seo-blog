import { getCategory } from "../../constant/categories";
import type { PostCard } from "./types";

/**
 * 관련 글 고르기. 글 아래 "함께 읽으면 좋은 글"에 쓴다.
 *
 * 점수
 *  - 같은 주제 10점
 *  - 주제는 다르지만 같은 묶음(예: SEO·GEO·AEO는 모두 "검색") 5점
 *  - 겹치는 태그 하나당 3점
 *  - 제목·태그에 함께 나오는 낱말 하나당 1점 (최대 4점)
 *
 * MIN_SCORE 미만인 글은 싣지 않는다. 관련 없는 최신 글로 자리를 채우면
 * 독자에게도 검색엔진에도 의미 없는 링크가 되기 때문이다.
 */
const SAME_CATEGORY = 10;
const SAME_GROUP = 5;
const SHARED_TAG = 3;
const SHARED_WORD_MAX = 4;
export const MIN_SCORE = 3;

type Scorable = Pick<PostCard, "category" | "title" | "tags">;

function words(post: Scorable): Set<string> {
  const text = `${post.title} ${post.tags.join(" ")}`.toLowerCase();
  return new Set((text.match(/[\p{L}\p{N}]+/gu) ?? []).filter((word) => word.length >= 2));
}

export function relatedScore(post: Scorable, other: Scorable): number {
  let score = 0;
  if (other.category === post.category) score += SAME_CATEGORY;
  else if (getCategory(other.category).group === getCategory(post.category).group) score += SAME_GROUP;

  const tags = new Set(post.tags.map((tag) => tag.toLowerCase()));
  score += other.tags.filter((tag) => tags.has(tag.toLowerCase())).length * SHARED_TAG;

  const mine = words(post);
  let shared = 0;
  for (const word of words(other)) if (mine.has(word)) shared += 1;
  return score + Math.min(shared, SHARED_WORD_MAX);
}

/** 관련도가 높은 순, 같으면 원래 순서(최신순)대로. */
export function pickRelated<T extends Scorable & { id: string }>(post: T, all: T[], limit = 3): T[] {
  return all
    .filter((item) => item.id !== post.id)
    .map((item, index) => ({ item, index, score: relatedScore(post, item) }))
    .filter((entry) => entry.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map((entry) => entry.item);
}
