import { useTranslation } from "react-i18next";
import { Check } from "lucide-react";
import HeroScanAnimation from "../../../auth/components/HeroScanAnimation";
import { SECTION_IDS } from "../../landingContent";
import useReveal from "../../hooks/useReveal";
import "./InAction.css";

// "راكون من الداخل": حركة غيداء (امسح القطعة) بخلفية فاتحة + 3 نقاط
export default function InAction() {
  const { t } = useTranslation();
  const ref = useReveal();
  const points = t("landing.inAction.points", { returnObjects: true });

  return (
    <section className="in-action landing-section" id={SECTION_IDS.inAction} aria-labelledby="in-action-title">
      <div className="in-action__inner landing-section__inner reveal" ref={ref}>
        <div className="in-action__media-col">
          <div className="in-action__media">
            <HeroScanAnimation />
          </div>
          <p className="in-action__flow">{t("landing.inAction.flow")}</p>
        </div>

        <div className="in-action__text">
          <p className="in-action__chip">{t("landing.inAction.chip")}</p>
          <h2 className="in-action__title" id="in-action-title">
            {t("landing.inAction.titleLine1")}
            <br />
            <span>{t("landing.inAction.titleLine2")}</span>
          </h2>
          <p className="in-action__lead">{t("landing.inAction.text")}</p>

          <ul className="in-action__points">
            {Array.isArray(points) &&
              points.map((point) => (
                <li key={point}>
                  <Check size={16} aria-hidden="true" />
                  {point}
                </li>
              ))}
          </ul>

          <div className="in-action__actions">
            <a href={`#${SECTION_IDS.packs}`} className="ui-button ui-button--primary">
              {t("landing.inAction.cta")}
            </a>
          </div>

        </div>
      </div>
    </section>
  );
}
