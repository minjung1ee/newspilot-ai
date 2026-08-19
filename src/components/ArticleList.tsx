import type { Article } from "../types/types";
import { Icon } from "./Icon";

export function ArticleList({
  articles,
  activeArticleId,
  onSelectArticle,
  onToggleSaved,
  onUpdateStatus,
}: {
  articles: Article[];
  activeArticleId: string;
  onSelectArticle: (id: string) => void;
  onToggleSaved: (id: string) => void;
  onUpdateStatus: (id: string, status: Article["status"]) => void;
}) {
  if (!articles.length) {
    return (
      <section className="empty-state">
        <Icon name="inbox" />
        <h2>조건에 맞는 기사가 없습니다</h2>
        <p>검색어를 줄이거나 다른 카테고리를 선택해보세요.</p>
      </section>
    );
  }

  return (
    <section className="article-list" aria-label="기사 목록">
      {articles.map((article) => (
        <article
          className={
            article.id === activeArticleId
              ? "article-row active"
              : "article-row"
          }
          key={article.id}
        >
          <button type="button" onClick={() => onSelectArticle(article.id)}>
            <div className="row-topline">
              <span>{article.category}</span>
              <small>{article.publishedAt}</small>
            </div>
            <h3>{article.title}</h3>
            <p>{article.summary}</p>
            <div className="keyword-row">
              {article.keywords.slice(0, 3).map((keyword) => (
                <em key={keyword}>{keyword}</em>
              ))}
            </div>
          </button>
          <div className="row-actions">
            <button type="button" onClick={() => onToggleSaved(article.id)}>
              <Icon name="bookmark" />
              {article.saved ? "저장됨" : "저장"}
            </button>
            <button
              type="button"
              onClick={() => onUpdateStatus(article.id, "archived")}
            >
              <Icon name="check" />
              보관
            </button>
          </div>
        </article>
      ))}
    </section>
  );
}
