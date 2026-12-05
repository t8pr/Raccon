import { useTranslation } from "react-i18next";
import { SECTION_IDS } from "../../landingContent";
import useInView from "../../hooks/useInView";
import "./MobileOrderBar.css";

// شريط الطلب الثابت تحت (جوال فقط): يظهر بعد ما الهيرو يطلع من الشاشة،
// ويختفي لما نوصل قسم الحزم (لأن الأزرار هناك).
export default function MobileOrderBar() {
  const { t } = useTranslation();
  const heroVisible = useInView(SECTION_IDS.top);
  const packsVisible = useInView(SECTION_IDS.packs);
  const hidden = heroVisible || packsVisible;

  return (
    <div className={`order-bar ${hidden ? "" : "is-shown"}`} aria-hidden={hidden}>
      <a href={`#${SECTION_IDS.packs}`} className="ui-button ui-button--primary ui-button--full" tabIndex={hidden ? -1 : 0}>
        {t("landing.nav.order")}
      </a>
    </div>
  );
}
