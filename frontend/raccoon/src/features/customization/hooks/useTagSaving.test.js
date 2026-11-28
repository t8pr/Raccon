import { act, renderHook } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, test, vi } from "vitest";

import { server } from "../../../test/server";
import { API } from "../../../test/handlers";
import { makeEvent, makeTag } from "../../../test/fixtures";
import { useTagSaving } from "./useTagSaving";

const tags = [
  makeTag(1),
  makeTag(2, { is_configured: true, tag_type: "trap", content: { boom: 1 } }),
];

function makeTagForm(form = {}) {
  return {
    selectedTag: tags[0],
    form: {
      hint: "عند الباب",
      image: "",
      trap: "none",
      freezeSeconds: 60,
      ...form,
    },
    reset: vi.fn(),
    setImage: vi.fn(),
  };
}

// يسجل كل طلب حفظ: المسار والمحتوى
function recordSaves(response = () => HttpResponse.json({ ok: true })) {
  const requests = [];
  const record = async ({ request }) => {
    const path = new URL(request.url).pathname;
    requests.push({ path, body: await request.json().catch(() => null) });
    return response();
  };
  server.use(
    http.put(`${API}/events/e1/setup`, record),
    http.put(`${API}/events/e1/edit`, record),
    http.post(`${API}/events/e1/reset`, record),
  );
  return requests;
}

function renderSaving({
  event = makeEvent({ tags }),
  tagForm = makeTagForm(),
  supportsTraps = true,
} = {}) {
  const refetch = vi.fn().mockResolvedValue({});
  const view = renderHook(() =>
    useTagSaving({ eventId: "e1", event, refetch, tagForm, supportsTraps }),
  );
  return { ...view, refetch, tagForm };
}

const draft = () => makeEvent({ tags });
const paused = (edits = 3) =>
  makeEvent({ tags, status: "paused", mode: "seq", edits_remaining: edits });

describe("«حفظ» يرسل القطعة الحالية بس", () => {
  test("المسودة: طلب setup بالقطعة، ثم يحدّث ويمسح النموذج", async () => {
    const requests = recordSaves();
    const { result, tagForm, refetch } = renderSaving({ event: draft() });

    await act(() => result.current.saveTag({ allowed: true }));

    expect(requests).toEqual([
      {
        path: "/events/e1/setup",
        body: {
          tags_config: [
            { tag_id: "t1", tag_type: "clue", content: { hint: "عند الباب" } },
          ],
        },
      },
    ]);
    expect(refetch).toHaveBeenCalled();
    expect(tagForm.reset).toHaveBeenCalled();
    expect(result.current.saveSuccess).toBe("انحفظت القطعة 01.");
  });

  test("المسودة بدون حد: كل ضغطة طلب جديد", async () => {
    const requests = recordSaves();
    const { result } = renderSaving({ event: draft() });

    await act(() => result.current.saveTag({ allowed: true }));
    await act(() => result.current.saveTag({ allowed: true }));
    await act(() => result.current.saveTag({ allowed: true }));

    expect(requests.map((r) => r.path)).toEqual([
      "/events/e1/setup",
      "/events/e1/setup",
      "/events/e1/setup",
    ]);
  });

  test("وضع التعديل: طلب edit بالقطعة، ثم يقفل التعديل", async () => {
    const requests = recordSaves();
    const { result } = renderSaving({ event: paused() });
    await act(() => result.current.startEditing({ allowed: true }));

    await act(() => result.current.saveTag({ allowed: true }));

    expect(requests).toEqual([
      {
        path: "/events/e1/edit",
        body: {
          tags_config: [
            { tag_id: "t1", tag_type: "clue", content: { hint: "عند الباب" } },
          ],
        },
      },
    ]);
    expect(result.current.isEditing).toBe(false);
    expect(result.current.saveSuccess).toBe("انحفظ تعديل القطعة 01.");
  });

  test("فخ في الصيد المفتوح يُحفظ كفخ", async () => {
    const requests = recordSaves();
    const { result } = renderSaving({
      tagForm: makeTagForm({ trap: "freeze", freezeSeconds: "45" }),
    });

    await act(() => result.current.saveTag({ allowed: true }));

    expect(requests[0].body.tags_config).toEqual([
      { tag_id: "t1", tag_type: "trap", content: { freeze: 45 } },
    ]);
  });

  test("التسلسلي يتجاهل الفخ ويحفظ تلميح", async () => {
    const requests = recordSaves();
    const { result } = renderSaving({
      tagForm: makeTagForm({ trap: "boom" }),
      supportsTraps: false,
    });

    await act(() => result.current.saveTag({ allowed: true }));

    expect(requests[0].body.tags_config[0]).toMatchObject({
      tag_type: "clue",
      content: { hint: "عند الباب" },
    });
  });

  test("الصورة الجديدة تنرفع أول وينحفظ رابطها", async () => {
    const requests = recordSaves();
    server.use(
      http.post(`${API}/events/upload-image`, () =>
        HttpResponse.json({ url: "https://cdn.test/h.png" }),
      ),
    );
    const tagForm = makeTagForm({
      image: new Blob(["x"], { type: "image/png" }),
    });
    const { result } = renderSaving({ tagForm });

    await act(() => result.current.saveTag({ allowed: true }));

    expect(requests[0].body.tags_config[0].content).toEqual({
      hint: "عند الباب",
      image: "https://cdn.test/h.png",
    });
    // لو فشل الحفظ بعدها، إعادة المحاولة ما ترفعها مرة ثانية
    expect(tagForm.setImage).toHaveBeenCalledWith("https://cdn.test/h.png");
  });

  test("الخادم ما رجّع رابط الصورة: رسالة خطأ بدون حفظ", async () => {
    const requests = recordSaves();
    server.use(
      http.post(`${API}/events/upload-image`, () => HttpResponse.json({})),
    );
    const { result, tagForm } = renderSaving({
      tagForm: makeTagForm({ image: new Blob(["x"], { type: "image/png" }) }),
    });

    await act(() => result.current.saveTag({ allowed: true }));

    expect(result.current.saveError).toBe(
      "لم يرجع الخادم رابط الصورة. حاول مرة أخرى.",
    );
    expect(requests).toEqual([]);
    expect(tagForm.reset).not.toHaveBeenCalled();
  });

  test.each([
    ["المسودة", draft, "حدث خطأ أثناء حفظ إعدادات القطعة."],
    ["وضع التعديل", paused, "تعذر حفظ تعديلات الباقة."],
  ])(
    "فشل الحفظ (%s): رسالة الخادم، والتعديل يبقى في النموذج",
    async (_, makeEventFor, message) => {
      recordSaves(() => HttpResponse.json({}, { status: 500 }));
      const { result, refetch, tagForm } = renderSaving({
        event: makeEventFor(),
      });

      await act(() => result.current.saveTag({ allowed: true }));

      expect(result.current.saveError).toBe(message);
      expect(refetch).not.toHaveBeenCalled();
      expect(tagForm.reset).not.toHaveBeenCalled();
    },
  );

  test("allowed=false ما يرسل شي", async () => {
    const requests = recordSaves();
    const { result } = renderSaving();

    await act(() => result.current.saveTag({ allowed: false }));

    expect(requests).toEqual([]);
  });
});

describe("وضع التعديل", () => {
  test("الصيد المفتوح يصفّر الجولة قبل التعديل", async () => {
    const requests = recordSaves();
    const { result, refetch } = renderSaving({
      event: makeEvent({ tags, status: "paused", mode: "open" }),
    });

    await act(() => result.current.startEditing({ allowed: true }));

    expect(requests.map((r) => r.path)).toEqual(["/events/e1/reset"]);
    expect(refetch).toHaveBeenCalled();
    expect(result.current.isEditing).toBe(true);
  });

  test("التسلسلي يدخل التعديل بدون تصفير", async () => {
    const requests = recordSaves();
    const { result } = renderSaving({
      event: makeEvent({ tags, status: "paused", mode: "seq" }),
    });

    await act(() => result.current.startEditing({ allowed: true }));

    expect(requests).toEqual([]);
    expect(result.current.isEditing).toBe(true);
  });

  test("فشل التصفير: رسالة وما يدخل التعديل", async () => {
    recordSaves(() =>
      HttpResponse.json({ detail: "Cannot reset" }, { status: 400 }),
    );
    const { result } = renderSaving({
      event: makeEvent({ tags, status: "paused", mode: "open" }),
    });

    await act(() => result.current.startEditing({ allowed: true }));

    expect(result.current.saveError).toBe("Cannot reset");
    expect(result.current.isEditing).toBe(false);
  });

  test("cancelEditing يرجع كل شي", async () => {
    recordSaves();
    const { result, tagForm } = renderSaving({
      event: makeEvent({ tags, status: "paused", mode: "seq" }),
    });
    await act(() => result.current.startEditing({ allowed: true }));

    let cancelled;
    act(() => {
      cancelled = result.current.cancelEditing();
    });

    expect(cancelled).toBe(true);
    expect(result.current.isEditing).toBe(false);
    expect(tagForm.reset).toHaveBeenCalled();
  });
});
