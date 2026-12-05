import { useId } from "react";
import { useTranslation } from "react-i18next";
import Button from "../../../shared/ui/Button/Button";
import FilterBar from "../../../shared/ui/FilterBar/FilterBar";
import InlineMessage from "../../../shared/ui/InlineMessage/InlineMessage";
import LogoLoader from "../../../shared/ui/PageLoader/LogoLoader";

export const useAnalyticsT = () =>
  useTranslation(undefined, { keyPrefix: "admin.analytics" });

export function Section({
  title,
  heading: Heading = "h3",
  action,
  className = "",
  children,
}) {
  const id = useId();
  return (
    <section className={`section-block ${className}`} aria-labelledby={id}>
      <div className="section-head">
        <Heading id={id}>{title}</Heading>
        {action}
      </div>
      {children}
    </section>
  );
}

export function SummaryCard({ title, stats, chart }) {
  const { t } = useAnalyticsT();

  const list = (
    <ul className={chart ? "stat-list" : "stat-list stat-row"}>
      {stats.map(({ icon: Icon, value, label }) => (
        <li key={label} className={Icon ? undefined : "no-icon"}>
          {Icon && (
            <span className="stat-icon" aria-hidden="true">
              <Icon size={18} />
            </span>
          )}
          <strong>{value}</strong>
          <span className="muted">{label}</span>
        </li>
      ))}
    </ul>
  );

  return (
    <Section
      title={title}
      className="box"
      action={<span className="muted">{t("sinceStart")}</span>}
    >
      {chart ? (
        <div className="summary-body">
          {list}
          <div className="summary-chart">{chart}</div>
        </div>
      ) : (
        list
      )}
    </Section>
  );
}

export function Tabs({ tabs, value, onChange }) {
  const { t } = useAnalyticsT();
  return (
    <div className="tabs">
      <FilterBar
        filters={tabs}
        value={value}
        onChange={onChange}
        label={t("sectionsLabel")}
      />
    </div>
  );
}

export function ChipToggle({ options, value, onChange, label }) {
  return (
    <div className="chip-toggle" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Table({ className = "", children }) {
  return (
    <div className="users-table-wrap">
      <table className={`users-table data-table ${className}`}>
        {children}
      </table>
    </div>
  );
}

export function MetricTable({ title, rows }) {
  const { t } = useAnalyticsT();
  return (
    <Section title={title}>
      <Table className="metric-table">
        <thead>
          <tr>
            <th scope="col">{t("metric")}</th>
            <th scope="col">{t("value")}</th>
            <th scope="col">{t("description")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([key, value]) => (
            <tr key={key}>
              <th scope="row">{t(`platform.${key}`)}</th>
              <td className="cell-value">{value}</td>
              <td className="muted">{t(`hints.${key}`)}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    </Section>
  );
}

export function LoadState({ query, children }) {
  const { t, i18n } = useAnalyticsT();

  if (query.isPending) {
    return (
      <LogoLoader label={t("loading")} />
    );
  }

  if (query.isError) {
    return (
      <div className="load-error">
        <InlineMessage type="error" message={t("loadFailed")} />
        <Button variant="outline" onClick={() => query.refetch()}>
          {i18n.t("common.tryAgain")}
        </Button>
      </div>
    );
  }

  return children(query.data);
}

const numberFormat = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
});

export function formatNumber(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value)))
    return "—";
  return numberFormat.format(Number(value));
}

export function formatPercent(value) {
  if (value === null || value === undefined) return "—";
  return `${formatNumber(value)}%`;
}

export function formatTime(value) {
  if (!value) return null;
  const match = /^(\d{4}-\d{2}-\d{2}) (\d{1,2}):(\d{2}) ?(AM|PM)$/i.exec(
    value.trim(),
  );
  if (!match) return value;
  const [, date, rawHour, minute, period] = match;
  let hour = Number(rawHour) % 12;
  if (period.toUpperCase() === "PM") hour += 12;
  return `${date} ${String(hour).padStart(2, "0")}:${minute}`;
}

export function shortDay(date) {
  return typeof date === "string" && date.length >= 10
    ? date.slice(5, 10)
    : date;
}

export function isSequential(mode) {
  return ["seq", "sequential"].includes(String(mode).toLowerCase());
}
