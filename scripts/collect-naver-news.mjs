import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const clientId = process.env.NAVER_CLIENT_ID || process.env.NCP_APIGW_API_KEY_ID;
const clientSecret = process.env.NAVER_CLIENT_SECRET || process.env.NCP_APIGW_API_KEY;
const queries = (process.env.NEWS_COLLECT_QUERIES || "정치,경제,사회,생활문화,IT과학,세계,AI")
  .split(",")
  .map((query) => query.trim())
  .filter(Boolean);
const intervalMs = Number(process.env.NEWS_COLLECT_INTERVAL_MS || 2 * 60 * 60 * 1000);
const archivePath = resolve(process.env.NEWS_ARCHIVE_PATH || "storage/news-archive.json");
const runOnce = process.argv.includes("--once");

if (!clientId || !clientSecret) {
  console.error("Missing NAVER_CLIENT_ID/NAVER_CLIENT_SECRET or NCP_APIGW_API_KEY_ID/NCP_APIGW_API_KEY.");
  process.exit(1);
}

function stripHtml(value = "") {
  return value.replace(/<[^>]+>/g, "").replace(/&quot;/g, "\"").replace(/&amp;/g, "&");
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

async function readArchive() {
  try {
    const raw = await readFile(archivePath, "utf8");
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

async function writeArchive(items) {
  await mkdir(dirname(archivePath), { recursive: true });
  await writeFile(archivePath, `${JSON.stringify(items, null, 2)}\n`, "utf8");
}

async function fetchNews(query) {
  const url = new URL("https://naverapihub.apigw.ntruss.com/search/v1/news");
  url.searchParams.set("query", query);
  url.searchParams.set("display", "10");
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
    const url = item.originallink || item.link;

    return {
      id: `naver-${Buffer.from(url).toString("base64url").slice(0, 16)}`,
      title,
      source: "네이버뉴스",
      url,
      thumbnail: "https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=900&q=80",
      publishedAt: item.pubDate ? new Date(item.pubDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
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

async function collectOnce() {
  const current = await readArchive();
  const seenUrls = new Set(current.map((item) => item.url));
  const nextItems = [];

  for (const query of queries) {
    try {
      const items = await fetchNews(query);
      for (const item of items) {
        if (!seenUrls.has(item.url)) {
          seenUrls.add(item.url);
          nextItems.push(item);
        }
      }
    } catch (error) {
      console.error(error.message);
    }
  }

  const merged = [...nextItems, ...current].slice(0, 500);
  await writeArchive(merged);
  console.log(`[${new Date().toISOString()}] collected ${nextItems.length} new articles. total=${merged.length}`);
}

await collectOnce();

if (!runOnce) {
  console.log(`News collector is running every ${Math.round(intervalMs / 60000)} minutes.`);
  setInterval(() => {
    collectOnce().catch((error) => console.error(error));
  }, intervalMs);
}
