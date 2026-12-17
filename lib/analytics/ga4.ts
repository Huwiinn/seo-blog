import { createSign } from "node:crypto";

/**
 * GA4 Data API로 글별 누적 조회수를 가져온다. 빌드 전 스크립트(scripts/fetch-views.ts)에서만 쓴다.
 *
 * 인증은 서비스 계정 JSON 키로 한다. 구글 SDK(grpc 포함)를 들이지 않으려고
 * OAuth JWT 교환을 node:crypto로 직접 처리한다.
 *
 * 환경변수
 *   GA4_PROPERTY_ID       GA4 속성 ID (숫자, 예: 123456789)
 *   GA4_SERVICE_ACCOUNT   서비스 계정 키 JSON 원문 또는 그 base64
 */
export interface ServiceAccount {
  client_email: string;
  private_key: string;
  token_uri?: string;
}

export interface Ga4Config {
  propertyId: string;
  account: ServiceAccount;
}

const SCOPE = "https://www.googleapis.com/auth/analytics.readonly";
const DEFAULT_TOKEN_URI = "https://oauth2.googleapis.com/token";
/** GA4 Data API가 받는 가장 이른 날짜. 누적 조회수이므로 처음부터 센다. */
const START_DATE = "2015-08-14";

export function parseServiceAccount(raw: string): ServiceAccount {
  const text = raw.trim().startsWith("{")
    ? raw
    : Buffer.from(raw.trim(), "base64").toString("utf8");
  const json = JSON.parse(text) as Partial<ServiceAccount>;
  if (!json.client_email || !json.private_key) {
    throw new Error(
      "GA4_SERVICE_ACCOUNT에 client_email·private_key가 없습니다.",
    );
  }
  return {
    client_email: json.client_email,
    // 환경변수에 한 줄로 넣으면 줄바꿈이 \n 문자로 남는 경우가 있다.
    private_key: json.private_key.replace(/\\n/g, "\n"),
    token_uri: json.token_uri,
  };
}

/** 환경변수가 둘 다 있으면 설정을, 하나라도 없으면 null(조회수 기능 끔). */
export function ga4Config(
  env: Record<string, string | undefined> = process.env,
): Ga4Config | null {
  const propertyId = env.GA4_PROPERTY_ID?.trim().replace(/^properties\//, "");
  const raw = env.GA4_SERVICE_ACCOUNT;
  if (!propertyId || !raw) return null;
  if (!/^\d+$/.test(propertyId)) {
    throw new Error(
      `GA4_PROPERTY_ID는 숫자여야 합니다(측정 ID G-…가 아님): ${propertyId}`,
    );
  }
  return { propertyId, account: parseServiceAccount(raw) };
}

const base64url = (value: string | Buffer) =>
  Buffer.from(value).toString("base64url");

export function signJwt(account: ServiceAccount, now = Date.now()): string {
  const iat = Math.floor(now / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64url(
    JSON.stringify({
      iss: account.client_email,
      scope: SCOPE,
      aud: account.token_uri ?? DEFAULT_TOKEN_URI,
      iat,
      exp: iat + 3600,
    }),
  );
  const signature = createSign("RSA-SHA256")
    .update(`${header}.${claims}`)
    .sign(account.private_key);
  return `${header}.${claims}.${base64url(signature)}`;
}

async function postJson<T>(
  url: string,
  init: RequestInit,
  label: string,
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    signal: AbortSignal.timeout(15_000),
  });
  const data = (await response.json().catch(() => null)) as
    (T & { error?: unknown; error_description?: string }) | null;
  if (!response.ok || !data) {
    const detail =
      data?.error_description ??
      (typeof data?.error === "object"
        ? JSON.stringify(data.error)
        : String(data?.error ?? ""));
    throw new Error(`${label} ${response.status}: ${detail}`);
  }
  return data;
}

export async function fetchAccessToken(
  account: ServiceAccount,
): Promise<string> {
  const data = await postJson<{ access_token: string }>(
    account.token_uri ?? DEFAULT_TOKEN_URI,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion: signJwt(account),
      }),
    },
    "구글 인증",
  );
  return data.access_token;
}

interface ReportRow {
  dimensionValues?: { value?: string }[];
  metricValues?: { value?: string }[];
}

/** runReport 요청 본문: 운영 도메인의 /posts/… 페이지 조회수(screenPageViews) 전체 기간 합계. */
export function postViewsReportBody(hosts: string[]) {
  return {
    dateRanges: [{ startDate: START_DATE, endDate: "today" }],
    dimensions: [{ name: "pagePath" }],
    metrics: [{ name: "screenPageViews" }],
    dimensionFilter: {
      andGroup: {
        expressions: [
          {
            filter: {
              fieldName: "pagePath",
              stringFilter: { matchType: "BEGINS_WITH", value: "/posts/" },
            },
          },
          {
            filter: {
              fieldName: "hostName",
              inListFilter: { values: hosts },
            },
          },
        ],
      },
    },
    limit: 10000,
  };
}

/**
 * GA4 행을 글 주소별 조회수로 합친다.
 * 같은 글이 /posts/a, /posts/a/, 퍼센트 인코딩 등 여러 경로로 잡혀도 하나로 더한다.
 */
export function aggregatePostViews(rows: ReportRow[]): Record<string, number> {
  const views: Record<string, number> = {};
  for (const row of rows) {
    const path = row.dimensionValues?.[0]?.value ?? "";
    const count = Number(row.metricValues?.[0]?.value ?? 0);
    const match = /^\/posts\/([^/?#]+)\/?$/.exec(path);
    if (!match || !Number.isFinite(count) || count <= 0) continue;
    let slug: string;
    try {
      slug = decodeURIComponent(match[1]);
    } catch {
      continue;
    }
    views[slug] = (views[slug] ?? 0) + Math.floor(count);
  }
  return views;
}

export async function fetchPostViews(
  config: Ga4Config,
  hosts: string[],
): Promise<Record<string, number>> {
  const token = await fetchAccessToken(config.account);
  const data = await postJson<{ rows?: ReportRow[] }>(
    `https://analyticsdata.googleapis.com/v1beta/properties/${config.propertyId}:runReport`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(postViewsReportBody(hosts)),
    },
    "GA4 Data API",
  );
  return aggregatePostViews(data.rows ?? []);
}

/** 사이트 URL에서 GA4 hostName 필터 값을 만든다(www 있는 것·없는 것 모두). */
export function siteHosts(siteUrl: string): string[] {
  const host = new URL(siteUrl).hostname;
  const bare = host.replace(/^www\./, "");
  return [...new Set([host, bare, `www.${bare}`])];
}
