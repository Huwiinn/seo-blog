/**
 * GA4에서 글별 누적 조회수를 받아 data/views.json에 쓴다 (npm run build 전에 자동 실행).
 *
 * 어떤 경우에도 빌드를 멈추지 않는다.
 *  - 환경변수가 없으면 건너뛴다(로컬 개발·GA4 미설정).
 *  - 구글 API가 실패하면 경고만 남기고, 이전 파일이 있으면 그대로 둔다.
 *
 * 로컬에서 확인: .env.local에 GA4_PROPERTY_ID·GA4_SERVICE_ACCOUNT를 넣고 `npm run views:fetch`
 */
import fs from "node:fs";
import path from "node:path";
import { SITE } from "../constant/site";
import { fetchPostViews, ga4Config, siteHosts } from "../lib/analytics/ga4";
import { VIEWS_FILE, type ViewsFile } from "../lib/analytics/views-file";

for (const file of [".env.local", ".env"]) {
  if (fs.existsSync(file)) process.loadEnvFile(file);
}

async function main() {
  const config = ga4Config();
  if (!config) {
    console.log(
      "[views] GA4_PROPERTY_ID·GA4_SERVICE_ACCOUNT가 없어 조회수를 건너뜁니다.",
    );
    return;
  }

  const views = await fetchPostViews(config, siteHosts(SITE.url));
  const data: ViewsFile = { fetchedAt: new Date().toISOString(), views };
  fs.mkdirSync(path.dirname(VIEWS_FILE), { recursive: true });
  fs.writeFileSync(VIEWS_FILE, `${JSON.stringify(data, null, 2)}\n`);

  const total = Object.values(views).reduce((sum, n) => sum + n, 0);
  console.log(
    `[views] GA4 조회수를 받았습니다: 글 ${Object.keys(views).length}개, 합계 ${total.toLocaleString("ko-KR")}회`,
  );
}

main().catch((error: unknown) => {
  console.warn(
    "[views] GA4 조회수를 받지 못했습니다. 조회수 없이 빌드를 계속합니다.",
    error instanceof Error ? error.message : error,
  );
});
