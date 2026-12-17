import { getPublishedPosts } from "@/lib/posts/queries";
import { buildLlmsTxt } from "@/lib/seo/llms";

/** 빌드 때 한 번 만들어 정적 파일로 배포한다. 글을 발행하면 다음 빌드에서 자동으로 갱신된다. */
export const dynamic = "force-static";

export function GET() {
  return new Response(buildLlmsTxt(getPublishedPosts()), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
