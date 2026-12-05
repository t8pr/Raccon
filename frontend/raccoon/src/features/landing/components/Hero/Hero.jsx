import { useTranslation } from "react-i18next";
import { avatarImages } from "../../../../shared/constants/avatarImages";
import { SECTION_IDS, SHOW_CHARACTERS } from "../../landingContent";
import "./Hero.css";

// الشخصيات حول القطعة (Figma: منتو فوق، دهم فوق ثاني، غمدة تحت، صخر تحت ثاني)
const AROUND = [
  { id: 3, pos: "a" },
  { id: 1, pos: "b" },
  { id: 2, pos: "c" },
  { id: 4, pos: "d" },
];

// أول قسم: خلفية داكنة بتوهج بنفسجي، العنوان، وقطعة NFC بحلقات الإشارة
export default function Hero() {
  const { t } = useTranslation();

  return (
    <section className="hero" id={SECTION_IDS.top} aria-labelledby="hero-title">
      <span className="hero__glow hero__glow--a" aria-hidden="true" />
      <span className="hero__glow hero__glow--b" aria-hidden="true" />

      <div className="hero__inner">
        <div className="hero__text">
          <h1 className="hero__title" id="hero-title">
            {t("landing.hero.titleLine1")}
            <br />
            <span>{t("landing.hero.titleLine2")}</span>
          </h1>
          <p className="hero__subtitle">{t("landing.hero.subtitle")}</p>
          <div className="hero__actions">
            <a href={`#${SECTION_IDS.packs}`} className="hero__cta">
              {t("landing.hero.cta")}
            </a>
            <a href={`#${SECTION_IDS.inAction}`} className="hero__secondary">
              {t("landing.hero.secondary")}
            </a>
          </div>
        </div>

        <div className="hero__visual" aria-hidden="true">
          <div className="hero__tag">
            <span className="hero__ring hero__ring--1" />
            <span className="hero__ring hero__ring--2" />
            <span className="hero__ring hero__ring--3" />
            <span className="hero__disc">
              <span className="hero__disc-ring" />
              <span className="hero__disc-ring hero__disc-ring--2" />
              <span className="hero__disc-ring hero__disc-ring--3" />
              <span className="hero__chip-square" />
            </span>
          </div>
          <span className="hero__badge">{t("landing.hero.badge")}</span>
          {SHOW_CHARACTERS &&
            AROUND.map(({ id, pos }) => (
              <span key={id} className={`hero__char hero__char--${pos}`}>
                <img src={avatarImages[id]} alt="" />
              </span>
            ))}
        </div>
      </div>
    </section>
  );
}
