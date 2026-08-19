import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { fetchNaverNews } from "../services/naverNews";
import type { Article } from "../types/types";
import { ChatPanel } from "./ChatPanel";
import { Icon } from "./Icon";
import { NewsCard } from "./NewsCard";

const categories: Array<Article["category"]> = [
  "정치",
  "경제",
  "사회",
  "생활/문화",
  "IT/과학",
  "세계",
];

export function NewsHome({
  activeCategory,
  articles,
  onCategoryChange,
  crawlerStatus,
  onImportArticles,
  selectedContextIds,
  onSelectArticle,
  onToggleContextArticle,
  onToggleSaved,
}: {
  activeCategory: Article["category"];
  articles: Article[];
  onCategoryChange: (category: Article["category"]) => void;
  crawlerStatus: string;
  onImportArticles: (articles: Article[]) => void;
  selectedContextIds: string[];
  onSelectArticle: (id: string) => void;
  onToggleContextArticle: (id: string) => void;
  onToggleSaved: (id: string) => void;
}) {
  const [newsQuery, setNewsQuery] = useState<string>(activeCategory);
  const categoryArticles = articles
    .filter(
      (article) =>
        article.category === activeCategory && article.status !== "archived",
    )
    .slice(0, 5);
  const savedCount = articles.filter((article) => article.saved).length;
  const unreadCount = articles.filter(
    (article) => article.status === "unread",
  ).length;
  const newsMutation = useMutation({
    mutationFn: fetchNaverNews,
    onSuccess: (items) => onImportArticles(items),
  });

  return (
    <section className="home-page" aria-label="뉴스 대시보드">
      <div className="hero-panel">
        <div className="hero-copy">
          <h1>NewsPilot AI</h1>
          <p>
            뉴스를 카테고리별로 모으고, AI가 요약과 참고 링크까지 정리해주는
            리서치 플랫폼
          </p>
          <span className="crawler-status">{crawlerStatus}</span>
        </div>
        <div className="hero-metrics" aria-label="아카이브 요약">
          <span>
            <strong>{articles.length}</strong>
            수집 기사
          </span>
          <span>
            <strong>{savedCount}</strong>
            찜한 기사
          </span>
          <span>
            <strong>{unreadCount}</strong>
            읽기 대기
          </span>
        </div>
      </div>

      <div className="category-strip" aria-label="뉴스 카테고리">
        {categories.map((category) => (
          <button
            className={category === activeCategory ? "active" : ""}
            key={category}
            type="button"
            onClick={() => {
              onCategoryChange(category);
              setNewsQuery(category);
            }}
          >
            {category}
          </button>
        ))}
      </div>

      {/* <form
        className="news-fetcher"
        onSubmit={(event) => {
          event.preventDefault();
          if (newsQuery.trim()) newsMutation.mutate(newsQuery.trim());
        }}
      >
        <div>
          <strong>네이버뉴스 검색</strong>
          <span>키워드로 최신 기사 5개를 가져와 아카이브에 추가합니다.</span>
        </div>
        <label>
          <span className="sr-only">뉴스 검색어</span>
          <input value={newsQuery} onChange={(event) => setNewsQuery(event.target.value)} placeholder="검색어 입력" />
        </label>
        <button className="primary-button" type="submit" disabled={newsMutation.isPending}>
          {newsMutation.isPending ? "가져오는 중..." : "가져오기"}
        </button>
      </form> */}

      {newsMutation.isError && (
        <div className="error-banner">
          <Icon name="error" />
          네이버뉴스 API 호출에 실패했습니다. 배포 환경 변수와 API 권한을
          확인해주세요.
        </div>
      )}

      <section
        className="top-news-section"
        aria-label={`${activeCategory} 주요 기사`}
      >
        <div className="section-heading compact">
          <div>
            <h2>{activeCategory} TOP 5</h2>
            <p>선택한 카테고리에서 우선 읽기 좋은 기사만 모았습니다.</p>
          </div>
        </div>

        <div className="top-news-grid">
          {categoryArticles.map((article) => (
            <NewsCard
              article={article}
              isSelectedContext={selectedContextIds.includes(article.id)}
              key={article.id}
              onSelect={onSelectArticle}
              onToggleContext={onToggleContextArticle}
              onToggleSaved={onToggleSaved}
            />
          ))}
        </div>
      </section>

      <ChatPanel
        articles={articles.filter((article) =>
          selectedContextIds.includes(article.id),
        )}
        fallbackArticles={
          categoryArticles.length ? categoryArticles : articles.slice(0, 5)
        }
      />
    </section>
  );
}
