import type { ReactNode } from "react";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
export function PageTitle({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <header className="page-heading">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </header>
  );
}
export function Back({
  to = "/learn",
  children = "К урокам",
}: {
  to?: string;
  children?: ReactNode;
}) {
  return (
    <Link className="text-button back" to={to}>
      <ArrowLeft size={17} />
      {children}
    </Link>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}
export function Row({
  to,
  code,
  title,
  description,
  end,
}: {
  to: string;
  code: ReactNode;
  title: string;
  description?: string;
  end?: ReactNode;
}) {
  return (
    <Link className="list-row" to={to}>
      <span className="row-code">{code}</span>
      <div className="row-copy">
        <h3>{title}</h3>
        {description && <p>{description}</p>}
      </div>
      {end && <span className="row-end">{end}</span>}
      <ChevronRight size={18} />
    </Link>
  );
}
export function Meter({ value, max }: { value: number; max: number }) {
  return (
    <div
      className="meter"
      role="progressbar"
      aria-label="Прогресс"
      aria-valuenow={value}
      aria-valuemax={max}
      aria-valuemin={0}
    >
      <div
        style={{ width: `${Math.min(100, max ? (value / max) * 100 : 0)}%` }}
      />
    </div>
  );
}
