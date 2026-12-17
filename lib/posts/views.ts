import "server-only";

import fs from "node:fs";
import { VIEWS_FILE, type ViewsFile } from "@/lib/analytics/views-file";

let cached: Record<string, number> | null = null;

function load(): Record<string, number> {
  if (cached) return cached;
  try {
    const file = JSON.parse(
      fs.readFileSync(/* turbopackIgnore: true */ VIEWS_FILE, "utf8"),
    ) as ViewsFile;
    cached = file.views ?? {};
  } catch {
    // 파일이 없으면(GA4 미설정·가져오기 실패·로컬 개발) 조회수를 표시하지 않는다.
    cached = {};
  }
  return cached;
}

/** 글의 GA4 누적 조회수. 기록이 없으면 undefined(화면에 표시하지 않음). */
export function getViewCount(slug: string): number | undefined {
  return load()[slug] || undefined;
}
