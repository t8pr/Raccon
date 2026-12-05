import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse, delay } from "msw";
import { Route, Routes } from "react-router-dom";
import { describe, expect, test } from "vitest";

import { server } from "../../../test/server";
import { API } from "../../../test/handlers";
import { makeEvent, makePack, testUser } from "../../../test/fixtures";
import { renderWithProviders } from "../../../test/renderWithProviders";
import ClaimPage from "../ClaimPage";

const HASH = "q8Zr_abc-1";

function renderClaim({ hash = HASH, ...options } = {}) {
  return renderWithProviders(
    <Routes>
      <Route path="/claim/:masterAuthHash" element={<ClaimPage />} />
      <Route path="/login" element={<p>صفحة الدخول</p>} />
      <Route path="/register" element={<p>صفحة التسجيل</p>} />
      <Route path="/packages" element={<p>صفحة باقاتي</p>} />
      <Route path="/customization/:id" element={<p>صفحة التخصيص</p>} />
    </Routes>,
    { route: `/claim/${hash}`, ...options },
  );
}

function mockServer({
  preview = () => HttpResponse.json(makePack()),
  claim,
  events = [],
} = {}) {
  server.use(
    http.get(`${API}/packs/preview/:hash`, () => preview()),
    http.post(`${API}/packs/claim`, () => claim()),
    http.get(`${API}/events`, () => HttpResponse.json(events)),
  );
}

const heading = () => screen.findByRole("heading", { level: 1 });

test("رابط بصيغة غلط", async () => {
  renderClaim({ hash: "bad.hash" });

  expect(await heading()).toHaveTextContent("رابط الاستلام غير صالح");
  expect(screen.getByRole("alert")).toHaveTextContent(
    "تأكد من فتح الرابط الكامل الذي وصلك في الإيميل",
  );
});

test("أثناء التحقق", async () => {
  mockServer({ preview: async () => delay("infinite") });
  renderClaim();

  expect(
    await screen.findByText("جارٍ التحقق من الحزمة والحساب..."),
  ).toBeInTheDocument();
});

describe("زائر", () => {
  test("يشوف تفاصيل الباكج، و«إنشاء حساب» يحفظ رابط الرجوع", async () => {
    mockServer();
    const { location } = renderClaim({ token: null });

    // «استلم باكجك» نفس عنوان حالة التحقق، فننتظر تفاصيل الباكج نفسها
    expect(await screen.findByText("صيد مفتوح")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "استلم حزمتك" }),
    ).toBeInTheDocument();
    expect(screen.getByText("6")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "إنشاء حساب" }));

    expect(location.current.pathname).toBe("/register");
    expect(
      JSON.parse(sessionStorage.getItem("raccoon_claim_return")).path,
    ).toBe(`/claim/${HASH}`);
  });

  test("«تسجيل الدخول»", async () => {
    mockServer();
    const { location } = renderClaim({ token: null });

    await userEvent.click(
      await screen.findByRole("button", { name: "تسجيل الدخول" }),
    );

    expect(location.current.pathname).toBe("/login");
  });
});

describe("مستخدم داخل", () => {
  test("يربط الباكج، تظهر التهنئة، و«جهّزها الحين» يفتح التخصيص", async () => {
    mockServer({
      claim: () => HttpResponse.json(makePack({ owner_id: testUser.id })),
      events: [makeEvent({ id: "e1", pack_id: 11 })],
    });
    const { location } = renderClaim();

    expect(
      await screen.findByRole("heading", {
        name: "حزمتك جاهزة، باقي نربطها باسمك",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/أنت داخل باسم عبدالرحمن/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "اربطها بحسابي" }));

    expect(
      await screen.findByRole("heading", {
        name: "ألف مبروك، رُبطت الحزمة بك!",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("ربطت الحزمة بحسابك")).toBeInTheDocument();

    const customize = screen.getByRole("button", { name: "جهّزها الحين" });
    await screen.findByRole("button", { name: "جهّزها الحين" });
    await userEvent.click(customize);
    expect(location.current.pathname).toBe("/customization/e1");
  });

  test("فشل الربط: رسالة", async () => {
    mockServer({ claim: () => HttpResponse.json({}, { status: 500 }) });
    renderClaim();

    await userEvent.click(
      await screen.findByRole("button", { name: "اربطها بحسابي" }),
    );

    expect(
      await screen.findByText("تعذر ربط الحزمة، حاول مرة أخرى"),
    ).toBeInTheDocument();
  });

  test("انتهت الجلسة وتعذر تجديدها أثناء الربط: يرجع إلى خيارات الزائر", async () => {
    mockServer({ claim: () => HttpResponse.json({}, { status: 401 }) });
    server.use(http.post(`${API}/auth/refresh`, () => new HttpResponse(null, { status: 401 })));
    const { location } = renderClaim();

    await userEvent.click(
      await screen.findByRole("button", { name: "اربطها بحسابي" }),
    );

    expect(await screen.findByRole("button", { name: "إنشاء حساب" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "اربطها بحسابي" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "تسجيل الدخول" }));
    expect(location.current.pathname).toBe("/login");
  });
});

describe("باكج مربوط من قبل", () => {
  test("لحساب ثاني: شارة حمراء وزر باقاتي فقط", async () => {
    mockServer({
      preview: () => HttpResponse.json(makePack({ owner_id: 999 })),
    });
    renderClaim();

    expect(
      await screen.findByRole("heading", { name: "رُبطت الحزمة بمستخدم آخر" }),
    ).toBeInTheDocument();
    expect(screen.getByText("مربوط بحساب آخر")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "اربطها بحسابي" }),
    ).not.toBeInTheDocument();
  });

  test("لي، والجولة ما ظهرت بعد: تحذير وزر تحديث", async () => {
    mockServer({
      preview: () => HttpResponse.json(makePack({ owner_id: testUser.id })),
    });
    renderClaim();

    expect(
      await screen.findByText("تجربة التخصيص ما ظهرت للحين، حدّث البيانات"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "جهّزها الحين" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "تحديث" })).toBeInTheDocument();
  });

  test("لي، وفيه جولتين: يوجّه لباقاتي", async () => {
    mockServer({
      preview: () => HttpResponse.json(makePack({ owner_id: testUser.id })),
      events: [
        makeEvent({ id: "e1", pack_id: 11 }),
        makeEvent({ id: "e2", pack_id: 11 }),
      ],
    });
    const { location } = renderClaim();

    expect(
      await screen.findByText(
        "يوجد أكثر من تجربة للحزمة، اخترها من صفحة تجاربي",
      ),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "حزماتي" }));
    expect(location.current.pathname).toBe("/packages");
  });

  test("لي، وفشل جلب الجولات: رسالة وإعادة المحاولة", async () => {
    server.use(
      http.get(`${API}/packs/preview/:hash`, () =>
        HttpResponse.json(makePack({ owner_id: testUser.id })),
      ),
      http.get(`${API}/events`, () => HttpResponse.json({}, { status: 500 })),
    );
    renderClaim();

    expect(
      await screen.findByText(
        "الحزمة مرتبطة بحسابك، لكن تعذر تحميل رابط التخصيص",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "إعادة المحاولة" }),
    ).toBeInTheDocument();
  });
});

describe("أخطاء المعاينة", () => {
  test("404: الباكج غير موجود", async () => {
    mockServer({ preview: () => HttpResponse.json({}, { status: 404 }) });
    renderClaim();

    expect(
      await screen.findByText("الحزمة غير موجودة، تأكد من رابط الاستلام"),
    ).toBeInTheDocument();
  });

  test("500 ثم إعادة المحاولة تنجح", async () => {
    let attempts = 0;
    mockServer({
      preview: () => {
        attempts += 1;
        return attempts === 1
          ? HttpResponse.json({}, { status: 500 })
          : HttpResponse.json(makePack());
      },
    });
    renderClaim({ token: null });

    expect(
      await screen.findByText("تعذر الاتصال بالخادم، حاول مرة أخرى"),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "إعادة المحاولة" }),
    );

    expect(
      await screen.findByRole("button", { name: "إنشاء حساب" }),
    ).toBeInTheDocument();
  });
});

test("الخادم ما يتحقق من الحساب: رسالة وإعادة المحاولة", async () => {
  mockServer();
  server.use(
    http.get(`${API}/users/me`, () => HttpResponse.json({}, { status: 500 })),
  );
  renderClaim();

  expect(
    await screen.findByRole("heading", { name: "تعذر التحقق من الحساب" }),
  ).toBeInTheDocument();
});
