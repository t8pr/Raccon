// Validation rules for the auth-v5 flow. They mirror the backend schemas
// (api/auth/schemas.py UserRegister, api/users/schemas.py UserUpdate).
// Each check returns a translation key or "".

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_RE = /^[a-z0-9_]+$/;
const PHONE_RE = /^5\d{8}$/; // backend: ^\d{9}$ ; Saudi mobiles start with 5

// /auth/google creates new accounts with this phone; the user replaces it on D2.
export const GOOGLE_PLACEHOLDER_PHONE = "000000000";

export function needsProfileCompletion(profile) {
  return Boolean(profile) && profile.phone_number === GOOGLE_PLACEHOLDER_PHONE;
}

export function checkName(value) {
  const name = value.trim();
  if (!name) return "validation.nameRequired";
  if (name.length > 30) return "validation.nameMax";
  return "";
}

export function checkUsername(value) {
  const username = value.trim();
  if (!username) return "validation.usernameRequired";
  if (username.length < 3) return "validation.usernameMin";
  if (username.length > 20) return "validation.usernameMax";
  if (!USERNAME_RE.test(username)) return "validation.usernameFormat";
  return "";
}

// "0551234567" / "551234567" → "551234567"
export function normalizePhone(value) {
  const digits = String(value || "").replace(/\D/g, "");
  return digits.length === 10 && digits.startsWith("05") ? digits.slice(1) : digits;
}

export function checkPhone(phone) {
  if (!phone) return "validation.phoneRequired";
  if (!PHONE_RE.test(phone)) return "auth.v5.phone.invalid";
  return "";
}

// backend: max 72 bytes (bcrypt). Figma C3: 8+ chars, a letter and a number.
export function checkNewPassword(value) {
  if (!value) return "validation.passwordRequired";
  if (value.length < 8) return "validation.passwordMin";
  if (new TextEncoder().encode(value).length > 72) return "validation.passwordMaxBytes";
  if (!(/[A-Za-z؀-ۿ]/.test(value) && /\d/.test(value))) return "auth.v5.rules.letterNumberError";
  return "";
}

export function usernameFrom(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, 20);
}

// Figma C1e "Try:" chips. Only ideas — the backend checks them on submit.
export function suggestUsernames(username, name) {
  const base = usernameFrom(username) || usernameFrom(name) || "raccon";
  const short = base.slice(0, 16);
  const year = String(new Date().getFullYear()).slice(2);
  const initial = usernameFrom(String(name || "").split(" ")[1] || "")[0] || "x";
  return [...new Set([`${short}_${initial}`, `${short}${year}`, `${short}_`])].filter(
    (s) => s !== base && s.length >= 3,
  );
}

// offline | server | "" (a normal 4xx the screen handles itself)
export function problemOf(error) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return "offline";
  if (!error?.status) return error instanceof TypeError ? "offline" : "server";
  if (error.status >= 500) return "server";
  return "";
}
