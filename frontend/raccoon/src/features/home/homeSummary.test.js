import { describe, expect, test } from "vitest";

import { makeEvent } from "../../test/fixtures";
import { countByStatus, getNextStep } from "./homeSummary";

describe("countByStatus", () => {
  test("يعدّ كل حالة، ويتجاهل الحالات غير المعروفة", () => {
    const events = [
      makeEvent({ id: "e1", status: "live" }),
      makeEvent({ id: "e2", status: "live" }),
      makeEvent({ id: "e3", status: "draft" }),
      makeEvent({ id: "e4", status: "paused" }),
      makeEvent({ id: "e5", status: "weird" }),
    ];

    expect(countByStatus(events)).toEqual({ live: 2, draft: 1, paused: 1 });
  });

  test("بدون تجارب: كلها صفر", () => {
    expect(countByStatus([])).toEqual({ live: 0, draft: 0, paused: 0 });
  });
});

describe("getNextStep", () => {
  test("بدون تجارب: يبدأ من الحزم", () => {
    expect(getNextStep([])).toEqual({ kind: "start", to: "/store" });
  });

  test("فيه مسودة: يكمّل أول مسودة", () => {
    const draft = makeEvent({ id: "e2", status: "draft" });
    const events = [makeEvent({ id: "e1", status: "live" }), draft];

    expect(getNextStep(events)).toEqual({
      kind: "draft",
      to: "/customization/e2",
      event: draft,
    });
  });

  test("كلها جاهزة: يروح لتجاربي", () => {
    const events = [makeEvent({ status: "live" })];

    expect(getNextStep(events)).toEqual({ kind: "ready", to: "/packages" });
  });
});
