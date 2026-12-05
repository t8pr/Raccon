// Auth-v5 SSO flow (Figma: auth-v5 · SSO flow, sections A–D) on the current backend:
//   A  entry: email or username → POST /auth/check-account
//        exists → B · new email → C (sign-up with the email) · unknown username → A4 error
//   B  password → POST /auth/login
//   C  register 1–4 → POST /auth/register   → then auto sign-in, C6 done
//   D  Google → POST /auth/google           → a new Google account has phone "000000000",
//                                             D2 completes it with PATCH /users/me
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { loginUser, googleLogin, registerUser, checkAccount } from "../../../shared/api/authApi";
import { getCurrentUser, updateProfile } from "../../../shared/api/usersApi";
import { useAuth } from "../../../shared/auth/AuthContext";
import { takeClaimReturn } from "../../../shared/utils/claimReturn";
import AuthShell from "./AuthShell";
import { Notice } from "./ui";
import {
  EntryStep,
  PasswordStep,
  WelcomeStep,
  AboutStep,
  PhoneStep,
  NewPasswordStep,
  CharacterStep,
  DoneStep,
  GoogleCompleteStep,
} from "./steps";
import {
  EMAIL_RE,
  needsProfileCompletion,
  checkName,
  checkUsername,
  checkPhone,
  checkNewPassword,
  normalizePhone,
  usernameFrom,
  suggestUsernames,
  problemOf,
} from "./authRules";

const WELCOME_DELAY = 900; // B4 shows briefly before leaving

export default function AuthFlow({ start = "entry" }) {
  const { t } = useTranslation();
  const { signIn, updateUser, user, accessToken, isRestoring } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const redirectTag = searchParams.get("redirect_tag");
  const redirectSig = searchParams.get("redirect_sig");
  const fromScan = Boolean(redirectTag);

  const [step, setStep] = useState(start === "register" ? "about" : "entry");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [reg, setReg] = useState({ email: "", name: "", username: "", phone: "", password: "", avatar: 3 });
  const [emailLocked, setEmailLocked] = useState(false);
  const [aboutFromPassword, setAboutFromPassword] = useState(false);
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState({});
  const [suggestions, setSuggestions] = useState([]);
  // reset (after E4) | offline | server | google
  const [banner, setBanner] = useState(location.state?.passwordReset ? "reset" : null);
  const [busy, setBusy] = useState(null); // password | google | register | profile
  const [signedName, setSignedName] = useState("");
  const [loginFailed, setLoginFailed] = useState(false);
  const [googleForm, setGoogleForm] = useState({ email: "", username: "", phone: "", avatar: 3 });

  const flowRef = useRef(false); // a sign-in started on this page → don't auto-redirect
  const redirectedRef = useRef(false);
  const timerRef = useRef(null);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  // Already signed in when the page opened → leave.
  useEffect(() => {
    if (!isRestoring && accessToken && user && !flowRef.current) {
      flowRef.current = true;
      if (needsProfileCompletion(user)) openGoogleComplete(user);
      else goAfterSignIn(user);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRestoring, accessToken, user]);

  // Where to go after sign-in: scanned tag → saved claim link → null (caller decides).
  function nextPath(profile) {
    if (redirectTag) {
      return `/scan?${new URLSearchParams({
        tag: redirectTag,
        sig: redirectSig || profile.user_hash,
      }).toString()}`;
    }
    return takeClaimReturn();
  }

  function goAfterSignIn(profile) {
    if (redirectedRef.current) return;
    redirectedRef.current = true;
    navigate(nextPath(profile) || "/home", { replace: true });
  }

  function go(next) {
    setErrors({});
    setBanner((b) => (b === "reset" ? null : b));
    setStep(next);
  }

  function showProblem(error, fallbackSetter) {
    const problem = problemOf(error);
    if (problem === "offline" || problem === "server") {
      setBanner(problem);
      return true;
    }
    fallbackSetter?.();
    return false;
  }

  // token → profile → session. New Google accounts stop at D2.
  function openGoogleComplete(profile) {
    setGoogleForm({
      email: profile.email || "",
      username: profile.username || "",
      phone: "",
      avatar: [1, 2, 3, 4].includes(profile.avatar_id) ? profile.avatar_id : 3,
    });
    go("google");
  }

  async function completeSignIn(token) {
    const profile = await getCurrentUser({ token });
    flowRef.current = true;
    signIn(token, profile);

    if (needsProfileCompletion(profile)) {
      openGoogleComplete(profile);
      return;
    }

    setSignedName(profile.name || "");
    go("welcome");
    timerRef.current = setTimeout(() => goAfterSignIn(profile), WELCOME_DELAY);
  }

  /* ---------- A · entry ---------- */
  async function submitEntry() {
    if (busy) return;
    let value = identifier.trim();
    const isEmail = value.includes("@");
    if (!value) {
      setErrors({ identifier: t("validation.identifierRequired") });
      return;
    }
    if (isEmail) {
      if (!EMAIL_RE.test(value)) {
        setErrors({ identifier: t("auth.v5.entry.invalidEmail") });
        return;
      }
    } else {
      value = value.toLowerCase();
      if (!/^[a-z0-9_]{3,20}$/.test(value)) {
        setErrors({ identifier: t("auth.v5.entry.invalidUsername") });
        return;
      }
    }
    setIdentifier(value);
    setBusy("check"); // A2 · Checking…
    setBanner(null);
    try {
      const { exists } = await checkAccount(value);
      if (exists) {
        setPassword("");
        go("password");
      } else if (isEmail) {
        startRegister(value); // new email → sign-up
      } else {
        setErrors({ identifier: t("auth.v5.entry.unknownUsername") }); // A4
      }
    } catch (error) {
      showProblem(error, () =>
        setErrors({
          // 422 "Email validation failed." — the backend checks the domain really receives mail
          identifier:
            error?.status === 422 && isEmail
              ? t("auth.v5.entry.undeliverable")
              : t("auth.login.failed"),
        }),
      );
    } finally {
      setBusy(null);
    }
  }

  /* ---------- B · password ---------- */
  async function submitPassword() {
    if (busy) return;
    if (!password) {
      setErrors({ password: t("validation.passwordRequired") });
      return;
    }
    setBusy("password");
    setErrors({});
    setBanner(null);
    try {
      const result = await loginUser({ identifier, password });
      if (typeof result?.access_token !== "string" || !result.access_token.trim()) {
        throw new Error("Missing access token");
      }
      await completeSignIn(result.access_token);
    } catch (error) {
      showProblem(error, () =>
        setErrors({
          password:
            error?.status === 400 || error?.status === 401 || error?.status === 422
              ? t("auth.v5.password.wrong")
              : t("auth.login.failed"),
        }),
      );
    } finally {
      setBusy(null);
    }
  }

  function startRegister(email) {
    setReg((r) => ({
      ...r,
      email,
      username: r.username || usernameFrom(email.split("@")[0]),
    }));
    setEmailLocked(true);
    setAboutFromPassword(true);
    go("about");
  }

  /* ---------- C · register ---------- */
  function setRegField(key, value) {
    setReg((r) => ({ ...r, [key]: value }));
    if (errors[key] || errors.form) setErrors({});
  }

  function submitAbout() {
    const next = {};
    if (!emailLocked) {
      const email = reg.email.trim();
      if (!email) next.email = t("validation.emailRequired");
      else if (!EMAIL_RE.test(email)) next.email = t("auth.v5.entry.invalidEmail");
    }
    const nameError = checkName(reg.name);
    if (nameError) next.name = t(nameError);
    const usernameError = checkUsername(reg.username);
    if (usernameError) next.username = t(usernameError);
    if (Object.keys(next).length) {
      setErrors(next);
      return;
    }
    setReg((r) => ({ ...r, email: r.email.trim(), name: r.name.trim(), username: r.username.trim() }));
    go("phone");
  }

  function submitPhone() {
    const phone = normalizePhone(reg.phone);
    const error = checkPhone(phone);
    if (error) {
      setErrors({ phone: t(error) });
      return;
    }
    setReg((r) => ({ ...r, phone }));
    go("newPassword");
  }

  function submitNewPassword() {
    const error = checkNewPassword(reg.password);
    if (error) {
      setErrors({ password: t(error) });
      return;
    }
    go("character");
  }

  async function submitRegister() {
    if (busy || !agree) return;
    setBusy("register");
    setErrors({});
    setBanner(null);

    const payload = {
      name: reg.name,
      username: reg.username,
      email: reg.email,
      phone_number: reg.phone,
      password: reg.password,
      avatar_id: reg.avatar,
    };

    try {
      await registerUser(payload);
    } catch (error) {
      setBusy(null);
      if (showProblem(error)) return;
      if (error?.status === 400) {
        // "Username or Email already exists" — back to step 1 (Figma C1e)
        setSuggestions(suggestUsernames(reg.username, reg.name));
        setStep("about");
        setErrors({ username: t("auth.v5.register.taken"), form: t("auth.v5.register.takenNotice") });
        return;
      }
      if (error?.status === 422 && typeof error.detail === "string") {
        // "Email validation failed." — the email can't receive mail
        setEmailLocked(false);
        setStep("about");
        setErrors({ email: t("auth.register.emailUnverifiable") });
        return;
      }
      if (error?.status === 422 && Array.isArray(error.detail)) {
        const fields = error.detail.map((item) => item.loc?.[1]);
        const target = fields.includes("email") || fields.includes("name") || fields.includes("username")
          ? "about"
          : fields.includes("phone_number")
            ? "phone"
            : fields.includes("password")
              ? "newPassword"
              : "character";
        if (target === "about") setEmailLocked(false);
        setStep(target);
        setErrors({ form: t("auth.register.reviewInput"), [target === "phone" ? "phone" : target === "newPassword" ? "password" : "form"]: t("auth.register.checkField") });
        return;
      }
      setErrors({ form: t("auth.register.failed") });
      return;
    }

    // Account created → sign in with the same details.
    flowRef.current = true;
    try {
      const result = await loginUser({ identifier: reg.username, password: reg.password });
      const profile = await getCurrentUser({ token: result.access_token });
      signIn(result.access_token, profile);
      const path = nextPath(profile);
      if (path) {
        redirectedRef.current = true;
        navigate(path, { replace: true });
        return;
      }
    } catch {
      setLoginFailed(true);
    } finally {
      setBusy(null);
    }
    setStep("done");
  }

  /* ---------- D · Google ---------- */
  async function handleGoogle(credential) {
    if (busy) return;
    setBusy("google");
    setBanner(null);
    setErrors({});
    try {
      const result = await googleLogin(credential);
      if (typeof result?.access_token !== "string" || !result.access_token.trim()) {
        throw new Error("Missing access token");
      }
      await completeSignIn(result.access_token);
    } catch (error) {
      if (!showProblem(error)) setBanner("google");
    } finally {
      setBusy(null);
    }
  }

  function setGoogleField(key, value) {
    setGoogleForm((f) => ({ ...f, [key]: value }));
    if (Object.keys(errors).length) setErrors({});
  }

  async function submitGoogleProfile() {
    if (busy) return;
    const phone = normalizePhone(googleForm.phone);
    const next = {};
    const usernameError = checkUsername(googleForm.username);
    if (usernameError) next.username = t(usernameError);
    const phoneError = checkPhone(phone);
    if (phoneError) next.phone = t(phoneError);
    if (Object.keys(next).length) {
      setErrors(next);
      return;
    }
    setBusy("profile");
    try {
      const updated = await updateProfile({
        username: googleForm.username.trim(),
        phone_number: phone,
        avatar_id: googleForm.avatar,
      });
      await updateUser(updated);
      goAfterSignIn(updated);
    } catch (error) {
      if (!showProblem(error)) {
        setErrors(
          error?.status === 400
            ? { username: t("auth.v5.google.usernameTaken") }
            : { form: t("auth.v5.google.saveFailed") },
        );
      }
    } finally {
      setBusy(null);
    }
  }

  if (isRestoring) return null;

  /* ---------- render ---------- */
  const headlineKey =
    step === "entry"
      ? fromScan
        ? "scan"
        : "entry"
      : step === "password" || step === "welcome"
        ? "password"
        : step === "google"
          ? "google"
          : "register";

  const bannerNode =
    banner === "reset" ? (
      <Notice tone="success" text={t("auth.login.passwordResetNotice")} />
    ) : banner === "offline" ? (
      <Notice title={t("auth.v5.offline.title")} text={t("auth.v5.offline.text")} />
    ) : banner === "server" ? (
      <Notice title={t("auth.v5.server.title")} text={t("auth.v5.server.text")} />
    ) : banner === "google" ? (
      <Notice title={t("auth.v5.google.failedTitle")} text={t("auth.v5.google.failedText")} />
    ) : null;

  const googleProps = {
    onCredential: handleGoogle,
    onError: () => setBanner("google"),
    loading: busy === "google",
    disabled: Boolean(busy) && busy !== "google",
  };

  let content;
  switch (step) {
    case "password":
      content = (
        <PasswordStep
          identifier={identifier}
          value={password}
          onChange={(v) => {
            setPassword(v);
            if (errors.password) setErrors({});
          }}
          error={errors.password}
          onSubmit={submitPassword}
          onBack={() => go("entry")}
          loading={busy === "password"}
          fromScan={fromScan}
        />
      );
      break;
    case "welcome":
      content = <WelcomeStep name={signedName} />;
      break;
    case "about":
      content = (
        <AboutStep
          values={reg}
          onChange={setRegField}
          errors={errors}
          emailLocked={emailLocked}
          onChangeEmail={() => {
            setEmailLocked(false);
            if (aboutFromPassword) go("entry");
          }}
          onSubmit={submitAbout}
          onBack={aboutFromPassword ? () => go("entry") : undefined}
          suggestions={suggestions}
          onPickSuggestion={(s) => setRegField("username", s)}
          fromScan={fromScan}
        />
      );
      break;
    case "phone":
      content = (
        <PhoneStep
          value={reg.phone}
          onChange={(v) => setRegField("phone", v)}
          error={errors.phone}
          onSubmit={submitPhone}
          onBack={() => go("about")}
        />
      );
      break;
    case "newPassword":
      content = (
        <NewPasswordStep
          value={reg.password}
          onChange={(v) => setRegField("password", v)}
          error={errors.password}
          onSubmit={submitNewPassword}
          onBack={() => go("phone")}
        />
      );
      break;
    case "character":
      content = (
        <CharacterStep
          avatar={reg.avatar}
          onAvatar={(id) => setRegField("avatar", id)}
          agree={agree}
          onAgree={setAgree}
          error={errors.form}
          onSubmit={submitRegister}
          onBack={() => go("newPassword")}
          loading={busy === "register"}
        />
      );
      break;
    case "done":
      content = (
        <DoneStep
          name={reg.name.split(" ")[0]}
          avatar={reg.avatar}
          loginFailed={loginFailed}
          onHome={() => navigate("/home", { replace: true })}
          onPacks={() => navigate("/store", { replace: true })}
        />
      );
      break;
    case "google":
      content = (
        <GoogleCompleteStep
          email={googleForm.email}
          values={googleForm}
          onChange={setGoogleField}
          errors={errors}
          onSubmit={submitGoogleProfile}
          loading={busy === "profile"}
        />
      );
      break;
    default:
      content = (
        <EntryStep
          value={identifier}
          onChange={(v) => {
            setIdentifier(v);
            if (errors.identifier) setErrors({});
          }}
          error={errors.identifier}
          onSubmit={submitEntry}
          google={googleProps}
          checking={busy === "check"}
          fromScan={fromScan}
        />
      );
  }

  const showBanner = !["welcome", "done"].includes(step);

  return (
    <AuthShell headline={t(`auth.v5.headline.${headlineKey}`)} stepKey={step}>
      {showBanner && bannerNode}
      {content}
    </AuthShell>
  );
}

