import type { ViewMode } from "../types/types";
import { Icon } from "./Icon";

const navItems: Array<{
  id: ViewMode;
  icon: Parameters<typeof Icon>[0]["name"];
  label: string;
}> = [
  { id: "dashboard", icon: "dashboard", label: "대시보드" },
  { id: "chat", icon: "chat", label: "AI 챗봇" },
  { id: "archive", icon: "archive", label: "전체 기사" },
  { id: "saved", icon: "bookmark", label: "보관함" },
];

export function Sidebar({
  selectedView,
  onViewChange,
}: {
  selectedView: ViewMode;
  onViewChange: (view: ViewMode) => void;
}) {
  return (
    <aside className="sidebar" aria-label="NewsPilot AI navigation">
      <a className="brand-mark" href="#top" aria-label="NewsPilot AI 홈">
        N
      </a>
      <nav className="side-nav" aria-label="주요 메뉴">
        {navItems.map((item) => (
          <button
            className={selectedView === item.id ? "active" : ""}
            key={item.id}
            type="button"
            onClick={() => onViewChange(item.id)}
          >
            <Icon name={item.icon} />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </aside>
  );
}
