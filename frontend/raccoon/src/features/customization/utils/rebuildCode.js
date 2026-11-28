export const REBUILD_PREFIX = "RBLD";
const BODY_LENGTH = 8;
const ALLOWED = /[A-HJ-NP-Z2-9]/;

export const REBUILD_CODE_PATTERN =
  /^RBLD-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/;

export function formatRebuildCode(raw) {
  let cleaned = String(raw ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");

  if (cleaned.startsWith(REBUILD_PREFIX)) {
    cleaned = cleaned.slice(REBUILD_PREFIX.length);
  }

  const body = [...cleaned]
    .filter((char) => ALLOWED.test(char))
    .join("")
    .slice(0, BODY_LENGTH);

  if (!body) return "";

  const groups = [body.slice(0, 4), body.slice(4)].filter(Boolean);
  return [REBUILD_PREFIX, ...groups].join("-");
}

export function isValidRebuildCode(code) {
  return REBUILD_CODE_PATTERN.test(code);
}

// رسائل الباك (detail) → مفتاح ترجمة. غيرها يطلع الخطأ العام.
const REBUILD_ERRORS = {
  "Invalid or already used rebuild code.":
    "customization.rebuild.errors.invalidCode",
  "Pause the event before rebuilding it.":
    "customization.rebuild.errors.mustPause",
  "Event is already in draft status.":
    "customization.rebuild.errors.alreadyDraft",
};

export function rebuildErrorKey(error) {
  return REBUILD_ERRORS[error?.detail] ?? "api.rebuildRoundFailed";
}
