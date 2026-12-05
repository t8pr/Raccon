import { useTranslation } from "react-i18next";
import { LINKS, SECTION_IDS } from "../../landingContent";
import useReveal from "../../hooks/useReveal";
import SectionHeader from "../SectionHeader/SectionHeader";
import "./Story.css";

// Figma: Project story — قسم فاتح، النص في المنتصف، و3 أزرار (الرابط الفاضي ما ينعرض)
export default function Story() {
  const { t } = useTranslation();
  const ref = useReveal();
  const links = [
    { url: LINKS.site, label: t("landing.story.tryIt"), primary: true },
    { url: LINKS.repo, label: t("landing.story.repo") },
    { url: LINKS.demo, label: t("landing.story.demo") },
  ].filter((link) => link.url);

  return (
    <section className="story landing-section" id={SECTION_IDS.story} aria-labelledby="story-title">
      <div className="story__inner landing-section__inner reveal" ref={ref}>
        <SectionHeader id="story-title" chip={t("landing.story.chip")} title={t("landing.story.title")} />
        <p className="story__text">{t("landing.story.text")}</p>
        <div className="story__links">
          {links.map((link) => (
            <a
              key={link.url}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`story__link${link.primary ? " story__link--primary" : ""}`}
            >
              {link.label}
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
