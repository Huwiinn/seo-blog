import { JsonLd } from "@/components/seo/JsonLd";
import { SITE } from "@/constant";
import theme from "@/designs/active";
import { siteLinks } from "@/designs/links";
import { ListingView } from "@/designs/views";
import { getSiteData } from "@/lib/posts/queries";
import { breadcrumbJsonLd, collectionJsonLd } from "@/lib/seo/jsonld";
import { pageMetadata } from "@/metadata/staticMetadata";

const DESCRIPTION = `${SITE.name}의 SEO, GEO, AEO, UX/UI 글을 최신순으로 모았습니다.`;

export const metadata = pageMetadata({
  title: "전체 글",
  description: DESCRIPTION,
  path: "/posts",
});

export default function PostsPage() {
  const site = getSiteData();
  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "홈", path: "/" },
            { name: "전체 글", path: "/posts" },
          ]),
          collectionJsonLd({
            path: "/posts",
            name: "전체 글",
            description: DESCRIPTION,
            posts: site.posts,
          }),
        ]}
      />
      <ListingView theme={theme} links={siteLinks} site={site} />
    </>
  );
}
