import { fetchNaverNews } from "../server/news.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const query = req.query?.query || "AI";
  const display = Math.min(Number(req.query?.display || 5), 20);

  try {
    const items = await fetchNaverNews(String(query), display);
    res.status(200).json({ items });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error instanceof Error ? error.message : "Unknown NAVER API error" });
  }
}
