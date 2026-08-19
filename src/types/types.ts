export type Category = "정치" | "경제" | "사회" | "생활/문화" | "IT/과학" | "세계";

export type Sentiment = "positive" | "neutral" | "negative";

export type ArticleStatus = "unread" | "reading" | "archived";

export interface Article {
  id: string;
  title: string;
  source: string;
  url: string;
  thumbnail: string;
  publishedAt: string;
  category: Category;
  status: ArticleStatus;
  priority: "low" | "medium" | "high";
  sentiment: Sentiment;
  content?: string;
  summary: string;
  keyPoints: string[];
  keywords: string[];
  saved: boolean;
  readingMinutes: number;
}

export interface ArticleDraft {
  title: string;
  source: string;
  url: string;
  content: string;
}

export interface AiArticleAnalysis {
  title: string;
  category: Category;
  priority: Article["priority"];
  sentiment: Sentiment;
  summary: string;
  keyPoints: string[];
  keywords: string[];
}

export type ViewMode = "dashboard" | "archive" | "saved" | "chat";

export interface ChatCitation {
  id: string;
  title: string;
  source: string;
  url: string;
}

export interface ChatResponse {
  answer: string;
  citations: ChatCitation[];
}
