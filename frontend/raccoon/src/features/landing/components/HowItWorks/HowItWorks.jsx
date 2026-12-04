import { useTranslation } from "react-i18next";
import { SECTION_IDS } from "../../landingContent";
import useReveal from "../../hooks/useReveal";
import SectionHeader from "../SectionHeader/SectionHeader";
import "./HowItWorks.css";

// Figma: How it works · tickets — 5 تذاكر: رقم كبير + وصف فوق، وشريط ملون باسم الخطوة تحت
export default function HowItWorks() {
  const { t } = useTranslation();
  const ref = useReveal();
  const steps = t("landing.how.steps", { returnObjects: true });

  return (
    <section className="how landing-section" id={SECTION_IDS.how} aria-labelledby="how-title">
      <div className="landing-section__inner reveal" ref={ref}>
        <SectionHeader id="how-title" chip={t("landing.how.chip")} title={t("landing.how.title")} />

        <ol className="how__steps">
          {Array.isArray(steps) &&
            steps.map((step, index) => {
              const last = index === steps.length - 1;
              return (
                <li key={step.title} className={`how-ticket${last ? " how-ticket--last" : ""}`}>
                  <div className="how-ticket__top">
                    <span className="how-ticket__number" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <p className="how-ticket__text">{step.text}</p>
                  </div>
                  <div className="how-ticket__bottom">
                    <h3 className="how-ticket__title">{step.title}</h3>
                  </div>
                </li>
              );
            })}
        </ol>
      </div>
    </section>
  );
}
