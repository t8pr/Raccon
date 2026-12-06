import { useTranslation } from "react-i18next";

import NfcCoil from "../../../shared/ui/NfcCoil/NfcCoil";
import { getModeLabel, normalizeMode, MODE } from "../../../shared/constants/modes";
// نفس ألوان وأشكال بطاقة المتجر (pack-card)
import "../../../shared/ui/ExperiencePackCard/ExperiencePackCard.css";

/*
  بطاقة الحزمة في صفحة الاستلام: الطريقة، عدد القطع، وسطر يشرح الطريقة.
  للعرض فقط (بدون زر). taken: الحزمة لحساب ثاني، فتطلع باهتة.
*/
export default function PackPreview({ pack, taken = false }) {
  const { t } = useTranslation();
  const open = normalizeMode(pack.mode) === MODE.OPEN;

  return (
    <div
      className={`pack-card pack-card--${open ? "open" : "seq"} pack-card--store claim-pack ${taken ? "claim-pack--taken" : ""}`}
    >
      <NfcCoil bare line="var(--surface)" className="pack-card__coil" />

      <span className="pack-card__mode claim-pack__mode">
        <i aria-hidden="true" />
        {getModeLabel(pack.mode)}
      </span>

      <div className="pack-card__pieces claim-pack__pieces">
        <p className="pack-card__overline">{t("common.piecesCount")}</p>
        <p className="pack-card__number">{pack.tags_count}</p>
      </div>

      <p className="claim-pack__hint">
        {t(open ? "admin.create.modeOpenText" : "admin.create.modeSeqText")}
      </p>
    </div>
  );
}
