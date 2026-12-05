import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse, delay } from "msw";
import { Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import i18n from "../../../i18n";
import { server } from "../../../test/server";
import { API } from "../../../test/handlers";
import { makeEvent, makeTag } from "../../../test/fixtures";
import { renderWithProviders } from "../../../test/renderWithProviders";
import CustomizationPage from "../CustomizationPage";

// تجهيز الصورة يحتاج canvas؛ هنا نرجع الملف كما هو (له اختبار مستقل)
vi.mock("../utils/prepareHintImage", () => ({
  prepareHintImage: vi.fn(async (file) => file),
}));

beforeEach(() => {
  vi.stubGlobal(
    "URL",
    Object.assign(URL, {
      createObjectURL: () => "blob:preview",
      revokeObjectURL: () => {},
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/*
  خادم وهمي بحالة: الحفظ يجهّز القطع، وتغيير الحالة يغيّرها، والتصفير يرجع القطع فاضية.
  يرجع سجل الطلبات (requests) والجولة الحالية (state.event).
*/
function mockEventServer(initial) {
  const state = { event: structuredClone(initial) };
  const requests = [];

  const applyTags = (config) => {
    state.event.tags = state.event.tags.map((tag) => {
      const saved = config.find((item) => item.tag_id === tag.tag_id);
      return saved ? { ...tag, ...saved, is_configured: true } : tag;
    });
  };

  server.use(
    http.get(`${API}/events/e1`, () => HttpResponse.json(state.event)),
    http.put(`${API}/events/e1/setup`, async ({ request }) => {
      const body = await request.json();
      requests.push({ type: "setup", body });
      applyTags(body.tags_config);
      return HttpResponse.json(state.event);
    }),
    http.put(`${API}/events/e1/edit`, async ({ request }) => {
      const body = await request.json();
      requests.push({ type: "edit", body });
      applyTags(body.tags_config);
      state.event.edits_remaining -= 1;
      return HttpResponse.json(state.event);
    }),
    http.patch(`${API}/events/e1`, async ({ request }) => {
      const body = await request.json();
      requests.push({ type: "patch", body });
      Object.assign(state.event, body);
      return HttpResponse.json(state.event);
    }),
    http.post(`${API}/events/e1/reset`, () => {
      requests.push({ type: "reset" });
      state.event.status = "paused";
      return HttpResponse.json({});
    }),
    // الكود الصحيح RBLD-ABCD-EF23؛ الباقي «غير صحيح أو مستخدم»، مثل الباك
    http.post(`${API}/events/e1/rebuild`, async ({ request }) => {
      const body = await request.json();
      requests.push({ type: "rebuild", body });
      if (body.code !== "RBLD-ABCD-EF23") {
        return HttpResponse.json(
          { detail: "Invalid or already used rebuild code." },
          { status: 400 },
        );
      }
      state.event.status = "draft";
      state.event.edits_remaining = state.event.max_edits;
      return HttpResponse.json({ status: "success", event_status: "draft" });
    }),
    http.post(`${API}/events/upload-image`, () => {
      requests.push({ type: "upload" });
      return HttpResponse.json({ url: "https://cdn.test/hint.png" });
    }),
  );

  return { state, requests };
}

function renderPage(route = "/customization/e1", options) {
  return renderWithProviders(
    <Routes>
      <Route path="/customization" element={<CustomizationPage />} />
      <Route path="/customization/:eventId" element={<CustomizationPage />} />
    </Routes>,
    { route, ...options },
  );
}

const ready = (name = "جولة يوم التأسيس") =>
  screen.findByRole("heading", { level: 1, name });
const configured = (n, overrides) =>
  makeTag(n, {
    is_configured: true,
    content: { hint: `تلميح ${n}` },
    ...overrides,
  });
const readyTags = [configured(1), configured(2), configured(3)];

describe("حالات التحميل", () => {
  test("بدون رقم جولة", async () => {
    renderPage("/customization");

    expect(
      await screen.findByText("اختر تجربة من صفحة تجاربي"),
    ).toBeInTheDocument();
  });

  test("بدون دخول", () => {
    renderPage("/customization/e1", { token: null });

    expect(screen.getByText("يرجى تسجيل الدخول")).toBeInTheDocument();
  });

  test("أثناء التحميل", async () => {
    server.use(http.get(`${API}/events/e1`, async () => delay("infinite")));
    renderPage();

    expect(await screen.findByText("جاري تحميل التجربة...")).toBeInTheDocument();
  });

  test("فشل التحميل ثم «حاول مرة أخرى»", async () => {
    let attempts = 0;
    server.use(
      http.get(`${API}/events/e1`, () => {
        attempts += 1;
        return attempts === 1
          ? HttpResponse.json({}, { status: 500 })
          : HttpResponse.json(makeEvent());
      }),
    );
    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "حدث خطأ عند استرجاع معلومات التجربة",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "حاول مرة أخرى" }),
    );

    expect(await ready()).toBeInTheDocument();
  });
});

describe("مسودة: حفظ القطع", () => {
  test("يعرض القطعة الأولى والتقدم وعدد التعديلات", async () => {
    mockEventServer(makeEvent());
    renderPage();
    await ready();

    expect(
      screen.getByRole("heading", { name: "القطعة 01" }),
    ).toBeInTheDocument();
    expect(screen.getByText("0 من 3")).toBeInTheDocument();
    expect(screen.getByText("3/3")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "ابدأ الجولة" })).toBeDisabled();
    expect(
      screen.getByText(
        "احفظ جميع القطع لتتمكن من بدء الجولة، حتى القطع الفارغة",
      ),
    ).toBeInTheDocument();
  });

  test("«حفظ» متاح للقطعة اللي ما انحفظت حتى بدون كتابة، والمعاينة متاحة", async () => {
    mockEventServer(makeEvent());
    renderPage();
    await ready();

    const actions = document.querySelector(".customization-editor__actions");
    expect(
      within(actions)
        .getAllByRole("button")
        .map((b) => b.textContent),
    ).toEqual(["حفظ", "معاينة"]);
    expect(screen.getByRole("button", { name: "حفظ" })).toBeEnabled();
  });

  test("تلميح ثم «حفظ»: يرسل القطعة للخادم على طول بدون سؤال", async () => {
    const { requests } = mockEventServer(makeEvent());
    renderPage();
    await ready();

    await userEvent.type(screen.getByLabelText("نص التلميح"), "تحت الكرسي");
    expect(screen.getByText("10/255")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "حفظ" }));

    expect(await screen.findByText("انحفظت القطعة 01.")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(requests).toEqual([
      {
        type: "setup",
        body: {
          tags_config: [
            { tag_id: "t1", tag_type: "clue", content: { hint: "تحت الكرسي" } },
          ],
        },
      },
    ]);
    expect(await screen.findByText("1 من 3")).toBeInTheDocument();
  });

  test("المسودة بدون حد: نفس القطعة تنحفظ كل ما عدّلتها", async () => {
    const { requests } = mockEventServer(makeEvent());
    renderPage();
    await ready();
    const hint = screen.getByLabelText("نص التلميح");

    for (const text of ["أ", "ب", "ج"]) {
      await userEvent.type(hint, text);
      await userEvent.click(screen.getByRole("button", { name: "حفظ" }));
      await waitFor(() =>
        expect(screen.getByRole("button", { name: "حفظ" })).toBeDisabled(),
      );
    }

    expect(requests.map((r) => r.type)).toEqual(["setup", "setup", "setup"]);
    expect(requests[2].body.tags_config[0].content).toEqual({ hint: "أبج" });
    expect(screen.getByText("3/3")).toBeInTheDocument();
  });

  test("فخ تجميد: مدة غلط تقفل «حفظ»، والمدة الصحيحة تنحفظ", async () => {
    const { requests } = mockEventServer(makeEvent());
    renderPage();
    await ready();

    await userEvent.click(screen.getByRole("radio", { name: /^تجميد/ }));
    const seconds = screen.getByRole("spinbutton", {
      name: "مدة التجميد بالثواني",
    });
    await userEvent.clear(seconds);
    await userEvent.type(seconds, "500");
    expect(screen.getByRole("button", { name: "حفظ" })).toBeDisabled();

    await userEvent.clear(seconds);
    await userEvent.type(seconds, "45");
    await userEvent.click(screen.getByRole("button", { name: "حفظ" }));

    await screen.findByText("انحفظت القطعة 01.");
    expect(requests[0].body.tags_config).toEqual([
      { tag_id: "t1", tag_type: "trap", content: { freeze: 45 } },
    ]);
  });

  test("التسلسلي ما فيه فخاخ", async () => {
    mockEventServer(makeEvent({ mode: "seq" }));
    renderPage();
    await ready();

    expect(
      screen.queryByRole("group", { name: /الفخ/ }),
    ).not.toBeInTheDocument();
  });

  test("صورة التلميح: تنرفع وقت «حفظ»، والقطعة تحفظ رابطها", async () => {
    const { requests } = mockEventServer(makeEvent());
    const { container } = renderPage();
    await ready();

    const file = new File(["png"], "hint.png", { type: "image/png" });
    await userEvent.upload(container.querySelector('input[type="file"]'), file);
    expect(
      await screen.findByRole("img", { name: "تلميح" }),
    ).toBeInTheDocument();
    expect(requests).toEqual([]);

    await userEvent.click(screen.getByRole("button", { name: "حفظ" }));

    await screen.findByText("انحفظت القطعة 01.");
    expect(requests.map((r) => r.type)).toEqual(["upload", "setup"]);
    expect(requests[1].body.tags_config[0].content).toEqual({
      hint: "",
      image: "https://cdn.test/hint.png",
    });
  });

  test("الانتقال لقطعة ثانية مع تعديلات غير محفوظة يسأل أول", async () => {
    mockEventServer(makeEvent());
    const confirm = vi
      .spyOn(window, "confirm")
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(true);
    renderPage();
    await ready();

    await userEvent.type(screen.getByLabelText("نص التلميح"), "x");
    await userEvent.click(screen.getByRole("button", { name: /^القطعة 2،/ }));
    expect(
      screen.getByRole("heading", { name: "القطعة 01" }),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /^القطعة 2،/ }));
    expect(
      screen.getByRole("heading", { name: "القطعة 02" }),
    ).toBeInTheDocument();
    expect(confirm).toHaveBeenCalledTimes(2);
  });

  test("قطعة فاضية بدون كتابة: «حفظ» يحفظها بتلميح فاضي", async () => {
    const { requests } = mockEventServer(makeEvent());
    renderPage();
    await ready();

    await userEvent.click(screen.getByRole("button", { name: "حفظ" }));

    await screen.findByText("انحفظت القطعة 01.");
    expect(requests[0].body.tags_config).toEqual([
      { tag_id: "t1", tag_type: "clue", content: { hint: "" } },
    ]);
    expect(await screen.findByText("1 من 3")).toBeInTheDocument();
  });

  test("قطعة محفوظة بدون تعديل: «حفظ» معطّل", async () => {
    mockEventServer(makeEvent({ tags: readyTags }));
    renderPage();
    await ready();

    expect(screen.getByRole("button", { name: "حفظ" })).toBeDisabled();
    await userEvent.type(screen.getByLabelText("نص التلميح"), "!");
    expect(screen.getByRole("button", { name: "حفظ" })).toBeEnabled();
  });

  test("فيه تعديل ما انحفظ: «ابدأ الجولة» معطّل لين يحفظ", async () => {
    mockEventServer(makeEvent({ tags: readyTags }));
    renderPage();
    await ready();
    expect(screen.getByRole("button", { name: "ابدأ الجولة" })).toBeEnabled();

    await userEvent.type(screen.getByLabelText("نص التلميح"), "!");
    expect(screen.getByRole("button", { name: "ابدأ الجولة" })).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: "حفظ" }));
    await screen.findByText("انحفظت القطعة 01.");
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "ابدأ الجولة" })).toBeEnabled(),
    );
  });
});

describe("شكل الصفحة", () => {
  const tagButton = (n) =>
    screen.getByRole("button", { name: new RegExp(`^القطعة ${n}،`) });

  test("القطعة المختارة دائمًا مميزة، و«قيد التعديل» بس لما التخصيص مسموح", async () => {
    mockEventServer(makeEvent({ status: "paused", tags: readyTags }));
    renderPage();
    await ready();

    // متوقفة بدون تعديل: مقفولة، بس الاختيار ظاهر
    await userEvent.click(tagButton(2));
    expect(tagButton(2)).toHaveClass("class-tag--current");
    expect(tagButton(2)).toHaveAttribute("aria-pressed", "true");
    expect(tagButton(1)).not.toHaveClass("class-tag--current");
    expect(screen.queryByText("قيد التعديل")).not.toBeInTheDocument();
  });

  test("في المسودة: القطعة المختارة المحفوظة تكتب «قيد التعديل»", async () => {
    mockEventServer(makeEvent({ tags: readyTags }));
    renderPage();
    await ready();

    expect(tagButton(1)).toHaveClass("class-tag--current");
    expect(tagButton(1)).toHaveTextContent("قيد التعديل");
  });

  test("«إنهاء الجولة» بإطار أحمر مو خلفية", async () => {
    mockEventServer(makeEvent({ status: "live", tags: readyTags }));
    renderPage();
    await ready();

    const stop = screen.getByRole("button", { name: "إنهاء الجولة" });
    expect(stop).toHaveClass("ui-button--outline", "round-stop");
    expect(stop).not.toHaveClass("ui-button--danger");
  });

  test("«معاينة» يفتح معاينة صفحات السكان على القطعة المختارة", async () => {
    mockEventServer(makeEvent({ tags: readyTags }));
    const { location } = renderPage();
    await ready();

    await userEvent.click(tagButton(2));
    await userEvent.click(screen.getByRole("button", { name: "معاينة" }));

    const dialog = await screen.findByRole("dialog", { name: "مسح ناجح" });
    const frame = within(dialog).getByTitle(i18n.t("customization.preview.frameTitle"));
    const url = new URL(frame.getAttribute("src"), window.location.origin);
    expect(url.pathname).toBe("/customization/e1/preview/frame");
    expect(url.searchParams.get("tag")).toBe("t2");
    expect(location.current.pathname).toBe("/customization/e1");
  });

  test("زر القلم بدون إطار", async () => {
    mockEventServer(makeEvent());
    renderPage();
    await ready();

    expect(
      screen.getByRole("button", { name: "تعديل اسم التجربة" }),
    ).toHaveClass("event-name-edit");
  });
});

describe("الجولة", () => {
  test("كل القطع جاهزة: «ابدأ الجولة» يشغّلها ويقفل التخصيص", async () => {
    const { requests } = mockEventServer(makeEvent({ tags: readyTags }));
    renderPage();
    await ready();

    await userEvent.click(screen.getByRole("button", { name: "ابدأ الجولة" }));

    expect(
      await screen.findByRole("button", { name: "إنهاء الجولة" }),
    ).toBeInTheDocument();
    expect(requests).toEqual([{ type: "patch", body: { status: "live" } }]);
    expect(screen.getByLabelText("نص التلميح")).toBeDisabled();
  });

  test("الجولة الشغّالة: «إنهاء الجولة» يسأل ثم يوقفها", async () => {
    const { requests } = mockEventServer(
      makeEvent({ status: "live", tags: readyTags }),
    );
    renderPage();
    await ready();

    await userEvent.click(screen.getByRole("button", { name: "إنهاء الجولة" }));
    const dialog = await screen.findByRole("dialog", { name: "إيقاف الجولة" });
    await userEvent.click(within(dialog).getByRole("button", { name: "نعم" }));

    expect(
      await screen.findByRole("button", { name: "ابدأ الجولة" }),
    ).toBeInTheDocument();
    expect(requests).toEqual([{ type: "patch", body: { status: "paused" } }]);
  });

  test("تراجع عن الإيقاف ما يرسل شي", async () => {
    const { requests } = mockEventServer(
      makeEvent({ status: "live", tags: readyTags }),
    );
    renderPage();
    await ready();

    await userEvent.click(screen.getByRole("button", { name: "إنهاء الجولة" }));
    await userEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "إلغاء",
      }),
    );

    expect(requests).toEqual([]);
  });

  test("فشل البدء: رسالة", async () => {
    mockEventServer(makeEvent({ tags: readyTags }));
    server.use(
      http.patch(`${API}/events/e1`, () =>
        HttpResponse.json({}, { status: 400 }),
      ),
    );
    renderPage();
    await ready();

    await userEvent.click(screen.getByRole("button", { name: "ابدأ الجولة" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "تعذر تحديث حالة الجولة",
    );
  });
});

describe("الجولة المتوقفة: تعديل الباقة", () => {
  // يدخل وضع تعديل الباقة: «تعديل الباقة» ثم «نعم»
  async function startEditing() {
    await userEvent.click(screen.getByRole("button", { name: "تعديل التجربة" }));
    await userEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "نعم",
      }),
    );
    await waitFor(() =>
      expect(screen.getByLabelText("نص التلميح")).toBeEnabled(),
    );
  }

  test("الصيد المفتوح: تأكيد وتصفير، تعديل قطعة وحدة، و«حفظ» يسأل ثم يرسلها ويخصم تعديل", async () => {
    const { requests } = mockEventServer(
      makeEvent({ status: "paused", tags: readyTags }),
    );
    renderPage();
    await ready();
    expect(screen.getByLabelText("نص التلميح")).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: "تعديل التجربة" }));
    const dialog = await screen.findByRole("dialog", { name: "تعديل التجربة" });
    // الصيد المفتوح: تنبيه إن التعديل يعيد ضبط الجولة الحين
    expect(dialog).toHaveTextContent("التعديل يعيد ضبط الجولة الحين");
    expect(dialog).toHaveTextContent("تنمسح نقاط اللاعبين وتقدّمهم حتى لو لغيت");
    expect(dialog).toHaveTextContent("المتاح: 3");
    await userEvent.click(within(dialog).getByRole("button", { name: "نعم" }));
    await waitFor(() =>
      expect(screen.getByLabelText("نص التلميح")).toBeEnabled(),
    );
    expect(requests.map((r) => r.type)).toEqual(["reset"]);

    await userEvent.type(screen.getByLabelText("نص التلميح"), " جديد");
    await userEvent.click(screen.getByRole("button", { name: "حفظ" }));

    const confirm = await screen.findByRole("dialog", {
      name: "حفظ التعديلات",
    });
    expect(confirm).toHaveTextContent(
      "بينحسب عليك تعديل من التعديلات المتاحة (3)",
    );
    await userEvent.click(within(confirm).getByRole("button", { name: "نعم" }));

    expect(
      await screen.findByText("انحفظ تعديل القطعة 01."),
    ).toBeInTheDocument();
    expect(requests.map((r) => r.type)).toEqual(["reset", "edit"]);
    expect(requests[1].body.tags_config).toEqual([
      { tag_id: "t1", tag_type: "clue", content: { hint: "تلميح 1 جديد" } },
    ]);
    expect(await screen.findByText("2/3")).toBeInTheDocument();

    // التعديل انتهى: القطعة الثانية تحتاج «تعديل الباقة» من جديد
    expect(
      screen.queryByRole("button", { name: "إلغاء التعديل" }),
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText("نص التلميح")).toBeDisabled();
    expect(screen.getByRole("button", { name: "تعديل التجربة" })).toBeEnabled();
  });

  test("وضع التعديل: زرين «حفظ» و«إلغاء التعديل»، و«حفظ» يحتاج تعديل", async () => {
    mockEventServer(
      makeEvent({ status: "paused", mode: "seq", tags: readyTags }),
    );
    renderPage();
    await ready();
    await startEditing();

    const actions = document.querySelector(".customization-editor__actions");
    expect(
      within(actions)
        .getAllByRole("button")
        .map((b) => b.textContent),
    ).toEqual(["حفظ", "إلغاء التعديل", "معاينة"]);
    expect(screen.getByRole("button", { name: "حفظ" })).toBeDisabled();

    await userEvent.type(screen.getByLabelText("نص التلميح"), "!");
    expect(screen.getByRole("button", { name: "حفظ" })).toBeEnabled();
  });

  test("آخر تعديل: نفس السؤال بالعدد الباقي", async () => {
    mockEventServer(
      makeEvent({
        status: "paused",
        mode: "seq",
        edits_remaining: 1,
        tags: readyTags,
      }),
    );
    renderPage();
    await ready();
    await startEditing();

    await userEvent.type(screen.getByLabelText("نص التلميح"), "!");
    await userEvent.click(screen.getByRole("button", { name: "حفظ" }));

    expect(
      await screen.findByRole("dialog", { name: "حفظ التعديلات" }),
    ).toHaveTextContent("بينحسب عليك تعديل من التعديلات المتاحة (1)");
  });

  test("تراجع عن حفظ التعديل ما يرسل شي، ويبقى في وضع التعديل بتعديله", async () => {
    const { requests } = mockEventServer(
      makeEvent({ status: "paused", mode: "seq", tags: readyTags }),
    );
    renderPage();
    await ready();
    await startEditing();

    await userEvent.type(screen.getByLabelText("نص التلميح"), "!");
    await userEvent.click(screen.getByRole("button", { name: "حفظ" }));
    await userEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "إلغاء",
      }),
    );

    expect(requests).toEqual([]);
    expect(screen.getByLabelText("نص التلميح")).toHaveValue("تلميح 1!");
    expect(
      screen.getByRole("button", { name: "إلغاء التعديل" }),
    ).toBeInTheDocument();
  });

  test("«إلغاء التعديل» مع تعديل يفتح نافذة تأكيد (مو alert)، والموافقة ترجع المحفوظ بدون ما ينخصم شي", async () => {
    const { requests } = mockEventServer(
      makeEvent({ status: "paused", mode: "seq", tags: readyTags }),
    );
    const alertConfirm = vi.spyOn(window, "confirm");
    renderPage();
    await ready();
    await startEditing();
    await userEvent.type(screen.getByLabelText("نص التلميح"), "!");

    // تراجع: يبقى في وضع التعديل
    await userEvent.click(
      screen.getByRole("button", { name: "إلغاء التعديل" }),
    );
    let dialog = await screen.findByRole("dialog", { name: "إلغاء التعديل" });
    expect(dialog).toHaveTextContent(
      "تبي تلغي التعديل؟ ما بنحفظ تغييراتك، وما بنحسبه من تعديلاتك",
    );
    await userEvent.click(
      within(dialog).getByRole("button", { name: "إلغاء" }),
    );
    expect(screen.getByLabelText("نص التلميح")).toBeEnabled();

    // موافقة: يطلع من التعديل ويرجع المحفوظ
    await userEvent.click(
      screen.getByRole("button", { name: "إلغاء التعديل" }),
    );
    dialog = await screen.findByRole("dialog", { name: "إلغاء التعديل" });
    await userEvent.click(within(dialog).getByRole("button", { name: "نعم" }));

    await waitFor(() =>
      expect(screen.getByLabelText("نص التلميح")).toBeDisabled(),
    );
    expect(screen.getByLabelText("نص التلميح")).toHaveValue("تلميح 1");
    expect(screen.getByText("3/3")).toBeInTheDocument();
    expect(alertConfirm).not.toHaveBeenCalled();
    expect(requests).toEqual([]);
  });

  test("«إلغاء التعديل» بدون أي تعديل: يطلع مباشرة بدون سؤال", async () => {
    const { requests } = mockEventServer(
      makeEvent({ status: "paused", mode: "seq", tags: readyTags }),
    );
    renderPage();
    await ready();

    await userEvent.click(screen.getByRole("button", { name: "تعديل التجربة" }));
    await userEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "نعم",
      }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "إلغاء التعديل" }),
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByLabelText("نص التلميح")).toBeDisabled();
    expect(requests).toEqual([]);
  });

  test("بدون تعديلات متبقية: «تعديل الباقة» معطّل", async () => {
    mockEventServer(
      makeEvent({ status: "paused", edits_remaining: 0, tags: readyTags }),
    );
    renderPage();
    await ready();

    expect(screen.getByRole("button", { name: "تعديل التجربة" })).toBeDisabled();
  });
});

describe("دليل حالات القطع", () => {
  const legendItems = () =>
    screen.getByLabelText("دليل حالات القطع").textContent;

  test("التسلسلي: غير محفوظة ← الحالية ← جاهزة، وبدون «فيها فخ»", async () => {
    mockEventServer(makeEvent({ mode: "seq" }));
    renderPage();
    await ready();

    expect(legendItems()).toBe("غير محفوظةالحاليةجاهزة");
  });

  test("الصيد المفتوح: غير محفوظة ← الحالية ← جاهزة ← فيها فخ", async () => {
    mockEventServer(makeEvent({ mode: "open" }));
    renderPage();
    await ready();

    expect(legendItems()).toBe("غير محفوظةالحاليةجاهزةفيها فخ");
  });
});

describe("إعادة ضبط الجولة وشحن التعديلات", () => {
  // موقفة وخلصت التعديلات: الحالة اللي يشتغل فيها الزرين
  const pausedEvent = (overrides) =>
    makeEvent({
      status: "paused",
      edits_remaining: 0,
      tags: readyTags,
      ...overrides,
    });

  test("موقفة وباقي تعديلات: «شحن التعديلات» معطّل مع السبب، و«إعادة ضبط الجولة» شغّال", async () => {
    mockEventServer(pausedEvent({ edits_remaining: 2 }));
    renderPage();
    await ready();

    expect(
      screen.getByRole("button", { name: "شحن التعديلات" }),
    ).toBeDisabled();
    expect(
      screen.getByText("«شحن التعديلات» يتفعّل لما تخلص تعديلاتك."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "إعادة ضبط الجولة" }),
    ).toBeEnabled();
  });

  test("موقفة والتعديلات 0: «شحن التعديلات» يشتغل وبدون سطر السبب", async () => {
    mockEventServer(pausedEvent());
    renderPage();
    await ready();

    expect(screen.getByRole("button", { name: "شحن التعديلات" })).toBeEnabled();
    expect(
      screen.queryByText("«شحن التعديلات» يتفعّل لما تخلص تعديلاتك."),
    ).not.toBeInTheDocument();
  });

  test("التسلسلي: «تعديل الباقة» بدون تنبيه إعادة الضبط", async () => {
    mockEventServer(pausedEvent({ mode: "seq", edits_remaining: 3 }));
    renderPage();
    await ready();

    await userEvent.click(screen.getByRole("button", { name: "تعديل التجربة" }));
    const dialog = await screen.findByRole("dialog", { name: "تعديل التجربة" });
    expect(dialog).toHaveTextContent("تقدر تعدّل قطعة وحدة");
    expect(dialog).not.toHaveTextContent("يعيد ضبط الجولة");
  });

  test("المسودة: الأزرار الثلاثة ظاهرة بس معطّلة لين تبدأ الجولة", async () => {
    mockEventServer(makeEvent());
    renderPage();
    await ready();

    expect(screen.getByRole("button", { name: "تعديل التجربة" })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "شحن التعديلات" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "إعادة ضبط الجولة" }),
    ).toBeDisabled();
    expect(
      screen.getByText(/يشتغلون بعد ما تبدأ الجولة وتوقفها/),
    ).toBeInTheDocument();
  });

  test("الجولة الشغّالة: الزرين يطلعون معطّلين مع «أوقف الجولة أول»", async () => {
    mockEventServer(pausedEvent({ status: "live" }));
    renderPage();
    await ready();

    expect(
      screen.getByRole("button", { name: "شحن التعديلات" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "إعادة ضبط الجولة" }),
    ).toBeDisabled();
    expect(screen.getByText(/أوقف الجولة أول/)).toBeInTheDocument();
  });

  test("«إعادة ضبط الجولة» يسأل، والتراجع ما يرسل شي", async () => {
    const { requests } = mockEventServer(pausedEvent());
    renderPage();
    await ready();

    await userEvent.click(
      screen.getByRole("button", { name: "إعادة ضبط الجولة" }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: "إعادة ضبط الجولة",
    });
    expect(dialog).toHaveTextContent("بينمسح تقدّم كل اللاعبين ونقاطهم");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "إلغاء" }),
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(requests).toEqual([]);
  });

  test("«إعادة ضبط الجولة» بعد «نعم»: يرسل reset وتطلع رسالة", async () => {
    const { requests } = mockEventServer(pausedEvent());
    renderPage();
    await ready();

    await userEvent.click(
      screen.getByRole("button", { name: "إعادة ضبط الجولة" }),
    );
    await userEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "نعم",
      }),
    );

    expect(await screen.findByText("انعاد ضبط الجولة")).toBeInTheDocument();
    expect(requests.map((r) => r.type)).toEqual(["reset"]);
  });

  test("شحن التعديلات: الكود يتنسّق وهو يكتب، و«شحن» ما يشتغل لين يكمل", async () => {
    const { requests } = mockEventServer(pausedEvent());
    renderPage();
    await ready();

    await userEvent.click(
      screen.getByRole("button", { name: "شحن التعديلات" }),
    );
    const dialog = await screen.findByRole("dialog", { name: "شحن التعديلات" });
    expect(dialog).toHaveTextContent("الكود يرجّع الجولة مسودة");
    expect(dialog).toHaveTextContent("3 من 3");

    const input = within(dialog).getByLabelText("كود الشحن");
    const submit = within(dialog).getByRole("button", { name: "شحن" });
    expect(input).toHaveFocus();
    expect(submit).toBeDisabled();

    // حروف صغيرة ومسافات، وحرف O الممنوع ينشال
    await userEvent.type(input, "abcd o");
    expect(input).toHaveValue("RBLD-ABCD");
    expect(submit).toBeDisabled();

    await userEvent.type(input, "ef2");
    expect(input).toHaveValue("RBLD-ABCD-EF2");
    await userEvent.tab();
    expect(within(dialog).getByRole("alert")).toHaveTextContent("الكود ناقص");

    await userEvent.type(input, "3");
    expect(input).toHaveValue("RBLD-ABCD-EF23");
    expect(submit).toBeEnabled();
    expect(requests).toEqual([]);
  });

  test("شحن بكود صحيح: يرسله، الجولة ترجع مسودة، والزرين يتعطّلون", async () => {
    const { requests } = mockEventServer(pausedEvent({ edits_remaining: 0 }));
    renderPage();
    await ready();

    await userEvent.click(
      screen.getByRole("button", { name: "شحن التعديلات" }),
    );
    const dialog = await screen.findByRole("dialog", { name: "شحن التعديلات" });
    // اللصق بالشكل الكامل يشتغل
    await userEvent.click(within(dialog).getByLabelText("كود الشحن"));
    await userEvent.paste(" rbld-abcd-ef23 ");
    await userEvent.click(within(dialog).getByRole("button", { name: "شحن" }));

    expect(
      await screen.findByText("انشحنت التعديلات، والجولة رجعت مسودة"),
    ).toBeInTheDocument();
    expect(requests).toEqual([
      { type: "rebuild", body: { code: "RBLD-ABCD-EF23" } },
    ]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "شحن التعديلات" }),
      ).toBeDisabled(),
    );
    expect(
      screen.getByRole("button", { name: "إعادة ضبط الجولة" }),
    ).toBeDisabled();
    expect(screen.getByLabelText("نص التلميح")).toBeEnabled();
  });

  test("كود غلط أو مستخدم: رسالة الباك بالعربي داخل النافذة، وتختفي لما يعدّل", async () => {
    mockEventServer(pausedEvent());
    renderPage();
    await ready();

    await userEvent.click(
      screen.getByRole("button", { name: "شحن التعديلات" }),
    );
    const dialog = await screen.findByRole("dialog", { name: "شحن التعديلات" });
    const input = within(dialog).getByLabelText("كود الشحن");
    await userEvent.type(input, "ZZZZZZZZ{Enter}");

    expect(
      await within(dialog).findByText("الكود غير صحيح أو مستخدم من قبل"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("dialog", { name: "شحن التعديلات" }),
    ).toBeInTheDocument();

    await userEvent.type(input, "{Backspace}");
    expect(
      within(dialog).queryByText("الكود غير صحيح أو مستخدم من قبل"),
    ).not.toBeInTheDocument();
  });
});

test("تعديل اسم الجولة من العنوان", async () => {
  const { requests } = mockEventServer(makeEvent());
  renderPage();
  await ready();

  await userEvent.click(
    screen.getByRole("button", { name: "تعديل اسم التجربة" }),
  );
  const input = screen.getByRole("textbox", { name: "اسم التجربة" });
  await userEvent.clear(input);
  await userEvent.type(input, "مكتب الشركة{Enter}");

  expect(await ready("مكتب الشركة")).toBeInTheDocument();
  expect(requests).toEqual([{ type: "patch", body: { title: "مكتب الشركة" } }]);
});

// خطأ معروف (وصول): بعد حفظ الاسم، useEventRename يرجّع التركيز لزر القلم داخل
// requestAnimationFrame. أحيانًا الإطار يجي قبل ما يرسم React الزر (ref = null)،
// فيضيع التركيز على body. الاختبار يشغّل requestAnimationFrame فورًا عشان يكشفها كل مرة.
// موجود كذلك في Dev (نفس الطريقة داخل CustomizationPage).
// test.fails = يصف السلوك الصحيح ويُتوقع فشله حتى ينصلح. بعد الإصلاح احذف .fails
test.fails("خطأ معروف: بعد حفظ الاسم يرجع التركيز لزر القلم", async () => {
  vi.stubGlobal("requestAnimationFrame", (callback) => {
    callback();
    return 0;
  });
  mockEventServer(makeEvent());
  renderPage();
  await ready();

  await userEvent.click(
    screen.getByRole("button", { name: "تعديل اسم التجربة" }),
  );
  const input = screen.getByRole("textbox", { name: "اسم التجربة" });
  await userEvent.clear(input);
  await userEvent.type(input, "مكتب الشركة{Enter}");
  await ready("مكتب الشركة");

  await waitFor(
    () =>
      expect(
        screen.getByRole("button", { name: "تعديل اسم التجربة" }),
      ).toHaveFocus(),
    {
      timeout: 500,
    },
  );
});
