import { JsonLd } from "@/components/seo/JsonLd";
import { SITE } from "@/constant";
import { HOME_FAQ } from "@/constant/home";
import theme from "@/designs/active";
import { siteLinks } from "@/designs/links";
import { HomeView } from "@/designs/views";
import { getSiteData } from "@/lib/posts/queries";
import { homeJsonLd } from "@/lib/seo/jsonld";
import { pageMetadata } from "@/metadata/staticMetadata";

export const metadata = pageMetadata({
  title: SITE.title,
  absoluteTitle: true,
  description: SITE.description,
  path: "/",
});

export default function HomePage() {
  const site = getSiteData();
  return (
    <>
      <JsonLd data={homeJsonLd({ posts: site.posts, faq: HOME_FAQ })} />
      <HomeView theme={theme} links={siteLinks} site={site} />
    </>
  );
}
