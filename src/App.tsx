import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { ArticleComposer } from "./components/ArticleComposer";
import { ArticleList } from "./components/ArticleList";
import { ChatPanel } from "./components/ChatPanel";
import { DetailPanel } from "./components/DetailPanel";
import { Icon } from "./components/Icon";
import { NewsHome } from "./components/NewsHome";
import { Sidebar } from "./components/Sidebar";
import { fetchArchiveNews } from "./services/archiveNews";
import { useArchiveStore } from "./store/useArchiveStore";
import type { Article } from "./types/types";

const categories: Array<"All" | Article["category"]> = [
  "All",
  "정치",
  "경제",
  "사회",
  "생활/문화",
  "IT/과학",
  "세계",
];

export default function App() {
  const {
    activeArticleId,
    addArticle,
    addArticles,
    articles,
    categoryFilter,
    query,
    selectedContextIds,
    selectedView,
    setActiveArticle,
    setCategoryFilter,
    setQuery,
    setSelectedView,
    toggleContextArticle,
    toggleSaved,
    updateStatus,
  } = useArchiveStore();
  const archiveNewsQuery = useQuery({
    queryKey: ["archive-news"],
    queryFn: fetchArchiveNews,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (archiveNewsQuery.data?.length) {
      addArticles(archiveNewsQuery.data);
    }
  }, [addArticles, archiveNewsQuery.data]);

  const visibleArticles = useMemo(() => {
    return articles.filter((article) => {
      const categoryMatches =
        categoryFilter === "All" || article.category === categoryFilter;
      const text =
        `${article.title} ${article.summary} ${article.keywords.join(" ")}`.toLowerCase();
      const queryMatches = !query.trim() || text.includes(query.toLowerCase());
      const viewMatches =
        selectedView === "saved"
          ? article.saved
          : selectedView === "archive"
            ? article.status !== "archived"
            : true;

      return categoryMatches && queryMatches && viewMatches;
    });
  }, [articles, categoryFilter, query, selectedView]);

  const activeArticle =
    articles.find((article) => article.id === activeArticleId) ||
    visibleArticles[0];
  const selectedContextArticles = articles.filter((article) =>
    selectedContextIds.includes(article.id),
  );

  return (
    <div className="app-shell">
      <Sidebar selectedView={selectedView} onViewChange={setSelectedView} />

      <main className="workspace" id="top">
        <header className="topbar">
          <div className="search-box">
            <Icon name="search" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="기사, 키워드 검색"
            />
          </div>
        </header>

        {selectedView === "dashboard" ? (
          <NewsHome
            activeCategory={
              categoryFilter === "All" ? "IT/과학" : categoryFilter
            }
            articles={articles}
            onCategoryChange={setCategoryFilter}
            onImportArticles={addArticles}
            selectedContextIds={selectedContextIds}
            crawlerStatus={
              archiveNewsQuery.isLoading
                ? "수집 데이터 확인 중"
                : archiveNewsQuery.data?.length
                  ? `API 수집 기사 ${archiveNewsQuery.data.length}개 반영`
                  : "저장된 수집 기사 없음"
            }
            onSelectArticle={setActiveArticle}
            onToggleContextArticle={toggleContextArticle}
            onToggleSaved={toggleSaved}
          />
        ) : selectedView === "chat" ? (
          <ChatPanel
            articles={selectedContextArticles}
            fallbackArticles={articles.slice(0, 8)}
          />
        ) : (
          <div className="layout-grid">
            <section className="main-column">
              <ArticleComposer onAddArticle={addArticle} />
              <section className="archive-toolbar" aria-label="전체 기사 필터">
                <div>
                  <Icon name="filter" />
                  <strong>
                    {selectedView === "saved" ? "찜한 기사" : "전체 기사"}
                  </strong>
                </div>
                <div className="category-tabs">
                  {categories.map((category) => (
                    <button
                      className={categoryFilter === category ? "active" : ""}
                      type="button"
                      key={category}
                      onClick={() => setCategoryFilter(category)}
                    >
                      {category}
                    </button>
                  ))}
                </div>
              </section>
              <ArticleList
                activeArticleId={activeArticle?.id || ""}
                articles={visibleArticles}
                onSelectArticle={setActiveArticle}
                onToggleSaved={toggleSaved}
                onUpdateStatus={updateStatus}
              />
            </section>

            <DetailPanel article={activeArticle} />
          </div>
        )}
      </main>
    </div>
  );
}
