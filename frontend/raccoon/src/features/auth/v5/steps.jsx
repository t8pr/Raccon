// The screens of the auth-v5 flow. Presentational: values, errors and
// handlers come from AuthFlow, which owns the state and the API calls.
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Check } from "lucide-react";
import GoogleAuthButton from "../components/GoogleAuthButton/GoogleAuthButton";
import { avatarImages } from "../../../shared/constants/avatarImages";
import {
  Field,
  Btn,
  BackLink,
  IdentityChip,
  StepProgress,
  Heading,
  Notice,
  StatusBadge,
  Divider,
  PasswordMeter,
  Terms,
} from "./ui";

// Figma order: Mento, Dehem, Sakhr, Ghamda (ids from avatarImages)
export const CHARACTERS = [
  { id: 3, key: "mento" },
  { id: 1, key: "dehem" },
  { id: 4, key: "sakhr" },
  { id: 2, key: "ghamda" },
];

function submitOn(handler) {
  return (event) => {
    event.preventDefault();
    handler();
  };
}

/* ---------- A · email first ---------- */
export function EntryStep({
  value,
  onChange,
  error,
  onSubmit,
  google,
  checking = false,
  fromScan = false,
}) {
  const { t } = useTranslation();
  return (
    <form onSubmit={submitOn(onSubmit)} noValidate>
      <Heading
        id="auth5-title"
        title={fromScan ? t("auth.v5.entry.scanTitle") : t("auth.v5.entry.title")}
        subtitle={fromScan ? t("auth.v5.entry.scanSubtitle") : t("auth.v5.entry.subtitle")}
      />
      <GoogleAuthButton
        mode="signin"
        onCredential={google.onCredential}
        onError={google.onError}
        loading={google.loading}
        disabled={google.disabled}
      />
      <Divider />
      <Field
        label={t("auth.v5.entry.label")}
        name="identifier"
        type="text"
        dir="ltr"
        className="auth5-field--ltr"
        autoComplete="username"
        inputMode="email"
        placeholder="name@mail.com"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        error={error}
        autoFocus
      />
      <div className="auth5-actions">
        <Btn type="submit" loading={checking}>
          {checking ? t("auth.v5.entry.checking") : t("auth.v5.continue")}
        </Btn>
      </div>
      <Terms />
    </form>
  );
}

/* ---------- B · returning user, password only ---------- */
export function PasswordStep({
  identifier,
  value,
  onChange,
  error,
  onSubmit,
  onBack,
  loading,
  fromScan = false,
}) {
  const { t } = useTranslation();
  return (
    <form onSubmit={submitOn(onSubmit)} noValidate>
      <BackLink onClick={onBack} />
      <Heading
        id="auth5-title"
        title={t("auth.v5.password.title")}
        subtitle={fromScan ? t("auth.v5.password.scanSubtitle") : t("auth.v5.password.subtitle")}
      />
      <IdentityChip value={identifier} onChange={onBack} />
      <Field
        label={t("auth.v5.password.label")}
        name="password"
        type="password"
        className="auth5-field--ltr"
        autoComplete="current-password"
        placeholder={t("auth.v5.password.placeholder")}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        error={error}
        autoFocus
      />
      <p className="auth5-forgot">
        <Link
          to="/forgot-password"
          className="auth5-link"
          state={{ email: identifier.includes("@") ? identifier : "" }}
        >
          {t("auth.v5.password.forgot")}
        </Link>
      </p>
      <div className="auth5-actions">
        <Btn type="submit" loading={loading}>
          {fromScan ? t("auth.v5.password.scanSubmit") : t("auth.v5.password.submit")}
        </Btn>
      </div>
    </form>
  );
}

/* ---------- B4 · signed in ---------- */
export function WelcomeStep({ name }) {
  const { t } = useTranslation();
  return (
    <div role="status" aria-live="polite">
      <StatusBadge kind="done" />
      <Heading
        id="auth5-title"
        title={name ? t("auth.v5.welcome.titleName", { name }) : t("auth.v5.welcome.title")}
        subtitle={t("auth.v5.welcome.subtitle")}
      />
      <Btn loading>{t("auth.v5.welcome.going")}</Btn>
    </div>
  );
}

/* ---------- C1 · about you ---------- */
export function AboutStep({
  values,
  onChange,
  errors,
  emailLocked,
  onChangeEmail,
  onSubmit,
  onBack,
  suggestions,
  onPickSuggestion,
  fromScan = false,
}) {
  const { t } = useTranslation();
  const set = (key) => (e) => onChange(key, e.target.value);
  return (
    <form onSubmit={submitOn(onSubmit)} noValidate>
      {onBack ? <BackLink onClick={onBack} /> : <BackLink to="/login" />}
      <StepProgress step={1} label={t("auth.v5.register.step1")} />
      <Heading
        id="auth5-title"
        title={emailLocked ? t("auth.v5.register.newTitle") : t("auth.v5.register.title")}
        subtitle={
          fromScan
            ? t("auth.v5.register.scanSubtitle")
            : emailLocked
              ? t("auth.v5.register.newSubtitle")
              : t("auth.v5.register.subtitle")
        }
      />
      {errors.form && <Notice text={errors.form} />}
      {emailLocked ? (
        <IdentityChip value={values.email} onChange={onChangeEmail} />
      ) : null}
      <div className="auth5-fields">
        {!emailLocked && (
          <Field
            label={t("auth.v5.register.email")}
            name="email"
            type="email"
            dir="ltr"
            className="auth5-field--ltr"
            autoComplete="email"
            placeholder="name@mail.com"
            value={values.email}
            onChange={set("email")}
            error={errors.email}
          />
        )}
        <Field
          label={t("auth.v5.register.name")}
          name="name"
          autoComplete="name"
          placeholder={t("auth.v5.register.namePlaceholder")}
          value={values.name}
          onChange={set("name")}
          error={errors.name}
          maxLength={30}
        />
        <div>
          <Field
            label={t("auth.v5.register.username")}
            name="username"
            dir="ltr"
            className="auth5-field--ltr"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="raccon_fan"
            value={values.username}
            onChange={(e) => onChange("username", e.target.value.toLowerCase())}
            error={errors.username}
            hint={t("auth.v5.register.usernameHint")}
            maxLength={20}
          />
          {errors.username && suggestions?.length > 0 && (
            <div className="auth5-suggest">
              <span>{t("auth.v5.register.try")}</span>
              {suggestions.map((s) => (
                <button key={s} type="button" dir="ltr" onClick={() => onPickSuggestion(s)}>
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="auth5-actions">
        <Btn type="submit">{t("auth.v5.continue")}</Btn>
      </div>
    </form>
  );
}

/* ---------- C2 · phone ---------- */
export function PhoneStep({ value, onChange, error, onSubmit, onBack }) {
  const { t } = useTranslation();
  return (
    <form onSubmit={submitOn(onSubmit)} noValidate>
      <BackLink onClick={onBack} />
      <StepProgress step={2} label={t("auth.v5.register.step2")} />
      <Heading id="auth5-title" title={t("auth.v5.phone.title")} subtitle={t("auth.v5.phone.subtitle")} />
      <Field
        label={t("auth.v5.phone.label")}
        name="phone"
        type="tel"
        dir="ltr"
        className="auth5-field--ltr"
        inputMode="numeric"
        autoComplete="tel-national"
        prefix="+966"
        placeholder="5X XXX XXXX"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, "").slice(0, 10))}
        error={error}
        hint={t("auth.v5.phone.hint")}
        autoFocus
      />
      <div className="auth5-actions">
        <Btn type="submit">{t("auth.v5.continue")}</Btn>
      </div>
    </form>
  );
}

/* ---------- C3 · password ---------- */
export function NewPasswordStep({ value, onChange, error, onSubmit, onBack }) {
  const { t } = useTranslation();
  return (
    <form onSubmit={submitOn(onSubmit)} noValidate>
      <BackLink onClick={onBack} />
      <StepProgress step={3} label={t("auth.v5.register.step3")} />
      <Heading id="auth5-title" title={t("auth.v5.newPassword.title")} subtitle={t("auth.v5.newPassword.subtitle")} />
      <Field
        label={t("auth.v5.password.label")}
        name="new-password"
        type="password"
        className="auth5-field--ltr"
        autoComplete="new-password"
        placeholder={t("auth.v5.password.placeholder")}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        error={error}
        autoFocus
      />
      <PasswordMeter value={value} />
      <div className="auth5-actions">
        <Btn type="submit">{t("auth.v5.continue")}</Btn>
      </div>
    </form>
  );
}

/* ---------- character picker (C4 + D2) ---------- */
export function CharacterPicker({ value, onChange, legend }) {
  const { t } = useTranslation();
  return (
    <fieldset className="auth5-characters">
      {legend && <legend>{legend}</legend>}
      {CHARACTERS.map((c) => {
        const selected = value === c.id;
        return (
          <label key={c.id} className={`auth5-character ${selected ? "is-selected" : ""}`}>
            <input
              type="radio"
              name="avatar"
              value={c.id}
              checked={selected}
              onChange={() => onChange(c.id)}
            />
            {selected && (
              <span className="auth5-character__check" aria-hidden="true">
                <Check size={13} strokeWidth={3.2} />
              </span>
            )}
            <span className="auth5-character__face">
              <img src={avatarImages[c.id]} alt="" />
            </span>
            {t(`auth.v5.characters.${c.key}`)}
          </label>
        );
      })}
    </fieldset>
  );
}

/* ---------- C4 / C5 · character + create ---------- */
export function CharacterStep({ avatar, onAvatar, agree, onAgree, error, onSubmit, onBack, loading }) {
  const { t } = useTranslation();
  return (
    <form onSubmit={submitOn(onSubmit)} noValidate>
      {!loading && <BackLink onClick={onBack} />}
      <StepProgress step={4} label={t("auth.v5.register.step4")} />
      <Heading id="auth5-title" title={t("auth.v5.character.title")} subtitle={t("auth.v5.character.subtitle")} />
      {error && <Notice text={error} />}
      <CharacterPicker value={avatar} onChange={onAvatar} />
      <label className="auth5-agree">
        <input type="checkbox" checked={agree} onChange={(e) => onAgree(e.target.checked)} />
        <span>
          {t("auth.v5.character.agreeBefore")} <span>{t("auth.v5.terms.links")}</span>
        </span>
      </label>
      <div className="auth5-actions">
        <Btn type="submit" loading={loading} disabled={!agree}>
          {loading ? t("auth.v5.character.creating") : t("auth.v5.character.submit")}
        </Btn>
      </div>
    </form>
  );
}

/* ---------- C6 · done ---------- */
export function DoneStep({ name, avatar, onHome, onPacks, loginFailed }) {
  const { t } = useTranslation();
  const character = CHARACTERS.find((c) => c.id === avatar) || CHARACTERS[0];
  if (loginFailed) {
    return (
      <div>
        <StatusBadge kind="avatar" avatar={avatarImages[character.id]} />
        <Heading id="auth5-title" title={t("auth.v5.done.title", { name })} subtitle={t("auth.v5.done.loginFailed")} />
        <Btn to="/login">{t("auth.v5.done.signIn")}</Btn>
      </div>
    );
  }
  return (
    <div>
      <div className="auth5-badge auth5-badge--avatar" aria-hidden="true">
        <img src={avatarImages[character.id]} alt="" />
      </div>
      <Heading
        id="auth5-title"
        title={t("auth.v5.done.title", { name })}
        subtitle={t("auth.v5.done.subtitle", { character: t(`auth.v5.characters.${character.key}`) })}
      />
      <div className="auth5-actions">
        <Btn onClick={onHome}>{t("auth.v5.done.home")}</Btn>
        <Btn variant="outline" onClick={onPacks}>
          {t("auth.v5.done.packs")}
        </Btn>
      </div>
    </div>
  );
}

/* ---------- D2 · Google: complete profile ---------- */
export function GoogleCompleteStep({ email, values, onChange, errors, onSubmit, loading }) {
  const { t } = useTranslation();
  return (
    <form onSubmit={submitOn(onSubmit)} noValidate>
      <Heading id="auth5-title" title={t("auth.v5.google.completeTitle")} subtitle={t("auth.v5.google.completeSubtitle")} />
      {errors.form && <Notice text={errors.form} />}
      <IdentityChip value={email} icon="G" />
      <div className="auth5-fields">
        <Field
          label={t("auth.v5.register.username")}
          name="username"
          dir="ltr"
          className="auth5-field--ltr"
          autoCapitalize="none"
          spellCheck={false}
          value={values.username}
          onChange={(e) => onChange("username", e.target.value.toLowerCase())}
          error={errors.username}
          hint={t("auth.v5.register.usernameHint")}
          maxLength={20}
        />
        <Field
          label={t("auth.v5.phone.label")}
          name="phone"
          type="tel"
          dir="ltr"
          className="auth5-field--ltr"
          inputMode="numeric"
          prefix="+966"
          placeholder="5X XXX XXXX"
          value={values.phone}
          onChange={(e) => onChange("phone", e.target.value.replace(/[^\d]/g, "").slice(0, 10))}
          error={errors.phone}
        />
        <CharacterPicker value={values.avatar} onChange={(id) => onChange("avatar", id)} legend={t("auth.v5.character.title")} />
      </div>
      <div className="auth5-actions">
        <Btn type="submit" loading={loading}>
          {t("auth.v5.google.completeSubmit")}
        </Btn>
      </div>
    </form>
  );
}

export { Notice };
