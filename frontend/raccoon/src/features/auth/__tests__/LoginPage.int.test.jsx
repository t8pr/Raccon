// auth-v5 · /login: email first (A) → password (B) → signed in (B4), plus Google (D).
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { Route, Routes } from "react-router-dom";
import { describe, expect, test } from "vitest";

import { server } from "../../../test/server";
import { API } from "../../../test/handlers";
import { testUser } from "../../../test/fixtures";
import { renderWithProviders } from "../../../test/renderWithProviders";
import { getToken } from "../../../shared/auth/tokenStore";
import { rememberClaimReturn } from "../../../shared/utils/claimReturn";
import LoginPage from "../LoginPage";

const LEAVE = { timeout: 2500 }; // B4 shows for a moment before leaving

function renderLogin(route = "/login", options = {}) {
  return renderWithProviders(
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/home" element={<p>الرئيسية</p>} />
      <Route path="/scan" element={<p>المسح</p>} />
      <Route path="/forgot-password" element={<p>نسيت</p>} />
      <Route path="/claim/:hash" element={<p>صفحة الربط</p>} />
    </Routes>,
    { token: null, route, ...options },
  );
}

function mockLogin(response = () => HttpResponse.json({ access_token: "new-token" }), me = testUser) {
  const seen = {};
  server.use(
    http.post(`${API}/auth/login`, async ({ request }) => {
      seen.type = request.headers.get("content-type");
      seen.body = Object.fromEntries(new URLSearchParams(await request.text()));
      return response();
    }),
    http.get(`${API}/users/me`, ({ request }) => {
      seen.meAuth = request.headers.get("authorization");
      return HttpResponse.json(me);
    }),
  );
  return seen;
}

async function enterIdentifier(value = "abdu@example.com") {
  await userEvent.type(screen.getByLabelText("الإيميل أو اسم المستخدم"), value);
  await userEvent.click(screen.getByRole("button", { name: "متابعة" }));
}

async function enterPassword(value = "secret123") {
  await userEvent.type(await screen.findByLabelText("كلمة المرور"), value);
  await userEvent.click(screen.getByRole("button", { name: "دخول" }));
}

test("إيميل ← كلمة المرور ← دخول: form-encoded، يحفظ التوكن، ويروح للرئيسية", async () => {
  const seen = mockLogin();
  const { location } = renderLogin();

  await enterIdentifier();
  // B1: the email shows as a chip with «تغيير»
  expect(screen.getByText("abdu@example.com")).toBeInTheDocument();
  await enterPassword();

  expect(await screen.findByText(`حيّاك يا ${testUser.name}!`)).toBeInTheDocument();
  expect(await screen.findByText("الرئيسية", {}, LEAVE)).toBeInTheDocument();
  expect(seen.type).toBe("application/x-www-form-urlencoded");
  expect(seen.body).toEqual({ username: "abdu@example.com", password: "secret123", grant_type: "password" });
  expect(seen.meAuth).toBe("Bearer new-token");
  expect(getToken()).toBe("new-token");
  expect(location.current.pathname).toBe("/home");
});

test("اسم المستخدم يتحول لحروف صغيرة قبل الدخول", async () => {
  const seen = mockLogin();
  renderLogin();

  await enterIdentifier("Abdu");
  await enterPassword();

  await screen.findByText("الرئيسية", {}, LEAVE);
  expect(seen.body.username).toBe("abdu");
});

test("A3: إيميل ناقص يطلع خطأه وما يتقدم", async () => {
  renderLogin();
  await enterIdentifier("abdu@example");
  expect(screen.getByText("تأكد من الإيميل، لازم يكون مثل name@mail.com")).toBeInTheDocument();
  expect(screen.queryByLabelText("كلمة المرور")).not.toBeInTheDocument();
});

describe("أخطاء الدخول", () => {
  test.each([400, 401, 422])("%i: كلمة المرور غلط", async (status) => {
    mockLogin(() => HttpResponse.json({ detail: "Invalid credentials" }, { status }));
    renderLogin();
    await enterIdentifier();
    await enterPassword();

    expect(await screen.findByText(/كلمة المرور غلط/)).toBeInTheDocument();
    expect(getToken()).toBeNull();
  });

  test("500: رسالة خطأ من عندنا", async () => {
    mockLogin(() => HttpResponse.json({}, { status: 500 }));
    renderLogin();
    await enterIdentifier();
    await enterPassword();
    expect(await screen.findByText("صار خطأ من عندنا")).toBeInTheDocument();
  });

  test("رد بدون توكن يعتبر فشل", async () => {
    mockLogin(() => HttpResponse.json({}));
    renderLogin();
    await enterIdentifier();
    await enterPassword();
    expect(await screen.findByText("صار خطأ من عندنا")).toBeInTheDocument();
    expect(getToken()).toBeNull();
  });
});

describe("A · نتحقق من الحساب أول", () => {
  function mockCheck(response) {
    const seen = {};
    server.use(
      http.post(`${API}/auth/check-account`, async ({ request }) => {
        seen.body = await request.json();
        return response();
      }),
    );
    return seen;
  }

  test("إيميل جديد: يروح للتسجيل (الخطوة 1) بالإيميل، بدون كلمة مرور", async () => {
    const seen = mockCheck(() => HttpResponse.json({ exists: false }));
    renderLogin();
    await enterIdentifier("new.user@example.com");

    expect(await screen.findByText("شكلك جديد هنا!")).toBeInTheDocument();
    expect(seen.body).toEqual({ identifier: "new.user@example.com" });
    expect(screen.getByText("new.user@example.com")).toBeInTheDocument();
    expect(screen.getByLabelText("اسم المستخدم")).toHaveValue("newuser");
    expect(screen.queryByLabelText("كلمة المرور")).not.toBeInTheDocument();
  });

  test("A4: اسم مستخدم مو موجود يطلع خطأه", async () => {
    mockCheck(() => HttpResponse.json({ exists: false }));
    renderLogin();
    await enterIdentifier("eman_hh");
    expect(await screen.findByText(/ما لقينا حساب بهذا الاسم/)).toBeInTheDocument();
  });

  test("422: دومين الإيميل مو حقيقي (تحقق الباك إند)", async () => {
    mockCheck(() => HttpResponse.json({ detail: "Email validation failed." }, { status: 422 }));
    renderLogin();
    await enterIdentifier("emah@gfjd.dhh");
    expect(await screen.findByText(/ما قدرنا نتحقق من هذا الإيميل/)).toBeInTheDocument();
    expect(screen.queryByText("شكلك جديد هنا!")).not.toBeInTheDocument();
  });

  test("رجوع من التسجيل يرجع للإيميل", async () => {
    mockCheck(() => HttpResponse.json({ exists: false }));
    renderLogin();
    await enterIdentifier("new.user@example.com");
    await userEvent.click(await screen.findByRole("button", { name: /رجوع/ }));
    expect(screen.getByLabelText("الإيميل أو اسم المستخدم")).toHaveValue("new.user@example.com");
  });
});

test("رجوع من كلمة المرور يرجّع للإيميل بنفس القيمة", async () => {
  renderLogin();
  await enterIdentifier();
  await userEvent.click(screen.getByRole("button", { name: /رجوع/ }));
  expect(screen.getByLabelText("الإيميل أو اسم المستخدم")).toHaveValue("abdu@example.com");
});

test("زائر جاي من رابط ربط يرجع لصفحة الربط بعد الدخول", async () => {
  mockLogin();
  rememberClaimReturn("/claim/master-hash");
  const { location } = renderLogin();
  await enterIdentifier();
  await enterPassword();
  expect(await screen.findByText("صفحة الربط", {}, LEAVE)).toBeInTheDocument();
  expect(location.current.pathname).toBe("/claim/master-hash");
});

describe("جاي من مسح قطعة", () => {
  test("بعد الدخول يرجع للمسح بالتوقيع اللي في الرابط", async () => {
    mockLogin();
    const { location } = renderLogin("/login?redirect_tag=t1&redirect_sig=sig9");
    expect(screen.getByText("خطوة وحدة وتنحفظ")).toBeInTheDocument();
    await enterIdentifier();
    await userEvent.type(await screen.findByLabelText("كلمة المرور"), "secret123");
    await userEvent.click(screen.getByRole("button", { name: "ادخل واحفظ القطعة" }));

    await screen.findByText("المسح", {}, LEAVE);
    expect(location.current.search).toBe("?tag=t1&sig=sig9");
  });

  test("بدون sig: ياخذ user_hash حق الحساب", async () => {
    mockLogin();
    const { location } = renderLogin("/login?redirect_tag=t1");
    await enterIdentifier();
    await userEvent.type(await screen.findByLabelText("كلمة المرور"), "secret123");
    await userEvent.click(screen.getByRole("button", { name: "ادخل واحفظ القطعة" }));
    await screen.findByText("المسح", {}, LEAVE);
    expect(location.current.search).toBe(`?tag=t1&sig=${testUser.user_hash}`);
  });
});

test("رابط «نسيت كلمة المرور؟» يفتح صفحة النسيان", async () => {
  renderLogin();
  await enterIdentifier();
  await userEvent.click(screen.getByRole("link", { name: "نسيت كلمة المرور؟" }));
  expect(screen.getByText("نسيت")).toBeInTheDocument();
});

test("بعد تغيير كلمة المرور تطلع رسالة النجاح", () => {
  renderLogin({ pathname: "/login", state: { passwordReset: true } });
  expect(screen.getByText("تم تغيير كلمة المرور. ادخل بكلمة المرور الجديدة.")).toBeInTheDocument();
});

test("مستخدم داخل يفتح الدخول: يروح للرئيسية", async () => {
  const { location } = renderLogin("/login", { token: "test-token" });
  expect(await screen.findByText("الرئيسية")).toBeInTheDocument();
  expect(location.current.pathname).toBe("/home");
});

describe("D2 · حساب Google جديد", () => {
  test("رقم الجوال 000000000: يطلب الجوال والاسم والشخصية ثم يحفظ", async () => {
    const googleUser = { ...testUser, username: "abdu_3f9a1c", phone_number: "000000000", avatar_id: 1 };
    let patched = null;
    server.use(
      http.get(`${API}/users/me`, () => HttpResponse.json(patched ? { ...googleUser, ...patched } : googleUser)),
      http.patch(`${API}/users/me`, async ({ request }) => {
        patched = await request.json();
        return HttpResponse.json({ ...googleUser, ...patched });
      }),
    );
    const { location } = renderLogin("/login", { token: "test-token" });

    expect(await screen.findByText("باقي خطوة وحدة")).toBeInTheDocument();
    expect(screen.getByLabelText("اسم المستخدم")).toHaveValue("abdu_3f9a1c");

    await userEvent.click(screen.getByRole("button", { name: "كمّل" }));
    expect(screen.getAllByRole("alert").length).toBeGreaterThan(0);
    expect(patched).toBeNull();

    await userEvent.type(screen.getByLabelText("رقم الجوال"), "0551234567");
    await userEvent.click(screen.getByRole("radio", { name: "منتو" }));
    await userEvent.click(screen.getByRole("button", { name: "كمّل" }));

    await waitFor(() => expect(location.current.pathname).toBe("/home"));
    expect(patched).toEqual({ username: "abdu_3f9a1c", phone_number: "551234567", avatar_id: 3 });
  });

  test("اسم مستخدم مأخوذ (400): الخطأ تحت الحقل", async () => {
    const googleUser = { ...testUser, phone_number: "000000000" };
    server.use(
      http.get(`${API}/users/me`, () => HttpResponse.json(googleUser)),
      http.patch(`${API}/users/me`, () =>
        HttpResponse.json({ detail: "Username is already taken" }, { status: 400 }),
      ),
    );
    renderLogin("/login", { token: "test-token" });
    await screen.findByText("باقي خطوة وحدة");
    await userEvent.type(screen.getByLabelText("رقم الجوال"), "551234567");
    await userEvent.click(screen.getByRole("button", { name: "كمّل" }));
    expect(await screen.findByText("هذا الاسم مأخوذ، جرّب اسم ثاني.")).toBeInTheDocument();
  });
});
