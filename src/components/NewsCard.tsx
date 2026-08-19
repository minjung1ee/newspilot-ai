import type { Article } from "../types/types";
import { Icon } from "./Icon";

export function NewsCard({
  article,
  isSelectedContext,
  onSelect,
  onToggleContext,
  onToggleSaved,
}: {
  article: Article;
  isSelectedContext: boolean;
  onSelect: (id: string) => void;
  onToggleContext: (id: string) => void;
  onToggleSaved: (id: string) => void;
}) {
  return (
    <article
      className={isSelectedContext ? "news-card selected-context" : "news-card"}
    >
      <button
        type="button"
        className="news-thumb"
        onClick={() => onSelect(article.id)}
      >
        <img src={article.thumbnail} alt="" />
      </button>
      <div className="news-card-body">
        <div className="news-meta">
          <span>{article.source}</span>
          <small>{article.publishedAt}</small>
        </div>
        <h3>{article.title}</h3>
        <p>{article.summary}</p>
        <div className="news-actions">
          <button type="button" onClick={() => onToggleSaved(article.id)}>
            <Icon name="bookmark" />
            {article.saved ? "" : ""}
          </button>
          <a href={article.url} target="_blank" rel="noreferrer">
            원문 보기
          </a>
          <button type="button" onClick={() => onToggleContext(article.id)}>
            <Icon name="spark" />
            {isSelectedContext ? "참고 중" : "AI 참고"}
          </button>
        </div>
      </div>
    </article>
  );
}
