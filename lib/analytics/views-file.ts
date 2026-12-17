import path from "node:path";

/**
 * 빌드 전에 GA4에서 받아 둔 조회수 파일. 빌드할 때마다 새로 만들므로 git에는 올리지 않는다.
 * { fetchedAt: ISO 시각, views: { [slug]: 조회수 } }
 */
export interface ViewsFile {
  fetchedAt: string;
  views: Record<string, number>;
}

export const VIEWS_FILE = path.resolve(
  /* turbopackIgnore: true */ process.cwd(),
  "data/views.json",
);
