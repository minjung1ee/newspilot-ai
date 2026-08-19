import type { Article } from "../types/types";
import { StatCard } from "./StatCard";

export function Dashboard({ articles }: { articles: Article[] }) {
  const highPriority = articles.filter(
    (article) => article.priority === "high",
  ).length;
  const saved = articles.filter((article) => article.saved).length;
  const unread = articles.filter(
    (article) => article.status === "unread",
  ).length;
  const categories = [
    "정치",
    "경제",
    "사회",
    "생활/문화",
    "IT/과학",
    "세계",
  ] as const;

  return (
    <section className="dashboard-panel" aria-label="NewsPilot dashboard">
      <div className="section-heading">
        <div>
          <h2>오늘의 리서치 현황</h2>
          <p>
            저장한 기사 흐름을 카테고리, 우선순위, 읽기 상태로 빠르게
            확인합니다.
          </p>
        </div>
      </div>

      <div className="stat-grid">
        <StatCard
          label="전체 기사"
          value={articles.length}
          helper="아카이브 누적"
        />
        <StatCard
          label="중요 기사"
          value={highPriority}
          helper="high priority"
        />
        <StatCard label="보관함" value={saved} helper="다시 볼 기사" />
        <StatCard label="미읽음" value={unread} helper="읽기 대기" />
      </div>

      <div className="analytics-grid">
        <article className="chart-card">
          <h3>카테고리 분포</h3>
          <div className="bar-list">
            {categories.map((category) => {
              const count = articles.filter(
                (article) => article.category === category,
              ).length;
              const width = Math.max(
                10,
                (count / Math.max(1, articles.length)) * 100,
              );
              return (
                <div className="bar-row" key={category}>
                  <span>{category}</span>
                  <div>
                    <i style={{ width: `${width}%` }} />
                  </div>
                  <strong>{count}</strong>
                </div>
              );
            })}
          </div>
        </article>

        <article className="chart-card">
          <h3>AI 인사이트 큐</h3>
          <ul className="insight-list">
            <li>정책/AI 카테고리 기사는 우선순위를 높게 두고 추적하세요.</li>
            <li>보관함에 저장된 글은 주간 리포트 후보로 묶기 좋습니다.</li>
            <li>
              미읽음 기사를 줄이면 챗봇 답변의 컨텍스트 품질이 올라갑니다.
            </li>
          </ul>
        </article>
      </div>
    </section>
  );
}
