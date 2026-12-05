import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Minus, Plus } from "lucide-react";
import { SECTION_IDS } from "../../landingContent";
import useReveal from "../../hooks/useReveal";
import SectionHeader from "../SectionHeader/SectionHeader";
import "./Faq.css";

// أسئلة شائعة: سؤال واحد مفتوح بالمرة (أول سؤال مفتوح افتراضيًا)
export default function Faq() {
  const { t } = useTranslation();
  const ref = useReveal();
  const [open, setOpen] = useState(0);
  const items = t("landing.faq.items", { returnObjects: true });

  return (
    <section className="faq landing-section" id={SECTION_IDS.faq} aria-labelledby="faq-title">
      <div className="faq__inner landing-section__inner reveal" ref={ref}>
        <SectionHeader id="faq-title" pill chip={t("landing.faq.chip")} title={t("landing.faq.title")} />

        <ul className="faq__list">
          {Array.isArray(items) &&
            items.map((item, index) => {
              const isOpen = open === index;
              const answerId = `faq-answer-${index}`;
              return (
                <li key={item.q} className={`faq__item ${isOpen ? "is-open" : ""}`}>
                  <h3 className="faq__q">
                    <button type="button" aria-expanded={isOpen} aria-controls={answerId} onClick={() => setOpen(isOpen ? -1 : index)}>
                      <span>{item.q}</span>
                      <span className="faq__icon" aria-hidden="true">{isOpen ? <Minus size={16} /> : <Plus size={16} />}</span>
                    </button>
                  </h3>
                  <div id={answerId} className="faq__a" hidden={!isOpen}>
                    <p>{item.a}</p>
                  </div>
                </li>
              );
            })}
        </ul>
      </div>
    </section>
  );
}
