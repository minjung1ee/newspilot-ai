import type { ReactElement } from "react";

type IconName =
  | "archive"
  | "bookmark"
  | "chat"
  | "check"
  | "chevron"
  | "clock"
  | "dashboard"
  | "error"
  | "filter"
  | "inbox"
  | "plus"
  | "search"
  | "send"
  | "spark";

export function Icon({ name }: { name: IconName }) {
  const common = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  const paths: Record<IconName, ReactElement> = {
    archive: (
      <>
        <rect x="4" y="4" width="16" height="16" rx="3" />
        <path d="M8 9h8M8 13h5" />
      </>
    ),
    bookmark: <path d="M7 4h10v16l-5-3-5 3V4Z" />,
    chat: (
      <>
        <path d="M5 6h14v10H8l-3 3V6Z" />
        <path d="M9 10h6M9 13h4" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    chevron: <path d="m9 6 6 6-6 6" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="8" />
        <path d="M12 8v4l3 2" />
      </>
    ),
    dashboard: (
      <>
        <rect x="4" y="4" width="7" height="7" rx="2" />
        <rect x="13" y="4" width="7" height="7" rx="2" />
        <rect x="4" y="13" width="7" height="7" rx="2" />
        <rect x="13" y="13" width="7" height="7" rx="2" />
      </>
    ),
    error: (
      <>
        <circle cx="12" cy="12" r="8" />
        <path d="M12 8v5M12 16h.01" />
      </>
    ),
    filter: <path d="M4 6h16M7 12h10M10 18h4" />,
    inbox: (
      <>
        <path d="M5 5h14l2 9v4H3v-4l2-9Z" />
        <path d="M3 14h6l1 2h4l1-2h6" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m16 16 4 4" />
      </>
    ),
    send: <path d="m4 11 15-7-7 16-2-7-6-2Z" />,
    spark: (
      <>
        <path d="M12 3v5M12 16v5M3 12h5M16 12h5" />
        <path d="m6 6 3 3M15 15l3 3M18 6l-3 3M9 15l-3 3" />
      </>
    ),
  };

  return <svg {...common}>{paths[name]}</svg>;
}
