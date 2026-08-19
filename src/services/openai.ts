import type {
  AiArticleAnalysis,
  Article,
  ArticleDraft,
  ChatResponse,
} from "../types/types";

const OPENAI_API_KEY = import.meta.env.VITE_OPENAI_API_KEY;
const OPENAI_MODEL = import.meta.env.VITE_OPENAI_MODEL || "gpt-5-mini";
const allowedCategories = [
  "정치",
  "경제",
  "사회",
  "생활/문화",
  "IT/과학",
  "세계",
] as const;
const chatInstructions = `You are NewsPilot AI, a Korean news archive assistant.
Answer in Korean.
Classify the user's question first.
If the question asks about selected articles, news summaries, keywords, trends, citations, archive content, or "이 기사/선택한 기사/최근 기사", answer using the supplied articles.
If the question is general knowledge, planning, coding, career, writing, or product advice, answer normally using your own knowledge and do not force article citations.
When you use supplied articles, mention that the answer is based on the selected/archive articles.
When you answer from general knowledge, mention that it is not based on the article archive.
Do not say vague phrases like "카테고리 관련 기사" unless the user asked about categories.
If the user asks for a summary, provide a concise synthesis of the article set, not a list of link descriptions.
If the user asks for keywords, include 5-7 Korean keywords and one short reason why they matter.
If the user asks for comparison or trends, group related articles into 2-3 themes.
Keep the answer concise, within 6 Korean sentences.
Use citations only when the answer relies on supplied articles. Return up to 3 citations that are most relevant to the answer. For general answers, return an empty citations array.
Return strict JSON with answer and citations.`;

function extractOutputText(payload: {
  output_text?: string;
  output?: Array<{ content?: Array<{ text?: string }> }>;
}) {
  if (payload.output_text) return payload.output_text;

  for (const output of payload.output || []) {
    for (const content of output.content || []) {
      if (typeof content.text === "string") return content.text;
    }
  }

  return "";
}

export async function analyzeArticleWithOpenAI(
  draft: ArticleDraft,
): Promise<AiArticleAnalysis> {
  if (!OPENAI_API_KEY) {
    return mockAnalyzeArticle(draft);
  }

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      instructions:
        "You are NewsPilot AI. Analyze a news article for a research archive dashboard. Return only valid JSON.",
      input: `Analyze this article and return JSON with keys: title, category, priority, sentiment, summary, keyPoints, keywords.
Allowed category values: 정치, 경제, 사회, 생활/문화, IT/과학, 세계.
Allowed priority values: low, medium, high.
Allowed sentiment values: positive, neutral, negative.

Title: ${draft.title}
Source: ${draft.source}
URL: ${draft.url}
Content: ${draft.content}`,
      text: {
        format: {
          type: "json_schema",
          name: "article_analysis",
          schema: {
            type: "object",
            additionalProperties: false,
            required: [
              "title",
              "category",
              "priority",
              "sentiment",
              "summary",
              "keyPoints",
              "keywords",
            ],
            properties: {
              title: { type: "string" },
              category: { type: "string", enum: allowedCategories },
              priority: { type: "string", enum: ["low", "medium", "high"] },
              sentiment: {
                type: "string",
                enum: ["positive", "neutral", "negative"],
              },
              summary: { type: "string" },
              keyPoints: {
                type: "array",
                items: { type: "string" },
                minItems: 3,
                maxItems: 5,
              },
              keywords: {
                type: "array",
                items: { type: "string" },
                minItems: 3,
                maxItems: 8,
              },
            },
          },
        },
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI request failed: ${response.status}`);
  }

  const payload = await response.json();
  const outputText = extractOutputText(payload);
  if (!outputText) {
    throw new Error("OpenAI response did not include output text.");
  }

  return JSON.parse(outputText) as AiArticleAnalysis;
}

function mockAnalyzeArticle(draft: ArticleDraft): Promise<AiArticleAnalysis> {
  const content = `${draft.title} ${draft.content}`.toLowerCase();
  const category: AiArticleAnalysis["category"] =
    content.includes("정치") || content.includes("정부")
      ? "정치"
      : content.includes("경제") || content.includes("투자")
        ? "경제"
        : content.includes("사회") || content.includes("교육")
          ? "사회"
          : content.includes("문화") || content.includes("생활")
            ? "생활/문화"
            : content.includes("세계") || content.includes("글로벌")
              ? "세계"
              : "IT/과학";

  return new Promise((resolve) => {
    window.setTimeout(() => {
      resolve({
        title: draft.title || "Untitled research note",
        category,
        priority:
          content.includes("risk") || content.includes("regulation")
            ? "high"
            : "medium",
        sentiment:
          content.includes("concern") || content.includes("risk")
            ? "negative"
            : "neutral",
        summary:
          "이 기사는 제품/기술 전략 관점에서 추적할 가치가 있는 변화와 후속 리서치 포인트를 담고 있습니다.",
        keyPoints: [
          "핵심 변화와 이해관계자를 빠르게 파악할 수 있습니다.",
          "관련 키워드를 기준으로 아카이브에서 다시 찾기 쉽습니다.",
          "후속 질문과 팀 공유 메모로 확장하기 좋습니다.",
        ],
        keywords: ["AI", "뉴스 요약", "리서치", category],
      });
    }, 700);
  });
}

export async function askNewsPilot(
  question: string,
  articles: Article[],
): Promise<ChatResponse> {
  const contextArticles = articles.slice(0, 8).map((article) => ({
    id: article.id,
    title: article.title,
    source: article.source,
    url: article.url,
    category: article.category,
    summary: article.summary,
    content: article.content?.slice(0, 1600),
    keyPoints: article.keyPoints,
  }));

  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, articles: contextArticles }),
  });

  if (response.ok) {
    return normalizeChatResponse(await response.json());
  }

  const errorText = await response.text();
  throw new Error(formatOpenAIError(errorText));
}

function normalizeChatResponse(value: unknown): ChatResponse {
  if (typeof value === "string") {
    try {
      return normalizeChatResponse(JSON.parse(value));
    } catch {
      return { answer: value, citations: [] };
    }
  }

  if (!value || typeof value !== "object") {
    return {
      answer: "답변 형식을 해석하지 못했습니다. 다시 질문해주세요.",
      citations: [],
    };
  }

  const response = value as Partial<ChatResponse>;
  if (typeof response.answer !== "string") {
    return {
      answer: "답변 형식을 해석하지 못했습니다. 다시 질문해주세요.",
      citations: [],
    };
  }

  const answer = response.answer.trim();
  if (answer.startsWith("{") && answer.endsWith("}")) {
    try {
      const nested = JSON.parse(answer) as unknown;
      return normalizeChatResponse(nested);
    } catch {
      // Keep the original answer if it only happens to look like JSON.
    }
  }

  return {
    answer,
    citations: Array.isArray(response.citations) ? response.citations : [],
  };
}

function formatOpenAIError(errorText: string) {
  try {
    const outer = JSON.parse(errorText) as { error?: string };
    if (typeof outer.error === "string") {
      try {
        const inner = JSON.parse(outer.error) as {
          error?: { code?: string; message?: string; type?: string };
        };
        return inner.error?.message || outer.error;
      } catch {
        return outer.error;
      }
    }
  } catch {
    return errorText || "OpenAI 응답을 생성하지 못했습니다.";
  }

  return "OpenAI 응답을 생성하지 못했습니다.";
}

function mockChat(
  question: string,
  articles: Article[],
): Promise<ChatResponse> {
  const normalizedQuestion = question.toLowerCase();
  const wantsKeywords = /키워드|keyword/.test(normalizedQuestion);
  const wantsSummary = /요약|정리|summary/.test(normalizedQuestion);
  const matchedArticles = articles
    .filter((article) => {
      const haystack =
        `${article.title} ${article.category} ${article.summary} ${article.keywords.join(" ")}`.toLowerCase();
      return normalizedQuestion
        .split(/\s+/)
        .filter(Boolean)
        .some((word) => haystack.includes(word));
    })
    .slice(0, 3);

  const references = matchedArticles.length
    ? matchedArticles
    : articles.slice(0, 3);
  const uniqueKeywords = extractLocalKeywords(references);
  const categories = references
    .map((article) => article.category)
    .filter((category, index, array) => array.indexOf(category) === index);

  const answer = wantsKeywords
    ? `핵심 키워드는 ${uniqueKeywords.join(", ")}입니다. ${references[0]?.title || "선택된 기사"}를 기준으로 보면, 이 키워드들은 기사들이 공통적으로 다루는 기술 변화, 정책 이슈, 시장 반응을 빠르게 묶어보는 기준이 됩니다.`
    : wantsSummary
      ? `선택된 기사들을 묶어보면 ${categories.join(", ")} 영역에서 AI 도입, 서비스 운영, 신뢰 설계가 함께 움직이고 있습니다. 특히 "${references[0]?.title}" 기사는 이 흐름을 가장 잘 보여주며, 나머지 기사들은 관련 정책 변화나 산업 적용 사례를 보강합니다.`
      : `현재 기사 묶음에서 가장 눈에 띄는 흐름은 "${references[0]?.title}"를 중심으로 한 변화입니다. 관련 기사들을 함께 보면 기술 도입 자체보다 출처 확인, 운영 기준, 사용자 신뢰를 어떻게 설계할지가 더 중요한 포인트로 보입니다.`;

  return new Promise((resolve) => {
    window.setTimeout(() => {
      resolve({
        answer,
        citations: references.map((article) => ({
          id: article.id,
          title: article.title,
          source: article.source,
          url: article.url,
        })),
      });
    }, 600);
  });
}

function extractLocalKeywords(articles: Article[]) {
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
    "기사",
    "선택",
    "요약",
  ]);
  const counts = new Map<string, number>();

  articles.forEach((article) => {
    const text = `${article.title} ${article.summary} ${article.content || ""}`;
    text
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .split(/\s+/)
      .map((word) => word.trim())
      .filter((word) => word.length >= 2 && !stopWords.has(word))
      .forEach((word) => counts.set(word, (counts.get(word) || 0) + 1));
  });

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([word]) => word)
    .slice(0, 7);
}
