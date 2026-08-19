import type { Article } from "../types/types";

export async function fetchNaverNews(query: string): Promise<Article[]> {
  const params = new URLSearchParams({ query, display: "5" });
  const response = await fetch(`/api/naver-news?${params.toString()}`);

  if (!response.ok) {
    throw new Error(`Naver news request failed: ${response.status}`);
  }

  const payload = (await response.json()) as { items: Article[] };
  return payload.items;
}
