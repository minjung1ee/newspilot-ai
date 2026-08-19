import type { Article } from "../types/types";

export async function fetchArchiveNews(): Promise<Article[]> {
  const response = await fetch("/api/archive-news");

  if (!response.ok) {
    throw new Error(`Archive news request failed: ${response.status}`);
  }

  const payload = (await response.json()) as { items: Article[] };
  return payload.items;
}
