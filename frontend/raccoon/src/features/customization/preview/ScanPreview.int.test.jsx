import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { Route, Routes } from "react-router-dom";
import { describe, expect, test } from "vitest";

import { server } from "../../../test/server";
import { API } from "../../../test/handlers";
import { makeEvent, makeTag } from "../../../test/fixtures";
import { renderWithProviders } from "../../../test/renderWithProviders";
import ScanPreviewPage from "./ScanPreviewPage";
import ScanPreviewFrame from "./ScanPreviewFrame";
import { PREVIEW_SCREENS, defaultScreenFor } from "./previewScreens";

// جولة فيها: قطعة بتلميح وصورة، قطعة بدون تلميح، فخ تجميد 90 ث
const event = makeEvent({
  mode: "open",
  tags: [
    makeTag(1, {
      is_configured: true,
      content: { hint: "تحت الكرسي", image: "https://cdn.test/1.png" },
    }),
    makeTag(2, { is_configured: true, content: { hint: "" } }),
    makeTag(3, {
      is_configured: true,
      tag_type: "trap",
      content: { freeze: 90 },
    }),
  ],
});

function mockEvent(data = event) {
  server.use(http.get(`${API}/events/e1`, () => HttpResponse.json(data)));
}

function render(route) {
  return renderWithProviders(
    <Routes>
      <Route path="/customization/:eventId" element={<p>صفحة التجهيز</p>} />
      <Route
        path="/customization/:eventId/preview"
        element={<ScanPreviewPage />}
      />
      <Route
        path="/customization/:eventId/preview/frame"
        element={<ScanPreviewFrame />}
      />
    </Routes>,
    { route },
  );
}

const title = (name) => screen.findByRole("heading", { level: 1, name });

describe("الشاشات حسب النمط", () => {
  test("التسلسلي ما فيه فخاخ، والصيد المفتوح فيه", () => {
    expect(PREVIEW_SCREENS.seq).toContain("skipped");
    expect(PREVIEW_SCREENS.seq).not.toContain("boom");
    expect(PREVIEW_SCREENS.seq).not.toContain("claimed");
    expect(PREVIEW_SCREENS.open).toContain("claimed");
    expect(PREVIEW_SCREENS.open).toEqual(
      expect.arrayContaining([
        "choose",
        "planted",
        "boom",
        "frozen",
        "unfrozen",
      ]),
    );
    expect(PREVIEW_SCREENS.open).not.toContain("skipped");
  });

  test.each([
    ["none", "found"],
    ["freeze", "frozen"],
    ["boom", "boom"],
    ["choose", "choose"],
  ])("أول شاشة لقطعة %s: %s", (trap, screenId) => {
    expect(defaultScreenFor(trap)).toBe(screenId);
  });
});

describe("الشاشة اللي داخل الجوال", () => {
  test("القطعة المختارة: رقمها وتلميحها واسم الجولة", async () => {
    mockEvent();
    render("/customization/e1/preview/frame?mode=open&s=found&tag=t1");

    expect(await title("حصلتها!")).toBeInTheDocument();
    expect(screen.getByText("01")).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "تلميح القطعة" }),
    ).toHaveTextContent("تحت الكرسي");
    expect(screen.getByText("جولة يوم التأسيس")).toBeInTheDocument();
  });

  test("قطعة بدون تلميح: بطاقة «ما لها تلميح» مثل ما يشوفها اللاعب", async () => {
    mockEvent();
    render("/customization/e1/preview/frame?mode=open&s=found&tag=t2");

    await title("حصلتها!");
    expect(screen.getByText("02")).toBeInTheDocument();
    expect(
      screen.getByText("هالقطعة ما لها تلميح، كمّل البحث!"),
    ).toBeInTheDocument();
  });

  test("فخ التجميد بمدته (90 ث)", async () => {
    mockEvent();
    render("/customization/e1/preview/frame?mode=open&s=frozen&tag=t3");

    expect(await title("تجمّدت!")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "العدّاد" })).toBeInTheDocument();
    // الثواني في الدائرة فوق (89 أو 90 حسب سرعة الاختبار)
    expect(screen.getByText(/^(89|90)$/)).toBeInTheDocument();
  });

  test("«مو بالترتيب»: القطعة اللي قبلها", async () => {
    mockEvent({ ...event, mode: "seq" });
    render("/customization/e1/preview/frame?mode=seq&s=skipped&tag=t3");

    expect(await title("مو بالترتيب!")).toBeInTheDocument();
    expect(screen.getAllByText(/02/).length).toBeGreaterThan(0);
  });

  test("بدون قطعة: أول تلميح في الجولة", async () => {
    mockEvent();
    render("/customization/e1/preview/frame?mode=open&s=found");

    await title("حصلتها!");
    expect(
      screen.getByRole("region", { name: "تلميح القطعة" }),
    ).toHaveTextContent("تحت الكرسي");
  });

  test.each([
    ["already", "حقتك من قبل"],
    ["claimed", "سبقك غيرك!"],
    ["notlive", "استعد!"],
    ["completed", "خلصت!"],
    ["notyours", "مو رابطك!"],
    ["choose", "اختر الفخ!"],
    ["planted", "زرعته!"],
    ["boom", "بووم!"],
    ["unfrozen", "انفكّ التجميد!"],
  ])("الشاشة %s: «%s»", async (screenId, heading) => {
    mockEvent();
    render(`/customization/e1/preview/frame?mode=open&s=${screenId}&tag=t1`);

    expect(await title(heading)).toBeInTheDocument();
  });

  test("ما يرسل أي طلب مسح", async () => {
    const scans = [];
    server.use(
      http.post(`${API}/journey/scan`, () => {
        scans.push(1);
        return HttpResponse.json({});
      }),
    );
    mockEvent();
    render("/customization/e1/preview/frame?mode=open&s=choose&tag=t1");

    await title("اختر الفخ!");
    expect(scans).toEqual([]);
  });
});

describe("صفحة المعاينة", () => {
  const frameSrc = () =>
    screen.getByTitle("شاشة المسح كما يشوفها اللاعب").getAttribute("src");

  test("العنوان، والنمط الافتراضي من الجولة، والجوال على القطعة", async () => {
    mockEvent();
    render("/customization/e1/preview?tag=t1");

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "معاينة صفحات السكان",
      }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole("radio", { name: "صيد مفتوح" })).toHaveAttribute(
        "aria-checked",
        "true",
      ),
    );
    expect(frameSrc()).toContain("/customization/e1/preview/frame?");
    expect(frameSrc()).toContain("tag=t1");
  });

  test("قطعة فخ تفتح على شاشة فخّها", async () => {
    mockEvent();
    render("/customization/e1/preview?tag=t3");

    await waitFor(() =>
      expect(
        screen.getByRole("combobox", { name: "الشاشة: تجمّدت" }),
      ).toBeInTheDocument(),
    );
  });

  test("تغيير النمط يحدّث الرابط ويبقى على نفس القطعة", async () => {
    mockEvent();
    const { location } = render("/customization/e1/preview?tag=t1");

    await userEvent.click(await screen.findByRole("radio", { name: "تسلسلي" }));

    expect(screen.getByRole("radio", { name: "تسلسلي" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    const params = new URLSearchParams(location.current.search);
    expect(params.get("mode")).toBe("seq");
    expect(params.get("tag")).toBe("t1");
  });

  test("شاشة مو موجودة في النمط: ترجع «حصّلتها»", async () => {
    mockEvent();
    render("/customization/e1/preview?mode=seq&s=boom&tag=t1");

    expect(
      await screen.findByRole("combobox", { name: "الشاشة: حصّلتها" }),
    ).toBeInTheDocument();
  });

  test("«رجوع» لصفحة التجهيز", async () => {
    mockEvent();
    const { location } = render("/customization/e1/preview?tag=t1");

    await userEvent.click(await screen.findByRole("link", { name: "رجوع" }));
    expect(location.current.pathname).toBe("/customization/e1");
  });
});
