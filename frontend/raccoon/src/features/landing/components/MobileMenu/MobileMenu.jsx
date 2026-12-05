import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Globe, X } from "lucide-react";
import { useAuth } from "../../../../shared/auth/AuthContext";
import { NAV_LINKS, SECTION_IDS, SOCIALS } from "../../landingContent";
import { LinkedInIcon, TikTokIcon, XIcon } from "../BrandIcons/BrandIcons";
import "./MobileMenu.css";

const SOCIAL_ICONS = { linkedin: LinkedInIcon, x: XIcon, tiktok: TikTokIcon };

// قائمة الجوال: قائمة جانبية داكنة تطلع من اليمين (بالعربي). Esc يسكّرها، والضغط على أي رابط يسكّرها ثم ينتقل.
export default function MobileMenu({ open, onClose }) {
  const { t, i18n } = useTranslation();
  const next = i18n.resolvedLanguage === "ar" ? "en" : "ar";
  const { accessToken } = useAuth();
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const panel = panelRef.current;
    const focusables = panel.querySelectorAll("a, button");
    focusables[0]?.focus();
    document.body.style.overflow = "hidden";

    function onKey(event) {
      if (event.key === "Escape") onClose();
      // نخلي التركيز داخل القائمة (focus trap)
      if (event.key === "Tab" && focusables.length) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
    {/* خلفية معتمة ورا القائمة: الضغط عليها يسكّر القائمة */}
    <div className="landing-menu__backdrop" onClick={onClose} aria-hidden="true" />
    <div className="landing-menu" id="landing-mobile-menu" role="dialog" aria-modal="true" aria-label={t("landing.nav.label")} ref={panelRef}>
      <button type="button" className="landing-menu__close" aria-label={t("landing.nav.closeMenu")} onClick={onClose}>
        <X size={24} aria-hidden="true" />
      </button>

      <ul className="landing-menu__links">
        {NAV_LINKS.map((link) => (
          <li key={link.id}>
            <a href={`#${link.id}`} onClick={onClose}>
              {t(`landing.nav.${link.key}`)}
            </a>
          </li>
        ))}
      </ul>

      {/* تغيير اللغة + حسابات التواصل في سطر واحد */}
      <div className="landing-menu__extras">
        {/* أيقونة بس؛ اسمها لقارئ الشاشة («English» / «العربية») */}
        <button
          type="button"
          className="landing-menu__lang"
          lang={next}
          aria-label={t("language.switchTo")}
          title={t("language.switchTo")}
          onClick={() => i18n.changeLanguage(next)}
        >
          <Globe size={22} aria-hidden="true" />
        </button>

        <ul className="landing-menu__socials">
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
      </div>

      <div className="landing-menu__actions">
        <a href={`#${SECTION_IDS.packs}`} className="ui-button ui-button--primary ui-button--full" onClick={onClose}>
          {t("landing.nav.order")}
        </a>
        <Link to={accessToken ? "/home" : "/login"} className="ui-button ui-button--outline ui-button--full">
          {t(accessToken ? "landing.nav.account" : "landing.nav.login")}
        </Link>
      </div>
    </div>
    </>
  );
}
