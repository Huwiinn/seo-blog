import { createVerify, generateKeyPairSync } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  aggregatePostViews,
  fetchPostViews,
  ga4Config,
  parseServiceAccount,
  postViewsReportBody,
  signJwt,
  siteHosts,
} from "@/lib/analytics/ga4";

const { privateKey, publicKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});
const account = {
  client_email: "views@example.iam.gserviceaccount.com",
  private_key: privateKey,
};
const keyJson = JSON.stringify({ type: "service_account", ...account });

describe("GA4 설정", () => {
  it("환경변수가 없으면 꺼진다", () => {
    expect(ga4Config({})).toBeNull();
    expect(ga4Config({ GA4_PROPERTY_ID: "123" })).toBeNull();
  });

  it("키는 JSON 원문과 base64 모두 받고, 속성 ID는 숫자만", () => {
    const fromJson = ga4Config({
      GA4_PROPERTY_ID: "properties/123456",
      GA4_SERVICE_ACCOUNT: keyJson,
    });
    expect(fromJson?.propertyId).toBe("123456");
    expect(fromJson?.account.client_email).toBe(account.client_email);

    const fromBase64 = ga4Config({
      GA4_PROPERTY_ID: "123456",
      GA4_SERVICE_ACCOUNT: Buffer.from(keyJson).toString("base64"),
    });
    expect(fromBase64?.account.private_key).toBe(privateKey);

    expect(() =>
      ga4Config({
        GA4_PROPERTY_ID: "G-QY5DP1YYBY",
        GA4_SERVICE_ACCOUNT: keyJson,
      }),
    ).toThrow("숫자");
  });

  it("한 줄로 넣어 \\n이 문자로 남은 개인 키를 복원한다", () => {
    // JSON을 파싱해도 개인 키 안에 줄바꿈 대신 백슬래시+n 두 글자가 남는 경우
    const escaped = JSON.stringify({
      ...account,
      private_key: privateKey.replace(/\n/g, "\\n"),
    });
    expect(JSON.parse(escaped).private_key).toContain("\\n");
    expect(parseServiceAccount(escaped).private_key).toBe(privateKey);
  });
});

describe("JWT 서명", () => {
  it("RS256으로 서명하고 읽기 전용 범위를 요청한다", () => {
    const jwt = signJwt(account, Date.UTC(2026, 10, 23));
    const [header, claims, signature] = jwt.split(".");
    expect(JSON.parse(Buffer.from(header, "base64url").toString())).toEqual({
      alg: "RS256",
      typ: "JWT",
    });
    const body = JSON.parse(Buffer.from(claims, "base64url").toString());
    expect(body.iss).toBe(account.client_email);
    expect(body.scope).toBe(
      "https://www.googleapis.com/auth/analytics.readonly",
    );
    expect(body.aud).toBe("https://oauth2.googleapis.com/token");
    expect(body.exp - body.iat).toBe(3600);
    const valid = createVerify("RSA-SHA256")
      .update(`${header}.${claims}`)
      .verify(publicKey, Buffer.from(signature, "base64url"));
    expect(valid).toBe(true);
  });
});

describe("조회수 집계", () => {
  it("같은 글의 여러 경로를 합치고 다른 경로는 버린다", () => {
    const rows = [
      ["/posts/a", "10"],
      ["/posts/a/", "2"],
      ["/posts/%ED%95%9C%EA%B8%80", "3"],
      ["/posts/", "99"],
      ["/posts/a/extra", "5"],
      ["/posts/b", "0"],
      ["/posts/%E0%A4%A", "1"],
    ].map(([path, value]) => ({
      dimensionValues: [{ value: path }],
      metricValues: [{ value }],
    }));
    expect(aggregatePostViews(rows)).toEqual({ a: 12, 한글: 3 });
  });

  it("운영 도메인과 /posts/만 요청한다", () => {
    expect(siteHosts("https://www.seo-blog.site")).toEqual([
      "www.seo-blog.site",
      "seo-blog.site",
    ]);
    const body = postViewsReportBody(["www.seo-blog.site"]);
    expect(body.metrics).toEqual([{ name: "screenPageViews" }]);
    expect(body.dimensions).toEqual([{ name: "pagePath" }]);
    expect(body.dateRanges[0].endDate).toBe("today");
  });
});

describe("GA4 호출", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("토큰을 받은 뒤 runReport를 부른다", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ access_token: "ya29.token" })),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            rows: [
              {
                dimensionValues: [{ value: "/posts/a" }],
                metricValues: [{ value: "7" }],
              },
            ],
          }),
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    const views = await fetchPostViews({ propertyId: "123", account }, [
      "www.seo-blog.site",
    ]);
    expect(views).toEqual({ a: 7 });

    const [tokenUrl, tokenInit] = fetchMock.mock.calls[0];
    expect(tokenUrl).toBe("https://oauth2.googleapis.com/token");
    expect(String(tokenInit.body)).toContain(
      "grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer",
    );
    const [reportUrl, reportInit] = fetchMock.mock.calls[1];
    expect(reportUrl).toBe(
      "https://analyticsdata.googleapis.com/v1beta/properties/123:runReport",
    );
    expect(reportInit.headers.Authorization).toBe("Bearer ya29.token");
  });

  it("권한 오류는 메시지를 담아 던진다", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ access_token: "t" })),
        )
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              error: {
                code: 403,
                message: "User does not have sufficient permissions",
              },
            }),
            { status: 403 },
          ),
        ),
    );
    await expect(
      fetchPostViews({ propertyId: "123", account }, ["www.seo-blog.site"]),
    ).rejects.toThrow("403");
  });
});
