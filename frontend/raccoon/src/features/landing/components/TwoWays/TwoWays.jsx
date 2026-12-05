import { useTranslation } from "react-i18next";
import { SECTION_IDS } from "../../landingContent";
import useReveal from "../../hooks/useReveal";
import SectionHeader from "../SectionHeader/SectionHeader";
import "./TwoWays.css";

const MODES = ["sequential", "open"];

// Figma: Two ways to play — تذكرتين داكنتين بتوهج، وشريط تحت بالاستخدامات
export default function TwoWays() {
  const { t } = useTranslation();
  const ref = useReveal();

  return (
    <section className="two-ways landing-section" id={SECTION_IDS.modes} aria-labelledby="modes-title">
      <div className="landing-section__inner reveal" ref={ref}>
        <SectionHeader id="modes-title" chip={t("landing.modes.chip")} title={t("landing.modes.title")} />

        <div className="two-ways__grid">
          {MODES.map((key) => (
            <a key={key} href={`#${SECTION_IDS.packs}`} className={`mode-ticket mode-ticket--${key}`}>
              <div className="mode-ticket__top">
                <span className="mode-ticket__glow" aria-hidden="true" />
                <span className="mode-ticket__pill">
                  <span className="mode-ticket__dot" aria-hidden="true" />
                  {t(`landing.modes.${key}.title`)}
                </span>
                <h3 className="mode-ticket__lead">{t(`landing.modes.${key}.lead`)}</h3>
                <p className="mode-ticket__text">{t(`landing.modes.${key}.text`)}</p>
              </div>
              <div className="mode-ticket__bottom">
                <span>{t(`landing.modes.${key}.tags`)}</span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
