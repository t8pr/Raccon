import { describe, expect, test } from "vitest";
import { getPermissions } from "./permissions";

const configured = { tag_id: "t1", is_configured: true };
const empty = { tag_id: "t2", is_configured: false };

// الحالة الافتراضية: مسودة، قطعة مختارة غير محفوظة، لا شيء يحمّل
function permissions({ event, ...overrides } = {}) {
  return getPermissions({
    event: {
      status: "draft",
      edits_remaining: 3,
      tags: [configured, empty],
      ...event,
    },
    selectedTag: empty,
    isEditing: false,
    hasChanges: false,
    freezeIsValid: true,
    isPreparingImage: false,
    isSaving: false,
    isStarting: false,
    isFetching: false,
    ...overrides,
  });
}

describe("حسب حالة الجولة", () => {
  test("مسودة: التخصيص مفتوح بدون طلب تعديل", () => {
    const p = permissions();

    expect(p.isLive).toBe(false);
    expect(p.canCustomize).toBe(true);
    expect(p.canStartEditing).toBe(false);
    expect(p.canRequestEdit).toBe(false);
  });

  test("متوقفة: التخصيص مقفل حتى يبدأ وضع التعديل", () => {
    const paused = { event: { status: "paused" } };

    expect(permissions(paused).canCustomize).toBe(false);
    expect(permissions(paused).canRequestEdit).toBe(true);

    const editing = permissions({ ...paused, isEditing: true });
    expect(editing.canCustomize).toBe(true);
    expect(editing.canRequestEdit).toBe(false);
  });

  test("متوقفة بدون تعديلات متبقية: ما فيه تعديل", () => {
    const p = permissions({
      event: { status: "paused", edits_remaining: 0 },
      isEditing: true,
    });

    expect(p.canStartEditing).toBe(false);
    expect(p.canRequestEdit).toBe(false);
    expect(p.canCustomize).toBe(false);
  });

  test("شغّالة: لا تخصيص، والإيقاف متاح إلا أثناء الحفظ أو البدء", () => {
    const live = { event: { status: "live" } };

    expect(permissions(live).isLive).toBe(true);
    expect(permissions(live).canCustomize).toBe(false);
    expect(permissions(live).canChangeRoundStatus).toBe(true);
    expect(permissions({ ...live, isSaving: true }).canChangeRoundStatus).toBe(
      false,
    );
    expect(
      permissions({ ...live, isStarting: true }).canChangeRoundStatus,
    ).toBe(false);
  });
});

describe("عدّ القطع", () => {
  test("configuredCount و allTagsReady", () => {
    expect(permissions().configuredCount).toBe(1);
    expect(permissions().allTagsReady).toBe(false);
    expect(permissions({ event: { tags: [configured] } }).allTagsReady).toBe(
      true,
    );
  });

  test("جولة بلا قطع ليست جاهزة", () => {
    expect(permissions({ event: { tags: [] } }).allTagsReady).toBe(false);
  });
});

describe("canSave", () => {
  test("القطعة اللي ما انحفظت: متاح حتى بدون كتابة (تنحفظ فاضية)", () => {
    expect(permissions().canSave).toBe(true);
  });

  test("القطعة المحفوظة: يحتاج تعديل", () => {
    expect(permissions({ selectedTag: configured }).canSave).toBe(false);
    expect(
      permissions({ selectedTag: configured, hasChanges: true }).canSave,
    ).toBe(true);
  });

  test.each([
    ["بدون قطعة مختارة", { selectedTag: null }],
    ["مدة تجميد غلط", { freezeIsValid: false }],
    ["الصورة تتجهز", { isPreparingImage: true }],
    ["التخصيص مقفل", { event: { status: "live" } }],
  ])("ممنوع: %s", (_, overrides) => {
    expect(permissions(overrides).canSave).toBe(false);
  });
});

describe("بدء الجولة (canChangeRoundStatus لغير الشغّالة)", () => {
  const ready = { event: { tags: [configured] } };

  test("مسموح لما كل القطع محفوظة", () => {
    expect(permissions(ready).canChangeRoundStatus).toBe(true);
    expect(
      permissions({ event: { status: "paused", tags: [configured] } })
        .canChangeRoundStatus,
    ).toBe(true);
  });

  test("ممنوع إذا فيه قطعة ما انحفظت", () => {
    expect(permissions().canChangeRoundStatus).toBe(false);
  });

  test.each([
    ["تعديلات معلّقة", { hasChanges: true }],
    ["وضع التعديل", { isEditing: true }],
    ["أثناء الحفظ", { isSaving: true }],
    ["أثناء البدء", { isStarting: true }],
    ["الصورة تتجهز", { isPreparingImage: true }],
    ["أثناء التحميل", { isFetching: true }],
  ])("ممنوع: %s", (_, overrides) => {
    expect(permissions({ ...ready, ...overrides }).canChangeRoundStatus).toBe(
      false,
    );
  });
});

test("busy أثناء الحفظ أو البدء أو تجهيز الصورة", () => {
  expect(permissions().busy).toBe(false);
  expect(permissions({ isSaving: true }).busy).toBe(true);
  expect(permissions({ isStarting: true }).busy).toBe(true);
  expect(permissions({ isPreparingImage: true }).busy).toBe(true);
});

describe("شحن التعديلات وإعادة ضبط الجولة", () => {
  const maintenance = (status, extra = {}) =>
    getPermissions({
      event: { status, edits_remaining: 3, tags: [] },
      selectedTag: null,
      isEditing: false,
      hasChanges: false,
      freezeIsValid: true,
      isPreparingImage: false,
      isSaving: false,
      isStarting: false,
      isFetching: false,
      ...extra,
    });

  test.each([
    ["draft", false],
    ["live", false],
    ["paused", true],
  ])("%s: يشتغل=%s", (status, can) => {
    expect(maintenance(status).canMaintainRound).toBe(can);
  });

  test("ما يشتغلون في وضع التعديل أو وقت الحفظ", () => {
    expect(maintenance("paused", { isEditing: true }).canMaintainRound).toBe(
      false,
    );
    expect(maintenance("paused", { isSaving: true }).canMaintainRound).toBe(
      false,
    );
  });

  test.each([
    [3, false],
    [1, false],
    [0, true],
  ])("«شحن التعديلات» والتعديلات المتبقية %s: يشتغل=%s", (left, can) => {
    const result = getPermissions({
      event: { status: "paused", edits_remaining: left, tags: [] },
      selectedTag: null,
      isEditing: false,
      hasChanges: false,
      freezeIsValid: true,
      isPreparingImage: false,
      isSaving: false,
      isStarting: false,
      isFetching: false,
    });
    expect(result.canRebuild).toBe(can);
    // إعادة الضبط ما تعتمد على التعديلات
    expect(result.canMaintainRound).toBe(true);
  });

  test("«شحن التعديلات» ما يشتغل في المسودة أو الجولة الشغّالة حتى لو التعديلات 0", () => {
    for (const status of ["draft", "live"]) {
      const result = getPermissions({
        event: { status, edits_remaining: 0, tags: [] },
        selectedTag: null,
        isEditing: false,
        hasChanges: false,
        freezeIsValid: true,
        isPreparingImage: false,
        isSaving: false,
        isStarting: false,
        isFetching: false,
      });
      expect(result.canRebuild).toBe(false);
    }
  });

  test("وقت الشحن أو إعادة الضبط: كل شي ثاني يتقفل", () => {
    const result = maintenance("paused", { isMaintaining: true });
    expect(result.busy).toBe(true);
    expect(result.canRequestEdit).toBe(false);
    expect(result.canMaintainRound).toBe(false);
    expect(result.canRebuild).toBe(false);
  });
});
