import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { dirname, resolve } from "node:path";

const categoryMap = {
  "정치": "100",
  "경제": "101",
  "사회": "102",
  "생활문화": "103",
  "생활/문화": "103",
  "세계": "104",
  "IT과학": "105",
  "IT/과학": "105",
};

const selectedCategories = (process.env.NEWS_CRAWL_CATEGORIES || "정치,경제,사회,생활문화,IT과학,세계")
  .split(",")
  .map((category) => category.trim())
  .filter((category) => categoryMap[category]);
const intervalMs = Number(process.env.NEWS_CRAWL_INTERVAL_MS || 2 * 60 * 60 * 1000);
const maxPages = Number(process.env.NEWS_CRAWL_MAX_PAGES || 2);
const delayMs = Number(process.env.NEWS_CRAWL_DELAY_MS || 700);
const archivePath = resolve(process.env.NEWS_ARCHIVE_PATH || "storage/news-archive.json");
const runOnce = process.argv.includes("--once");

const requestHeaders = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
  "Accept-Language": "ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7",
};

function todayYmd() {
  const now = new Date();
  const koreaTime = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return koreaTime.toISOString().slice(0, 10).replaceAll("-", "");
}

function normalizeCategory(category) {
  if (category === "생활문화") return "생활/문화";
  if (category === "IT과학") return "IT/과학";
  return category;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function decodeEntities(value = "") {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(Number.parseInt(hex, 16)))
    .replace(/&#([0-9]+);/g, (_, code) => String.fromCharCode(Number.parseInt(code, 10)))
    .replace(/&quot;/g, "\"")
    .replace(/&#034;/g, "\"")
    .replace(/&apos;/g, "'")
    .replace(/&#039;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ");
}

function createStableId(url) {
  return `crawl-${createHash("sha1").update(url).digest("hex").slice(0, 16)}`;
}

function extractKeywords(text, category) {
  const stopWords = new Set([
    "그리고",
    "그러나",
    "이번",
    "관련",
    "기자",
    "뉴스",
    "네이버",
    "대한",
    "통해",
    "위해",
    "있는",
    "한다",
    "했다",
    "된다",
    "에서",
    "으로",
    "하는",
    "하고",
  ]);

  const words = stripTags(text)
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .map((word) => word.trim())
    .filter((word) => word.length >= 2 && !stopWords.has(word));
  const counts = new Map();

  for (const word of words) {
    counts.set(word, (counts.get(word) || 0) + 1);
  }

  return [normalizeCategory(category), ...[...counts.entries()].sort((a, b) => b[1] - a[1]).map(([word]) => word)]
    .filter((word, index, array) => array.indexOf(word) === index)
    .slice(0, 6);
}

function stripTags(value = "") {
  return decodeEntities(value.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function pickMeta(html, property) {
  const pattern = new RegExp(`<meta[^>]+(?:property|name)=["']${property}["'][^>]+content=["']([^"']+)["'][^>]*>`, "i");
  return decodeEntities(html.match(pattern)?.[1] || "");
}

function extractArticleUrls(html) {
  const urls = new Set();
  const hrefPattern = /href=["']([^"']+)["']/g;
  let match = hrefPattern.exec(html);

  while (match) {
    const rawUrl = decodeEntities(match[1]);
    if (
      rawUrl.startsWith("https://n.news.naver.com/mnews/article") ||
      rawUrl.startsWith("https://news.naver.com/main/read.naver")
    ) {
      urls.add(rawUrl.split("?sid=")[0]);
    }
    match = hrefPattern.exec(html);
  }

  return [...urls];
}

async function fetchText(url) {
  const response = await fetch(url, { headers: requestHeaders });
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }
  return response.text();
}

async function fetchListUrls(category, date) {
  const sid1 = categoryMap[category];
  const urls = [];

  for (let page = 1; page <= maxPages; page += 1) {
    const listUrl = new URL("https://news.naver.com/main/list.naver");
    listUrl.searchParams.set("mode", "LSD");
    listUrl.searchParams.set("mid", "sec");
    listUrl.searchParams.set("sid1", sid1);
    listUrl.searchParams.set("date", date);
    listUrl.searchParams.set("listType", "title");
    listUrl.searchParams.set("page", String(page));

    const html = await fetchText(listUrl);
    urls.push(...extractArticleUrls(html));
    await sleep(delayMs);
  }

  return [...new Set(urls)];
}

async function fetchArticle(url, category) {
  const html = await fetchText(url);
  const titleHtml = html.match(/<h2[^>]+id=["']title_area["'][^>]*>([\s\S]*?)<\/h2>/i)?.[1] || pickMeta(html, "og:title");
  const contentHtml = html.match(/<article[^>]+id=["']dic_area["'][^>]*>([\s\S]*?)<\/article>/i)?.[1]
    || html.match(/<div[^>]+id=["']newsct_article["'][^>]*>([\s\S]*?)<\/div>/i)?.[1]
    || pickMeta(html, "og:description");
  const publishedAt = html.match(/data-date-time=["']([^"']+)["']/i)?.[1] || new Date().toISOString();
  const image = pickMeta(html, "og:image") || "https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=900&q=80";
  const title = stripTags(titleHtml);
  const content = stripTags(contentHtml);

  if (!title || !content) return null;

  return {
    id: createStableId(url),
    title,
    source: "네이버뉴스",
    url,
    thumbnail: image,
    publishedAt: publishedAt.slice(0, 10),
    category: normalizeCategory(category),
    status: "unread",
    priority: "medium",
    sentiment: "neutral",
    content,
    summary: content.slice(0, 180),
    keyPoints: [
      content.slice(0, 120),
      "네이버 뉴스 섹션 목록에서 수집한 기사입니다.",
      "원문 링크를 통해 전체 문맥을 확인할 수 있습니다.",
    ],
    keywords: extractKeywords(`${title} ${content}`, category),
    saved: false,
    readingMinutes: Math.max(2, Math.ceil(content.length / 900)),
    collectedAt: new Date().toISOString(),
    collectMethod: "naver-news-section-crawl",
  };
}

async function readArchive() {
  try {
    return JSON.parse(await readFile(archivePath, "utf8"));
  } catch {
    return [];
  }
}

async function writeArchive(items) {
  await mkdir(dirname(archivePath), { recursive: true });
  await writeFile(archivePath, `${JSON.stringify(items, null, 2)}\n`, "utf8");
}

async function crawlOnce() {
  const date = todayYmd();
  const current = await readArchive();
  const seenUrls = new Set(current.map((item) => item.url));
  const nextItems = [];

  for (const category of selectedCategories) {
    const urls = await fetchListUrls(category, date);
    console.log(`${category}: found ${urls.length} urls`);

    for (const url of urls) {
      if (seenUrls.has(url)) continue;
      try {
        const article = await fetchArticle(url, category);
        if (article) {
          seenUrls.add(url);
          nextItems.push(article);
        }
      } catch (error) {
        console.error(`article failed: ${url} ${error.message}`);
      }
      await sleep(delayMs);
    }
  }

  const merged = [...nextItems, ...current].slice(0, 500);
  await writeArchive(merged);
  console.log(`[${new Date().toISOString()}] crawled ${nextItems.length} new articles. total=${merged.length}`);
}

await crawlOnce();

if (!runOnce) {
  console.log(`Naver crawler is running every ${Math.round(intervalMs / 60000)} minutes.`);
  setInterval(() => {
    crawlOnce().catch((error) => console.error(error));
  }, intervalMs);
}
