// Reset password (Figma: auth-v5 E3 Reset → E4 Reset done / E5 Link expired).
// The email link opens /reset-password?token=... ; POST /auth/reset-password
// answers "Invalid reset token" (400) when the link expired or was used.
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { resetPassword } from "../../shared/api/authApi";
import AuthShell from "./v5/AuthShell";
import { Field, Btn, Heading, Notice, StatusBadge, PasswordMeter } from "./v5/ui";
import { checkNewPassword, problemOf } from "./v5/authRules";

export default function ResetPasswordPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";

  const [step, setStep] = useState(token ? "form" : "expired"); // form | done | expired
  const [values, setValues] = useState({ password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState(null);
  const [busy, setBusy] = useState(false);

  function set(key) {
    return (e) => {
      setValues((v) => ({ ...v, [key]: e.target.value }));
      setErrors({});
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    const next = {};
    const pwError = checkNewPassword(values.password);
    if (pwError) next.password = t(pwError);
    if (!values.confirm) next.confirm = t("validation.confirmPasswordRequired");
    else if (values.confirm !== values.password) next.confirm = t("auth.v5.reset.mismatch");
    if (Object.keys(next).length) return setErrors(next);

    setBusy(true);
    setBanner(null);
    try {
      await resetPassword({ token, newPassword: values.password });
      setStep("done");
    } catch (err) {
      const problem = problemOf(err);
      if (problem) setBanner(problem);
      else if (err?.status === 400) setStep("expired");
      else if (err?.status === 422) setErrors({ password: t("auth.reset.lengthError") });
      else setErrors({ password: t("auth.reset.saveFailed") });
    } finally {
      setBusy(false);
    }
  }

  const bannerNode =
    banner === "offline" ? (
      <Notice title={t("auth.v5.offline.title")} text={t("auth.v5.offline.text")} />
    ) : banner === "server" ? (
      <Notice title={t("auth.v5.server.title")} text={t("auth.v5.server.text")} />
    ) : null;

  return (
    <AuthShell headline={t("auth.v5.headline.reset")} stepKey={step}>
      {step === "form" && (
        <form onSubmit={handleSubmit} noValidate>
          {bannerNode}
          <Heading id="auth5-title" title={t("auth.v5.reset.title")} subtitle={t("auth.v5.reset.subtitle")} />
          <div className="auth5-fields">
            <div>
              <Field
                label={t("auth.v5.reset.new")}
                name="new-password"
                type="password"
                className="auth5-field--ltr"
                autoComplete="new-password"
                placeholder={t("auth.v5.password.placeholder")}
                value={values.password}
                onChange={set("password")}
                error={errors.password}
                autoFocus
              />
              <PasswordMeter value={values.password} showChecklist={false} />
            </div>
            <Field
              label={t("auth.v5.reset.confirm")}
              name="confirm-password"
              type="password"
              className="auth5-field--ltr"
              autoComplete="new-password"
              placeholder={t("auth.v5.password.placeholder")}
              value={values.confirm}
              onChange={set("confirm")}
              error={errors.confirm}
            />
          </div>
          <div className="auth5-actions">
            <Btn type="submit" loading={busy}>
              {t("auth.v5.reset.submit")}
            </Btn>
          </div>
        </form>
      )}

      {step === "done" && (
        <div>
          <StatusBadge kind="done" />
          <Heading id="auth5-title" title={t("auth.v5.reset.doneTitle")} subtitle={t("auth.v5.reset.doneText")} />
          <Btn onClick={() => navigate("/login", { replace: true, state: { passwordReset: true } })}>
            {t("auth.v5.reset.signIn")}
          </Btn>
        </div>
      )}

      {step === "expired" && (
        <div>
          <StatusBadge kind="error" />
          <Heading id="auth5-title" title={t("auth.v5.reset.expiredTitle")} subtitle={t("auth.v5.reset.expiredText")} />
          <Btn onClick={() => navigate("/forgot-password", { replace: true })}>{t("auth.v5.reset.requestNew")}</Btn>
          <p className="auth5-foot">
            {t("auth.v5.reset.remembered")}{" "}
            <button type="button" className="auth5-link" onClick={() => navigate("/login", { replace: true })}>
              {t("auth.v5.reset.signIn")}
            </button>
          </p>
        </div>
      )}
    </AuthShell>
  );
}
