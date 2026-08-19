import { create } from "zustand";
import { seedArticles } from "../data/articles";
import type { Article, ArticleStatus, ViewMode } from "../types/types";

interface ArchiveState {
  articles: Article[];
  activeArticleId: string;
  categoryFilter: "All" | Article["category"];
  query: string;
  selectedContextIds: string[];
  selectedView: ViewMode;
  addArticle: (article: Article) => void;
  addArticles: (articles: Article[]) => void;
  setActiveArticle: (id: string) => void;
  setCategoryFilter: (category: ArchiveState["categoryFilter"]) => void;
  setQuery: (query: string) => void;
  setSelectedView: (view: ViewMode) => void;
  toggleContextArticle: (id: string) => void;
  toggleSaved: (id: string) => void;
  updateStatus: (id: string, status: ArticleStatus) => void;
}

export const useArchiveStore = create<ArchiveState>((set) => ({
  articles: seedArticles,
  activeArticleId: seedArticles[0].id,
  categoryFilter: "IT/과학",
  query: "",
  selectedContextIds: [],
  selectedView: "dashboard",
  addArticle: (article) =>
    set((state) => ({
      articles: [article, ...state.articles],
      activeArticleId: article.id,
      selectedView: "archive",
    })),
  addArticles: (articles) =>
    set((state) => {
      const existingIds = new Set(state.articles.map((article) => article.id));
      const existingUrls = new Set(
        state.articles.map((article) => article.url),
      );
      const freshArticles = articles.filter(
        (article) =>
          !existingIds.has(article.id) && !existingUrls.has(article.url),
      );

      return {
        articles: [...freshArticles, ...state.articles],
        activeArticleId: freshArticles[0]?.id || state.activeArticleId,
      };
    }),
  setActiveArticle: (id) => set({ activeArticleId: id }),
  setCategoryFilter: (categoryFilter) => set({ categoryFilter }),
  setQuery: (query) => set({ query }),
  setSelectedView: (selectedView) => set({ selectedView }),
  toggleContextArticle: (id) =>
    set((state) => {
      const isSelected = state.selectedContextIds.includes(id);
      return {
        selectedContextIds: isSelected
          ? state.selectedContextIds.filter((selectedId) => selectedId !== id)
          : [...state.selectedContextIds, id],
      };
    }),
  toggleSaved: (id) =>
    set((state) => ({
      articles: state.articles.map((article) =>
        article.id === id ? { ...article, saved: !article.saved } : article,
      ),
    })),
  updateStatus: (id, status) =>
    set((state) => ({
      articles: state.articles.map((article) =>
        article.id === id ? { ...article, status } : article,
      ),
    })),
}));
