// Auth-v5 shell (Figma: Auth/Shell · Laptop 1440 / Auth/Shell · iPhone 390).
// Laptop: one split card — the form on one half, the mint visual panel with the
// logo mark, a serif headline and the illustration on the other.
// Phone: the visual becomes a 250px strip on top, the form flows under it.
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import AuthIllustration from "./AuthIllustration";
import RacconMark from "./RacconMark";
import { LanguageButton } from "./ui";
import "./auth-v5.css";

export default function AuthShell({ headline, children, stepKey }) {
  const { t } = useTranslation();
  const lines = String(headline || "").split("\n");

  return (
    <div className="auth5">
      <div className="auth5-card">
        <section className="auth5-form" aria-labelledby="auth5-title">
          <div className="auth5-form__top">
            <LanguageButton />
          </div>
          {/* key → each step fades in */}
          <div className="auth5-form__inner" key={stepKey}>
            {children}
          </div>
        </section>

        <aside className="auth5-visual">
          <Link
            to="/"
            className="auth5-visual__logo"
            aria-label={t("common.backToHome", "Back to home")}
          >
            <RacconMark />
          </Link>
          <p className="auth5-visual__headline" aria-hidden="true">
            {lines.map((line, i) => (
              <span key={i}>{line}</span>
            ))}
          </p>
          <AuthIllustration className="auth5-visual__art auth5-visual__art--panel" variant="panel" />
          <AuthIllustration className="auth5-visual__art auth5-visual__art--strip" variant="strip" />
        </aside>
      </div>
    </div>
  );
}