import { describe, expect, test } from "vitest";

import {
  formatRebuildCode,
  isValidRebuildCode,
  rebuildErrorKey,
} from "./rebuildCode";

describe("formatRebuildCode", () => {
  test.each([
    ["", ""],
    ["a", "RBLD-A"],
    ["abcd", "RBLD-ABCD"],
    ["abcde", "RBLD-ABCD-E"],
    ["abcdef23", "RBLD-ABCD-EF23"],
    // لصق الكود كامل، بمسافات وحروف صغيرة
    ["  rbld-abcd-ef23 ", "RBLD-ABCD-EF23"],
    ["RBLD ABCD EF23", "RBLD-ABCD-EF23"],
    // ما يزيد عن 8 حروف
    ["RBLD-ABCD-EF23XYZ", "RBLD-ABCD-EF23"],
    // I و O و 0 و 1 مو من حروف الكود
    ["AB0O1ICD", "RBLD-ABCD"],
    // مسح الحرف الأخير بعد «RBLD-» يفضّي الحقل
    ["RBLD", ""],
    ["RBLD-", ""],
    // الكود نفسه ممكن يبدأ بـRBLD
    ["RBLD-RBLD-ABCD", "RBLD-RBLD-ABCD"],
  ])("%j → %j", (raw, formatted) => {
    expect(formatRebuildCode(raw)).toBe(formatted);
  });
});

describe("isValidRebuildCode", () => {
  test.each([
    ["RBLD-ABCD-EF23", true],
    ["RBLD-ZZZZ-9999", true],
    ["RBLD-ABCD-EF2", false],
    ["RBLD-ABCD-EFO3", false],
    ["rbld-abcd-ef23", false],
    ["ABCD-EF23", false],
    ["", false],
  ])("%j: %s", (code, valid) => {
    expect(isValidRebuildCode(code)).toBe(valid);
  });
});

describe("rebuildErrorKey", () => {
  test.each([
    [
      "Invalid or already used rebuild code.",
      "customization.rebuild.errors.invalidCode",
    ],
    [
      "Pause the event before rebuilding it.",
      "customization.rebuild.errors.mustPause",
    ],
    [
      "Event is already in draft status.",
      "customization.rebuild.errors.alreadyDraft",
    ],
    ["Something else", "api.rebuildRoundFailed"],
    [undefined, "api.rebuildRoundFailed"],
  ])("%j → %s", (detail, key) => {
    expect(rebuildErrorKey({ detail })).toBe(key);
  });
});
