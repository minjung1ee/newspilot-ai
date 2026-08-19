import React from "react";
import ReactDOM from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App";
import "./styles.scss";
import "./components/scss/App.scss";
import "./components/scss/Sidebar.scss";
import "./components/scss/NewsHome.scss";
import "./components/scss/NewsCard.scss";
import "./components/scss/Dashboard.scss";
import "./components/scss/StatCard.scss";
import "./components/scss/ArticleComposer.scss";
import "./components/scss/ArticleList.scss";
import "./components/scss/DetailPanel.scss";
import "./components/scss/ChatPanel.scss";

const queryClient = new QueryClient();

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>,
);
