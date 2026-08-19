import type { Article } from "../types/types";
import { Icon } from "./Icon";

export function DetailPanel({ article }: { article: Article | undefined }) {
  if (!article) {
    return (
      <aside className="detail-panel">
        <p>기사를 선택하면 AI 요약과 핵심 포인트가 표시됩니다.</p>
      </aside>
    );
  }

  return (
    <aside className="detail-panel" aria-label="기사 상세">
      <img className="detail-image" src={article.thumbnail} alt="" />
      <div className="detail-header">
        <span>{article.category}</span>
        <strong>{article.priority}</strong>
      </div>
      <h2>{article.title}</h2>
      <p>{article.summary}</p>
      <a
        className="source-link"
        href={article.url}
        target="_blank"
        rel="noreferrer"
      >
        원문 링크 열기
      </a>

      <div className="detail-meta">
        <span>
          <Icon name="clock" />
          {article.readingMinutes}분
        </span>
        <span>{article.source}</span>
        <span>{article.sentiment}</span>
      </div>

      <section>
        <h3>핵심 포인트</h3>
        <ul>
          {article.keyPoints.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      </section>

      <section>
        <h3>키워드</h3>
        <div className="keyword-row detail-keywords">
          {article.keywords.map((keyword) => (
            <em key={keyword}>{keyword}</em>
          ))}
        </div>
      </section>
    </aside>
  );
}
