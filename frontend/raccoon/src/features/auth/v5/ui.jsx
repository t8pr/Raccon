// Small building blocks of the auth-v5 screens (Figma: auth-v5 · SSO flow).
import { useId, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Check, Mail, Globe } from "lucide-react";

// Pill input: label, optional +966 prefix, Show/Hide for passwords,
// "!" when there is an error and a check when the value is confirmed valid.
export function Field({
  label,
  type = "text",
  error = "",
  hint = "",
  success = false,
  prefix,
  inputRef,
  className = "",
  ...inputProps
}) {
  const { t } = useTranslation();
  const id = useId();
  const [shown, setShown] = useState(false);
  const isPassword = type === "password";
  const message = error || hint;
  const state = error ? "error" : success ? "success" : "";

  return (
    <div className={`auth5-field ${state && `auth5-field--${state}`} ${className}`}>
      {label && (
        <label className="auth5-field__label" htmlFor={id}>
          {label}
        </label>
      )}
      <div className="auth5-field__control">
        {error && (
          <span className="auth5-field__badge auth5-field__badge--error" aria-hidden="true">
            !
          </span>
        )}
        {!error && success && (
          <span className="auth5-field__badge auth5-field__badge--success" aria-hidden="true">
            <Check size={14} strokeWidth={3} />
          </span>
        )}
        {prefix && (
          <span className="auth5-field__prefix" dir="ltr">
            {prefix}
          </span>
        )}
        <input
          id={id}
          ref={inputRef}
          className="auth5-field__input"
          type={isPassword && shown ? "text" : type}
          aria-invalid={Boolean(error)}
          aria-describedby={message ? `${id}-msg` : undefined}
          {...inputProps}
        />
        {isPassword && (
          <button
            type="button"
            className="auth5-field__toggle"
            onClick={() => setShown((v) => !v)}
            aria-pressed={shown}
          >
            {shown ? t("auth.v5.hide") : t("auth.v5.show")}
          </button>
        )}
      </div>
      {message && (
        <p
          id={`${id}-msg`}
          className="auth5-field__message"
          role={error ? "alert" : undefined}
        >
          {message}
        </p>
      )}
    </div>
  );
}

// Buttons: primary (green, hard ink shadow) and outline. Renders a Link when `to` is set.
export function Btn({ variant = "primary", loading = false, disabled = false, to, children, className = "", ...rest }) {
  const cls = `auth5-btn auth5-btn--${variant} ${loading ? "auth5-btn--loading" : ""} ${className}`;
  if (to) {
    return (
      <Link to={to} className={cls} {...rest}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" className={cls} {...rest} disabled={loading || disabled} aria-busy={loading || undefined}>
      {loading && <span className="auth5-btn__spinner" aria-hidden="true" />}
      <span>{children}</span>
    </button>
  );
}

export function BackLink({ onClick, to }) {
  const { t } = useTranslation();
  const content = t("auth.v5.back");
  return to ? (
    <Link className="auth5-back" to={to}>
      {content}
    </Link>
  ) : (
    <button type="button" className="auth5-back" onClick={onClick}>
      {content}
    </button>
  );
}

// The email/username the user already typed, with a "Change" action.
export function IdentityChip({ value, onChange, changeLabel, icon = "@" }) {
  const { t } = useTranslation();
  return (
    <div className="auth5-chip">
      <span className="auth5-chip__icon" aria-hidden="true">
        {icon}
      </span>
      <span className="auth5-chip__value" dir="ltr">
        {value}
      </span>
      {onChange && (
        <button type="button" className="auth5-chip__change" onClick={onChange}>
          {changeLabel || t("auth.v5.change")}
        </button>
      )}
    </div>
  );
}

export function StepProgress({ step, total = 4, label }) {
  const { t } = useTranslation();
  return (
    <div className="auth5-progress">
      <p className="auth5-progress__label">
        {t("auth.v5.stepOf", { step, total })}
        <span aria-hidden="true">  ·  </span>
        {label}
      </p>
      <div
        className="auth5-progress__bars"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={step}
        aria-label={t("auth.v5.stepOf", { step, total })}
      >
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < step ? "is-on" : ""} />
        ))}
      </div>
    </div>
  );
}

export function Heading({ title, subtitle, id }) {
  return (
    <header className="auth5-heading">
      <h1 className="auth5-heading__title" id={id} tabIndex={-1}>
        {title}
      </h1>
      {subtitle && <p className="auth5-heading__subtitle">{subtitle}</p>}
    </header>
  );
}

// Banner with a "!" (Figma: B3 / D3 / F1 / F3 top notices).
export function Notice({ title, text, tone = "error" }) {
  return (
    <div className={`auth5-notice auth5-notice--${tone}`} role={tone === "error" ? "alert" : "status"}>
      <span className="auth5-notice__icon" aria-hidden="true">
        {tone === "success" ? <Check size={14} strokeWidth={3} /> : "!"}
      </span>
      <div>
        {title && <p className="auth5-notice__title">{title}</p>}
        {text && <p className="auth5-notice__text">{text}</p>}
      </div>
    </div>
  );
}

// Big round badge on the status screens (link sent, password changed, link expired, done).
export function StatusBadge({ kind = "mail", avatar }) {
  return (
    <div className={`auth5-badge auth5-badge--${kind}`} aria-hidden="true">
      {avatar ? (
        <img src={avatar} alt="" />
      ) : kind === "mail" ? (
        <Mail size={40} strokeWidth={1.8} />
      ) : kind === "done" ? (
        <Check size={40} strokeWidth={2.6} />
      ) : (
        <span>!</span>
      )}
    </div>
  );
}

export function Divider() {
  const { t } = useTranslation();
  return (
    <div className="auth5-divider" role="separator">
      <span>{t("auth.v5.or")}</span>
    </div>
  );
}

export function LanguageButton() {
  const { t, i18n } = useTranslation();
  const next = i18n.resolvedLanguage === "ar" ? "en" : "ar";
  return (
    <button
      type="button"
      className="auth5-lang"
      aria-label={t("language.switchTo")}
      title={t("language.switchTo")}
      onClick={() => i18n.changeLanguage(next)}
    >
      <Globe size={20} strokeWidth={1.8} aria-hidden="true" />
    </button>
  );
}

// Strength meter + checklist (Figma: C3 / E3).
export function passwordChecks(value) {
  return {
    length: value.length >= 8,
    letterNumber: /[A-Za-z؀-ۿ]/.test(value) && /\d/.test(value),
    symbol: /[^A-Za-z0-9؀-ۿ\s]/.test(value),
  };
}

export function passwordScore(value) {
  if (!value) return 0;
  const c = passwordChecks(value);
  let score = 1;
  if (c.length) score += 1;
  if (c.length && c.letterNumber) score += 1;
  if (c.length && c.letterNumber && (c.symbol || value.length >= 12)) score += 1;
  return score;
}

export function PasswordMeter({ value, showChecklist = true }) {
  const { t } = useTranslation();
  const score = passwordScore(value);
  const checks = passwordChecks(value);
  const labels = ["", "weak", "fair", "good", "strong"];
  return (
    <div className="auth5-meter">
      <div className={`auth5-meter__row auth5-meter--${labels[score] || "empty"}`}>
        <div className="auth5-meter__bars" aria-hidden="true">
          {[1, 2, 3, 4].map((n) => (
            <span key={n} className={n <= score ? "is-on" : ""} />
          ))}
        </div>
        {score > 0 && (
          <span className="auth5-meter__label" aria-live="polite">
            {t(`auth.v5.strength.${labels[score]}`)}
          </span>
        )}
      </div>
      {showChecklist && (
        <ul className="auth5-checklist">
          <li className={checks.length ? "is-ok" : ""}>{t("auth.v5.rules.length")}</li>
          <li className={checks.letterNumber ? "is-ok" : ""}>{t("auth.v5.rules.letterNumber")}</li>
          <li className={`is-optional ${checks.symbol ? "is-ok" : ""}`}>{t("auth.v5.rules.symbol")}</li>
        </ul>
      )}
    </div>
  );
}

export function Terms() {
  const { t } = useTranslation();
  return (
    <p className="auth5-terms">
      {t("auth.v5.terms.before")} <span>{t("auth.v5.terms.links")}</span>
    </p>
  );
}
