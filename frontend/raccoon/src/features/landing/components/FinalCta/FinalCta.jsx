import { useTranslation } from "react-i18next";
import Mark from "../../../../assets/Mark.png";
import { LINKS, SECTION_IDS } from "../../landingContent";
import useReveal from "../../hooks/useReveal";
import "./FinalCta.css";

// Figma: Final CTA — قسم داكن بمنحنى أبيض فوق، وبطاقة بيضاء في المنتصف
export default function FinalCta() {
  const { t } = useTranslation();
  const ref = useReveal();

  return (
    <section className="final-cta" aria-labelledby="final-cta-title">
      <div className="final-cta__card reveal" ref={ref}>
        <span className="final-cta__arcs" aria-hidden="true" />
        <span className="final-cta__mark" aria-hidden="true">
          <img src={Mark} alt="" />
        </span>
        <h2 id="final-cta-title">{t("landing.finalCta.title")}</h2>
        <p>{t("landing.finalCta.text")}</p>
        <div className="final-cta__actions">
          <a href={`#${SECTION_IDS.packs}`} className="final-cta__primary">
            {t("landing.finalCta.cta")}
          </a>
          {LINKS.contact && (
            <a href={LINKS.contact} className="final-cta__outline">
              {t("landing.finalCta.contact")}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
