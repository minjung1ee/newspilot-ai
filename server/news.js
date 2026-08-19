import { createHash } from "node:crypto";

const NAVER_NEWS_URL = "https://naverapihub.apigw.ntruss.com/search/v1/news";
const DEFAULT_THUMBNAIL =
  "https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=900&q=80";

function stripHtml(value = "") {
  return value
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function guessCategory(title = "", description = "", query = "") {
  const text = `${title} ${description} ${query}`;
  if (/정치|정부|국회|대통령|외교/.test(text)) return "정치";
  if (/경제|금리|증시|투자|수출|기업/.test(text)) return "경제";
  if (/사회|교육|노동|사건|안전/.test(text)) return "사회";
  if (/문화|생활|건강|여행|콘텐츠/.test(text)) return "생활/문화";
  if (/IT|과학|AI|인공지능|반도체|기술/.test(text)) return "IT/과학";
  return "세계";
}

export function getNaverCredentials() {
  return {
    clientId: process.env.NCP_APIGW_API_KEY_ID || process.env.NAVER_CLIENT_ID,
    clientSecret: process.env.NCP_APIGW_API_KEY || process.env.NAVER_CLIENT_SECRET,
  };
}

export async function fetchNaverNews(query, display = 10) {
  const { clientId, clientSecret } = getNaverCredentials();
  if (!clientId || !clientSecret) {
    throw new Error("Missing NAVER API HUB credentials");
  }

  const url = new URL(NAVER_NEWS_URL);
  url.searchParams.set("query", query);
  url.searchParams.set("display", String(Math.min(Math.max(display, 1), 100)));
  url.searchParams.set("start", "1");
  url.searchParams.set("sort", "date");
  url.searchParams.set("format", "json");

  const response = await fetch(url, {
    headers: {
      "X-NCP-APIGW-API-KEY-ID": clientId,
      "X-NCP-APIGW-API-KEY": clientSecret,
    },
  });

  if (!response.ok) {
    throw new Error(`NAVER API failed for "${query}": ${response.status} ${await response.text()}`);
  }

  const payload = await response.json();
  return (payload.items || []).map((item, index) => {
    const title = stripHtml(item.title);
    const summary = stripHtml(item.description);
    const articleUrl = item.originallink || item.link;

    return {
      id: `naver-${createHash("sha1").update(articleUrl).digest("hex").slice(0, 16)}`,
      title,
      source: "네이버뉴스",
      url: articleUrl,
      thumbnail: DEFAULT_THUMBNAIL,
      publishedAt: item.pubDate ? new Date(item.pubDate).toISOString() : new Date().toISOString(),
      category: guessCategory(title, summary, query),
      status: "unread",
      priority: "medium",
      sentiment: "neutral",
      summary,
      keyPoints: [
        summary || "네이버 뉴스 검색 결과입니다.",
        "원문 링크를 통해 전체 기사를 확인할 수 있습니다.",
        "AI 챗봇의 참고 기사로 활용할 수 있습니다.",
      ],
      keywords: query.split(/\s+/).filter(Boolean).slice(0, 4),
      saved: false,
      readingMinutes: 3,
      collectedAt: new Date().toISOString(),
      collectQuery: query,
      rank: index + 1,
    };
  });
}
