import type { ReactNode } from "react";

export function StatCard({
  label,
  value,
  helper,
  children,
}: {
  label: string;
  value: string | number;
  helper: string;
  children?: ReactNode;
}) {
  return (
    <article className="stat-card">
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
        <p>{helper}</p>
      </div>
      {children}
    </article>
  );
}
