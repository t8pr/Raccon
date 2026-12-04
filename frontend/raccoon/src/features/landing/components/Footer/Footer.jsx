import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Mark from "../../../../assets/Mark.png";
import { LINKS, NAV_LINKS, SOCIALS } from "../../landingContent";
import { LinkedInIcon, TikTokIcon, XIcon } from "../BrandIcons/BrandIcons";
import "./Footer.css";

const SOCIAL_ICONS = { linkedin: LinkedInIcon, x: XIcon, tiktok: TikTokIcon };

// Figma: Footer — داكن: اللوقو والجملة، روابط راكون وحسابك، أيقونات تابعنا، وتحت الحقوق والروابط القانونية
export default function Footer() {
  const { t } = useTranslation();
  const legal = [
    { url: LINKS.privacy, key: "privacy" },
    { url: LINKS.terms, key: "terms" },
    { url: LINKS.shipping, key: "shipping" },
    { url: LINKS.contact, key: "contact" },
  ].filter((link) => link.url);

  return (
    <footer className="landing-footer">
      <div className="landing-footer__inner">
        <div className="landing-footer__brand">
          <img src={Mark} alt="" />
          <p>{t("landing.footer.tagline")}</p>
        </div>

        <nav className="landing-footer__col" aria-label={t("landing.footer.raccon")}>
          <h2>{t("landing.footer.raccon")}</h2>
          <ul>
            {NAV_LINKS.filter((link) => link.key !== "forWho").map((link) => (
              <li key={link.id}>
                <a href={`#${link.id}`}>{t(`landing.nav.${link.key}`)}</a>
              </li>
            ))}
          </ul>
        </nav>

        <nav className="landing-footer__col" aria-label={t("landing.footer.account")}>
          <h2>{t("landing.footer.account")}</h2>
          <ul>
            <li>
              <Link to="/login">{t("landing.footer.login")}</Link>
            </li>
            <li>
              <Link to="/register">{t("landing.footer.register")}</Link>
            </li>
            <li>
              <Link to="/packages">{t("landing.footer.claim")}</Link>
            </li>
          </ul>
        </nav>

        <div className="landing-footer__col">
          <h2>{t("landing.footer.follow")}</h2>
          <ul className="landing-footer__socials">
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
      </div>

      <div className="landing-footer__bottom">
        <p>{t("landing.footer.rights")}</p>
        {legal.length > 0 && (
          <ul>
            {legal.map((link) => (
              <li key={link.key}>
                <a href={link.url}>{t(`landing.footer.${link.key}`)}</a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </footer>
  );
}
