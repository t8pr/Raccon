import { useTranslation } from "react-i18next";

const ITEMS = [
  { key: "unsaved", dot: "empty" },
  { key: "current", dot: "current" },
  { key: "ready", dot: "saved" },
  { key: "trapped", dot: "trap", trapsOnly: true },
];

export default function TagLegend({ supportsTraps = false }) {
  const { t } = useTranslation();
  return (
    <div className="tag-legend" aria-label={t("customization.legend.label")}>
      {ITEMS.filter((item) => supportsTraps || !item.trapsOnly).map((item) => (
        <span key={item.key}>
          <i
            className={`tag-legend__dot tag-legend__dot--${item.dot}`}
            aria-hidden="true"
          />
          {t(`customization.legend.${item.key}`)}
        </span>
      ))}
    </div>
  );
}
