import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { analyzeArticleWithOpenAI } from "../services/openai";
import type { Article, ArticleDraft } from "../types/types";
import { Icon } from "./Icon";

const initialDraft: ArticleDraft = {
  title: "",
  source: "",
  url: "",
  content: "",
};

export function ArticleComposer({
  onAddArticle,
}: {
  onAddArticle: (article: Article) => void;
}) {
  const [draft, setDraft] = useState(initialDraft);

  const mutation = useMutation({
    mutationFn: analyzeArticleWithOpenAI,
    onSuccess: (analysis) => {
      onAddArticle({
        id: `article-${Date.now()}`,
        title: analysis.title,
        source: draft.source || "Manual clipping",
        url: draft.url || "#",
        thumbnail:
          "https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=900&q=80",
        publishedAt: new Date().toISOString().slice(0, 10),
        category: analysis.category,
        status: "unread",
        priority: analysis.priority,
        sentiment: analysis.sentiment,
        summary: analysis.summary,
        keyPoints: analysis.keyPoints,
        keywords: analysis.keywords,
        saved: true,
        readingMinutes: Math.max(2, Math.ceil(draft.content.length / 850)),
      });
      setDraft(initialDraft);
    },
  });

  const updateDraft = (field: keyof ArticleDraft, value: string) => {
    setDraft((current) => ({ ...current, [field]: value }));
  };

  const canSubmit = draft.title.trim() && draft.content.trim();

  return (
    <section className="composer-card" aria-label="기사 추가 및 AI 분석">
      <div className="composer-head">
        <span>
          <Icon name="spark" />
          AI 분석
        </span>
        <p>OpenAI API 키가 없으면 mock 분석으로 UX를 확인합니다.</p>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (canSubmit) mutation.mutate(draft);
        }}
      >
        <div className="form-grid">
          <label>
            기사 제목
            <input
              value={draft.title}
              onChange={(event) => updateDraft("title", event.target.value)}
              placeholder="예: AI 에이전트 시장이 확장되는 이유"
            />
          </label>
          <label>
            출처
            <input
              value={draft.source}
              onChange={(event) => updateDraft("source", event.target.value)}
              placeholder="TechCrunch, The Verge..."
            />
          </label>
        </div>
        <label>
          URL
          <input
            value={draft.url}
            onChange={(event) => updateDraft("url", event.target.value)}
            placeholder="https://..."
          />
        </label>
        <label>
          기사 본문 또는 메모
          <textarea
            value={draft.content}
            onChange={(event) => updateDraft("content", event.target.value)}
            placeholder="본문을 붙여넣으면 AI가 요약, 키워드, 카테고리, 우선순위를 생성합니다."
          />
        </label>

        {mutation.isError && (
          <div className="error-banner">
            <Icon name="error" />
            분석 중 오류가 발생했습니다. API 키 또는 네트워크 상태를 확인해
            주세요.
          </div>
        )}

        <button
          className="primary-button"
          type="submit"
          disabled={!canSubmit || mutation.isPending}
        >
          {mutation.isPending ? "분석 중..." : "AI로 분석하고 저장"}
          <Icon name="send" />
        </button>
      </form>
    </section>
  );
}
