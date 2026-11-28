import NfcCoil from "../../../shared/ui/NfcCoil/NfcCoil";
import "../../../shared/ui/ExperiencePackCard/ExperiencePackCard.css";
import { getModeLabel } from "../../../shared/constants/modes";
import { getPackageTone, UNTITLED } from "../packageItems";
import { useTranslation } from "react-i18next";

/*
  بطاقة جولة بنفس ستايل بطاقة المتجر (ExperiencePackCard، pack-card--store):
  ملف الـNFC في الزاوية، الاسم وشريحة الطريقة فوق، عدد القطع في الوسط، وزر «تخصيص» بعرض البطاقة.
  الفرق عن المتجر: اسم الجولة ظاهر، والزر «تخصيص» بدل «شراء · السعر».
  event-pack--{tone} تبقى للون الطريقة غير المعروفة وللاختبارات.
*/
export default function EventPackCard({ pkg, onOpen }) {
  const { t } = useTranslation();
  const tone = getPackageTone(pkg.mode);
  const name = pkg.name === UNTITLED ? t("packages.untitled") : pkg.name;
  // الطريقة غير المعروفة تاخذ شكل التسلسلي مع لون محايد (event-pack--unknown)
  const cardTone = tone === "open" ? "open" : "seq";

  return (
    <article
      className={`pack-card pack-card--${cardTone} pack-card--store event-pack event-pack--${tone}`}
      aria-labelledby={`package-title-${pkg.id}`}
    >
      <NfcCoil bare line="var(--surface)" className="pack-card__coil" />

      <div className="event-pack__heading">
        <h2 id={`package-title-${pkg.id}`}>
          <bdi>{name}</bdi>
        </h2>
        <span className="pack-card__mode">
          <i aria-hidden="true" />
          {getModeLabel(pkg.mode)}
        </span>
      </div>

      <div className="pack-card__pieces">
        <p className="pack-card__overline">{t("common.piecesCount")}</p>
        <p className="pack-card__number">{pkg.pieces ?? "—"}</p>
      </div>

      <button
        type="button"
        className="pack-card__buy"
        onClick={() => onOpen(pkg)}
        aria-label={t("packages.customizeNamed", { name })}
      >
        {t("packages.customize")}
      </button>
    </article>
  );
}
