import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Globe, Menu } from "lucide-react";
import Mark from "../../../../assets/Mark.png";
import { useAuth } from "../../../../shared/auth/AuthContext";
import { NAV_LINKS, SECTION_IDS, SOCIALS } from "../../landingContent";
import { LinkedInIcon, TikTokIcon, XIcon } from "../BrandIcons/BrandIcons";
import useActiveSection from "../../hooks/useActiveSection";
import MobileMenu from "../MobileMenu/MobileMenu";
import "./LandingNav.css";

const SECTION_LIST = NAV_LINKS.map((link) => link.id);
const SOCIAL_ICONS = { linkedin: LinkedInIcon, x: XIcon, tiktok: TikTokIcon };

// الناف بار: كبسولة داكنة ثابتة فوق (Figma: Nav). في الجوال تختفي الروابط ويظهر زر القائمة.
export default function LandingNav() {
  const { t, i18n } = useTranslation();
  const { accessToken } = useAuth();
  const active = useActiveSection(SECTION_LIST);
  const [menuOpen, setMenuOpen] = useState(false);
  const next = i18n.resolvedLanguage === "ar" ? "en" : "ar";

  return (
    <header className="landing-nav">
      <nav className="landing-nav__bar" aria-label={t("landing.nav.label")}>
        <a href={`#${SECTION_IDS.top}`} className="landing-nav__brand" aria-label={t("landing.nav.home")}>
          <img src={Mark} alt="" />
        </a>

        {/* حسابات التواصل جنب الشعار (اللابتوب بس؛ في الجوال تحت في القائمة) */}
        <ul className="landing-nav__socials">
          {SOCIALS.map((social) => {
            const Icon = SOCIAL_ICONS[social.key];
            return (
              <li key={social.key}>
                <a href={social.url} target="_blank" rel="noopener noreferrer" aria-label={`${social.label} @racconhq`}>
                  {Icon ? <Icon /> : social.label}
                </a>
              </li>
            );
          })}
        </ul>

        <ul className="landing-nav__links">
          {NAV_LINKS.map((link) => (
            <li key={link.id}>
              <a
                href={`#${link.id}`}
                className={active === link.id ? "is-active" : undefined}
                aria-current={active === link.id ? "true" : undefined}
              >
                {t(`landing.nav.${link.key}`)}
              </a>
            </li>
          ))}
        </ul>

        <div className="landing-nav__actions">
          <button
            type="button"
            className="landing-nav__lang"
            lang={next}
            aria-label={t("language.switchTo")}
            title={t("language.switchTo")}
            onClick={() => i18n.changeLanguage(next)}
          >
            <Globe size={20} aria-hidden="true" />
          </button>
          <Link to={accessToken ? "/home" : "/login"} className="landing-nav__login">
            {t(accessToken ? "landing.nav.account" : "landing.nav.login")}
          </Link>
          <a href={`#${SECTION_IDS.packs}`} className="landing-nav__order">
            {t("landing.nav.order")}
          </a>
          <button
            type="button"
            className="landing-nav__menu-btn"
            aria-label={t("landing.nav.openMenu")}
            aria-expanded={menuOpen}
            aria-controls="landing-mobile-menu"
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={24} aria-hidden="true" />
          </button>
        </div>
      </nav>

      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </header>
  );
}
