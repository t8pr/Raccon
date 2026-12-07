import ClassTag from "./ClassTag";
import TagLegend from "./TagLegend";
import { getTrapType } from "../utils/tagForm";
import { useTranslation } from "react-i18next";

/*
  قائمة القطع: شريط «القطع الجاهزة»، شبكة القطع، ودليل الألوان.
  children: ما يظهر تحت القائمة (إعدادات الجولة).

  القطعة تظهر «قيد التعديل» إذا كانت هي المختارة، والباقة قابلة للتخصيص،
  وفيها تغييرات غير محفوظة أو لم تُحفظ من قبل.
*/
export default function TagSelector({
  tags,
  selectedTagId,
  configuredCount,
  canCustomize,
  hasChanges,
  supportsTraps,
  disabled,
  onSelect,
  children,
}) {
  const { t } = useTranslation();
  return (
    <section className="Tag-Selector">
      <div className="tag-progress__label">
        <span>{t("customization.readyPieces")}</span>

        <strong>
          {t("customization.readyCount", {
            done: configuredCount,
            total: tags.length,
          })}
        </strong>
      </div>

      <progress
        className="tag-progress"
        value={configuredCount}
        max={Math.max(tags.length, 1)}
        aria-label={t("customization.readyPieces")}
      />

      <div className="class-tag-grid">
        {tags.map((tag) => (
          <ClassTag
            key={tag.tag_id}
            number={tag.sequence_num}
            configured={Boolean(tag.is_configured)}
            selected={selectedTagId === tag.tag_id} // boolean
            editing={selectedTagId === tag.tag_id && canCustomize}
            trapType={getTrapType(tag)}
            disabled={disabled}
            onClick={() => onSelect(tag)}
          />
        ))}
      </div>

      <TagLegend supportsTraps={supportsTraps} />

      {children}
    </section>
  );
}
