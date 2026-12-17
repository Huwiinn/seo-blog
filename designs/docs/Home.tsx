import Link from "next/link";
import { Accordion } from "@/components/motion/Accordion";
import { PostDate } from "@/components/post/PostDate";
import { CATEGORIES, getCategory, SITE } from "@/constant";
import {
  HOME_FAQ,
  HOME_GLOSSARY,
  HOME_GUIDES,
  HOME_HEADLINE,
  HOME_PRINCIPLES,
} from "@/constant/home";
import { groupByCategory, lastUpdated, pickPosts, readFirstPosts } from "../data";
import type { HomeProps } from "../types";

const RECENT_COUNT = 8;

/**
 * 홈은 사이트 전체로 들어가는 허브다. 제목 계층(H1 › H2 › H3)마다 글·주제 링크를 두어
 * 검색엔진과 독자가 홈에서 모든 주제로 한 번에 내려갈 수 있게 한다.
 *
 * 배치 (위 → 아래)
 *  1. 개요: 사이트 이름 + 주제어(H1)·소개·현황 숫자·주 버튼(Dot Expand Button)
 *  2. 주제별로 읽기: 주제 카드 — Hover lift
 *  3. 상황별로 골라 읽기: 독자의 문제에서 출발하는 읽기 안내
 *  4. 먼저 읽으면 좋은 글: 추천 글 카드 — Hover lift
 *  5. 최근 업데이트 목록
 *  6. 핵심 용어 정리 (정의 목록)
 *  7. 글 구성 원칙
 *  8. 자주 묻는 질문 — Accordion
 *  옆: 접히는 사이드바(Retracting Sidebar), 모바일 메뉴(Hamburger Button)
 */
export function Home({ links, site }: HomeProps) {
  const updated = lastUpdated(site);
  const featured = readFirstPosts(site);
  const guides = HOME_GUIDES.map((guide) => ({
    ...guide,
    posts: pickPosts(site, guide.slugs),
  })).filter((guide) => guide.posts.length > 0);
  const glossary = HOME_GLOSSARY.map((entry) => {
    const post = entry.slug ? pickPosts(site, [entry.slug])[0] : undefined;
    const category = entry.category ? getCategory(entry.category) : undefined;
    const link = post
      ? { href: links.post(post.slug), label: post.title }
      : category
        ? { href: links.category(category.id), label: `${category.label} · ${category.name} 글 모음` }
        : null;
    return { ...entry, link };
  });

  return (
    <div className="docs-page">
      <header className="docs-hero">
        <h1 className="docs-title">
          <span className="docs-title__brand">{SITE.name}</span> {HOME_HEADLINE}
        </h1>
        <p className="docs-lead">{SITE.description}</p>
        <dl className="docs-stats">
          <div>
            <dt>발행 글</dt>
            <dd>{site.posts.length}편</dd>
          </div>
          <div>
            <dt>주제</dt>
            <dd>{CATEGORIES.length}개</dd>
          </div>
          {updated && (
            <div>
              <dt>마지막 업데이트</dt>
              <dd>
                <PostDate value={updated} />
              </dd>
            </div>
          )}
        </dl>
        <p className="docs-hero__cta">
          <Link className="btn-dot" href={links.posts}>
            <span className="btn-dot__dot" aria-hidden="true" />
            전체 글 보기
          </Link>
          {guides.length > 0 && (
            <a className="docs-hero__sub" href="#docs-guides-title">
              상황에 맞는 글부터 찾기
            </a>
          )}
        </p>
      </header>

      <section className="docs-block" aria-labelledby="docs-topics-title">
        <h2 id="docs-topics-title" className="docs-h2">
          주제별로 읽기
        </h2>
        <div className="docs-cards">
          {groupByCategory(site).map(({ category, posts }) => (
            <article key={category.id} className="docs-card hover-lift" data-cat={category.id}>
              <span className="docs-card__badge" aria-hidden="true">
                {category.label}
              </span>
              <h3 className="docs-card__title">
                <Link href={links.category(category.id)} className="docs-stretch">
                  {category.label} · {category.name}
                </Link>
              </h3>
              <p className="docs-card__desc">{category.description}</p>
              <p className="docs-card__count">글 {posts.length}편</p>
            </article>
          ))}
        </div>
      </section>

      {guides.length > 0 && (
        <section className="docs-block" aria-labelledby="docs-guides-title">
          <h2 id="docs-guides-title" className="docs-h2">
            상황별로 골라 읽기
          </h2>
          <p className="docs-block__lead">
            지금 겪는 문제에서 출발해 보세요. 상황마다 읽을 글을 골라 두었습니다.
          </p>
          <ul className="docs-guides">
            {guides.map((guide) => (
              <li key={guide.id} className="docs-guide">
                <h3 className="docs-guide__title">{guide.title}</h3>
                <p className="docs-guide__desc">{guide.description}</p>
                <ul className="docs-guide__links">
                  {guide.posts.map((post) => (
                    <li key={post.id}>
                      <Link href={links.post(post.slug)}>{post.title}</Link>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </section>
      )}

      {featured.length > 0 && (
        <section className="docs-block" aria-labelledby="docs-featured-title">
          <h2 id="docs-featured-title" className="docs-h2">
            먼저 읽으면 좋은 글
          </h2>
          <div className="docs-cards">
            {featured.map((post) => (
              <article
                key={post.id}
                className="docs-card docs-card--post hover-lift"
                data-cat={post.category}
              >
                <span className="docs-badge">{getCategory(post.category).label}</span>
                <h3 className="docs-card__title">
                  <Link href={links.post(post.slug)} className="docs-stretch">
                    {post.title}
                  </Link>
                </h3>
                <p className="docs-card__desc">{post.summary}</p>
                <p className="docs-card__meta">읽는 시간 {post.readingMinutes}분</p>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="docs-block" aria-labelledby="docs-updates-title">
        <h2 id="docs-updates-title" className="docs-h2">
          최근 업데이트
        </h2>
        {site.posts.length === 0 ? (
          <p className="docs-empty">아직 발행한 글이 없습니다.</p>
        ) : (
          <>
            <ul className="docs-updates">
              {site.posts.slice(0, RECENT_COUNT).map((post) => (
                <li key={post.id} data-cat={post.category}>
                  <Link href={links.post(post.slug)}>{post.title}</Link>
                  <span className="docs-badge">{getCategory(post.category).label}</span>
                  <PostDate value={post.modifiedAt ?? post.publishedAt} />
                </li>
              ))}
            </ul>
            {site.posts.length > RECENT_COUNT && (
              <p className="docs-more">
                <Link href={links.posts}>전체 글 {site.posts.length}편 보기</Link>
              </p>
            )}
          </>
        )}
      </section>

      <section className="docs-block" aria-labelledby="docs-terms-title">
        <h2 id="docs-terms-title" className="docs-h2">
          SEO·GEO·AEO 핵심 용어
        </h2>
        <dl className="docs-terms">
          {glossary.map((entry) => (
            <div key={entry.term}>
              <dt>
                {entry.term}
                <span>{entry.name}</span>
              </dt>
              <dd>
                <p>{entry.definition}</p>
                {entry.link && (
                  <p className="docs-terms__more">
                    관련 글: <Link href={entry.link.href}>{entry.link.label}</Link>
                  </p>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="docs-block" aria-labelledby="docs-principles-title">
        <h2 id="docs-principles-title" className="docs-h2">
          이 블로그의 글 구성
        </h2>
        <ul className="docs-principles">
          {HOME_PRINCIPLES.map((item) => (
            <li key={item.title}>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="docs-block" aria-labelledby="docs-faq-title">
        <h2 id="docs-faq-title" className="docs-h2">
          자주 묻는 질문
        </h2>
        <Accordion items={HOME_FAQ} name="docs-faq" />
      </section>
    </div>
  );
}
