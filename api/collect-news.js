import { fetchNaverNews } from "../server/news.js";
import { upsertArticles } from "../server/firebase.js";

const DEFAULT_QUERIES = "정치,경제,사회,생활문화,IT과학,세계,AI";

function getBearerToken(req) {
  const header = req.headers.authorization || "";
  return header.startsWith("Bearer ") ? header.slice(7) : "";
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  if (!process.env.COLLECT_SECRET || getBearerToken(req) !== process.env.COLLECT_SECRET) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const queries = (process.env.NEWS_COLLECT_QUERIES || DEFAULT_QUERIES)
    .split(",")
    .map((query) => query.trim())
    .filter(Boolean);

  try {
    const settled = await Promise.allSettled(queries.map((query) => fetchNaverNews(query, 10)));
    const failures = settled
      .map((result, index) =>
        result.status === "rejected" ? { query: queries[index], error: result.reason?.message || "Unknown error" } : null,
      )
      .filter(Boolean);
    const articles = settled.flatMap((result) => (result.status === "fulfilled" ? result.value : []));
    const uniqueArticles = [...new Map(articles.map((article) => [article.url, article])).values()];

    if (!uniqueArticles.length) {
      res.status(502).json({ error: "No articles collected", failures });
      return;
    }

    const saved = await upsertArticles(uniqueArticles);
    res.status(200).json({
      ok: true,
      queries: queries.length,
      fetched: articles.length,
      unique: uniqueArticles.length,
      saved: saved.length,
      failures,
      collectedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error instanceof Error ? error.message : "Unknown collection error" });
  }
}
