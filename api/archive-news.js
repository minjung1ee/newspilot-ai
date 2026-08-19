import { listArticles } from "../server/firebase.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    const items = await listArticles(req.query?.limit);
    res.status(200).json({ items });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error instanceof Error ? error.message : "Unknown archive error" });
  }
}
