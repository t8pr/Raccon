// Forgot password (Figma: auth-v5 E1 Forgot → E2 Link sent).
// POST /auth/forgot-password answers the same for every email, so we never
// say whether an account exists.
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { requestPasswordReset } from "../../shared/api/authApi";
import AuthShell from "./v5/AuthShell";
import { Field, Btn, BackLink, Heading, IdentityChip, Notice, StatusBadge } from "./v5/ui";
import { EMAIL_RE, problemOf } from "./v5/authRules";

// seconds — matches the backend cooldown: one reset email per 2 minutes
// (user_repo.try_issue_password_reset). Figma E2 showed 0:45, but a resend
// before 2 minutes would be silently skipped by the server.
const RESEND_AFTER = 120;

function maskEmail(email) {
  const [local, domain] = email.split("@");
  if (!domain) return email;
  return `${local[0]}•••••@${domain}`;
}

export default function ForgotPasswordPage() {
  const { t } = useTranslation();
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email || "");
  const [error, setError] = useState("");
  const [banner, setBanner] = useState(null); // offline | server
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const id = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  async function send(target) {
    if (busy) return;
    setBusy(true);
    setBanner(null);
    try {
      await requestPasswordReset(target);
      setSentTo(target);
      setWait(RESEND_AFTER);
    } catch (err) {
      const problem = problemOf(err);
      if (problem) setBanner(problem);
      else if (err?.status === 422) setError(t("auth.v5.entry.invalidEmail"));
      else setError(t("auth.forgot.sendFailed"));
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    const value = email.trim();
    if (!value) return setError(t("validation.emailRequired"));
    if (!EMAIL_RE.test(value)) return setError(t("auth.v5.entry.invalidEmail"));
    send(value);
  }

  const bannerNode =
    banner === "offline" ? (
      <Notice title={t("auth.v5.offline.title")} text={t("auth.v5.offline.text")} />
    ) : banner === "server" ? (
      <Notice title={t("auth.v5.server.title")} text={t("auth.v5.server.text")} />
    ) : null;

  const seconds = `${Math.floor(wait / 60)}:${String(wait % 60).padStart(2, "0")}`;

  return (
    <AuthShell headline={t("auth.v5.headline.reset")} stepKey={sentTo ? "sent" : "form"}>
      {bannerNode}
      {sentTo ? (
        <div>
          <BackLink onClick={() => setSentTo("")} />
          <StatusBadge kind="mail" />
          <Heading id="auth5-title" title={t("auth.v5.forgot.sentTitle")} subtitle={t("auth.v5.forgot.sentText")} />
          <IdentityChip value={maskEmail(sentTo)} onChange={() => setSentTo("")} />
          <Btn variant="outline" to="/login">
            {t("auth.v5.forgot.backToSignIn")}
          </Btn>
          <p className="auth5-foot">
            {t("auth.v5.forgot.notReceived")}{" "}
            <button type="button" className="auth5-link" disabled={wait > 0 || busy} onClick={() => send(sentTo)}>
              {wait > 0 ? t("auth.v5.forgot.resendIn", { time: seconds }) : t("auth.v5.forgot.resend")}
            </button>
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <BackLink to="/login" />
          <Heading id="auth5-title" title={t("auth.v5.forgot.title")} subtitle={t("auth.v5.forgot.subtitle")} />
          <Field
            label={t("auth.v5.register.email")}
            name="email"
            type="email"
            dir="ltr"
            className="auth5-field--ltr"
            autoComplete="email"
            placeholder="name@mail.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError("");
            }}
            error={error}
            autoFocus
          />
          <div className="auth5-actions">
            <Btn type="submit" loading={busy}>
              {t("auth.v5.forgot.submit")}
            </Btn>
          </div>
        </form>
      )}
    </AuthShell>
  );
}
