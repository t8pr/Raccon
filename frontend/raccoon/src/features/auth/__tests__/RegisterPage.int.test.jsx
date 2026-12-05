// auth-v5 · /register: C1 about you → C2 phone → C3 password → C4 character → C6 done.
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
import RegisterPage from "../RegisterPage";

function renderRegister(route = "/register", options = {}) {
  return renderWithProviders(
    <Routes>
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/login" element={<p>صفحة الدخول</p>} />
      <Route path="/home" element={<p>الرئيسية</p>} />
      <Route path="/store" element={<p>المتجر</p>} />
      <Route path="/scan" element={<p>صفحة المسح</p>} />
      <Route path="/claim/:hash" element={<p>صفحة الربط</p>} />
    </Routes>,
    { token: null, route, ...options },
  );
}

function mockRegister(register = () => HttpResponse.json({ id: 7 }), login = () => HttpResponse.json({ access_token: "new-token" })) {
  const seen = {};
  server.use(
    http.post(`${API}/auth/register`, async ({ request }) => {
      seen.register = await request.json();
      return register();
    }),
    http.post(`${API}/auth/login`, async ({ request }) => {
      seen.login = Object.fromEntries(new URLSearchParams(await request.text()));
      return login();
    }),
    http.get(`${API}/users/me`, () => HttpResponse.json(testUser)),
  );
  return seen;
}

const next = () => userEvent.click(screen.getByRole("button", { name: "متابعة" }));

async function fillAbout({ email = "abdu@example.com", name = "عبدالرحمن", username = "abdu" } = {}) {
  await userEvent.type(screen.getByLabelText("الإيميل"), email);
  await userEvent.type(screen.getByLabelText("اسمك"), name);
  await userEvent.type(screen.getByLabelText("اسم المستخدم"), username);
  await next();
}

async function fillAll() {
  await fillAbout();
  await userEvent.type(await screen.findByLabelText("رقم الجوال"), "0512345678");
  await next();
  await userEvent.type(await screen.findByLabelText("كلمة المرور"), "secret123");
  await next();
  await screen.findByText("اختر شخصيتك");
  await userEvent.click(screen.getByRole("radio", { name: "صخر" }));
  await userEvent.click(screen.getByRole("checkbox"));
  await userEvent.click(screen.getByRole("button", { name: "أنشئ حسابي" }));
}

test("تسجيل كامل: يرسل حقول الباك إند، يدخل تلقائيًا، ويعرض «حسابك جاهز»", async () => {
  const seen = mockRegister();
  const { location } = renderRegister();

  await fillAll();

  expect(await screen.findByText("حسابك جاهز يا عبدالرحمن!")).toBeInTheDocument();
  expect(seen.register).toEqual({
    name: "عبدالرحمن",
    username: "abdu",
    email: "abdu@example.com",
    phone_number: "512345678",
    password: "secret123",
    avatar_id: 4,
  });
  expect(seen.login).toMatchObject({ username: "abdu", password: "secret123" });
  expect(getToken()).toBe("new-token");

  await userEvent.click(screen.getByRole("button", { name: "روح للوحة التحكم" }));
  expect(location.current.pathname).toBe("/home");
});

test("الشريط يتقدم مع الخطوات", async () => {
  renderRegister();
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "1");
  await fillAbout();
  expect(await screen.findByRole("progressbar")).toHaveAttribute("aria-valuenow", "2");
});

describe("التحقق قبل الانتقال", () => {
  test("الخطوة 1: الحقول الفاضية تطلع أخطاءها", async () => {
    renderRegister();
    await next();
    expect(screen.getAllByRole("alert").length).toBe(3);
    expect(screen.queryByLabelText("رقم الجوال")).not.toBeInTheDocument();
  });

  test("اسم المستخدم يتحول لحروف صغيرة", async () => {
    renderRegister();
    await userEvent.type(screen.getByLabelText("اسم المستخدم"), "AbDu");
    expect(screen.getByLabelText("اسم المستخدم")).toHaveValue("abdu");
  });

  test("C2e: الجوال لازم 9 أرقام يبدأ بـ 5", async () => {
    renderRegister();
    await fillAbout();
    await userEvent.type(await screen.findByLabelText("رقم الجوال"), "05506");
    await next();
    expect(screen.getByText("الرقم لازم يكون 9 أرقام ويبدأ بـ 5 (مثل 5XXXXXXXX).")).toBeInTheDocument();
  });

  test("C3: كلمة المرور بدون رقم ترفض", async () => {
    renderRegister();
    await fillAbout();
    await userEvent.type(await screen.findByLabelText("رقم الجوال"), "512345678");
    await next();
    await userEvent.type(await screen.findByLabelText("كلمة المرور"), "onlyletters");
    await next();
    expect(screen.getByText("كلمة المرور لازم يكون فيها حرف ورقم على الأقل.")).toBeInTheDocument();
  });

  test("C4: زر الإنشاء معطّل لين يوافق على الشروط", async () => {
    renderRegister();
    await fillAbout();
    await userEvent.type(await screen.findByLabelText("رقم الجوال"), "512345678");
    await next();
    await userEvent.type(await screen.findByLabelText("كلمة المرور"), "secret123");
    await next();
    expect(await screen.findByRole("button", { name: "أنشئ حسابي" })).toBeDisabled();
  });
});

describe("أخطاء الخادم", () => {
  test("400: يرجع للخطوة 1 بخطأ الاسم واقتراحات", async () => {
    mockRegister(() => HttpResponse.json({ detail: "Username or Email already exists" }, { status: 400 }));
    renderRegister();
    await fillAll();

    expect(await screen.findByText("هذا الاسم مأخوذ، أو الإيميل مسجّل من قبل.")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "1");
    const [suggestion] = screen.getAllByRole("button", { name: /^abdu/ });
    await userEvent.click(suggestion);
    expect(screen.getByLabelText("اسم المستخدم").value).toMatch(/^abdu.+/);
  });

  test("422 نصي: خطأ تحت الإيميل", async () => {
    mockRegister(() => HttpResponse.json({ detail: "Email validation failed." }, { status: 422 }));
    renderRegister();
    await fillAll();
    expect(await screen.findByText("تعذر التحقق من البريد الإلكتروني.")).toBeInTheDocument();
  });

  test("500: رسالة خطأ من عندنا ويبقى في نفس الخطوة", async () => {
    mockRegister(() => HttpResponse.json({}, { status: 500 }));
    renderRegister();
    await fillAll();
    expect(await screen.findByText("صار خطأ من عندنا")).toBeInTheDocument();
    expect(screen.getByText("اختر شخصيتك")).toBeInTheDocument();
  });
});

test("الحساب انشأ لكن الدخول التلقائي فشل: زر تسجيل الدخول", async () => {
  mockRegister(undefined, () => HttpResponse.json({}, { status: 500 }));
  renderRegister();
  await fillAll();
  expect(await screen.findByRole("link", { name: "سجّل دخول" })).toBeInTheDocument();
});

test("زائر جاي من رابط ربط: يرجع لصفحة الربط بعد التسجيل", async () => {
  mockRegister();
  rememberClaimReturn("/claim/master-hash");
  const { location } = renderRegister();
  await fillAll();
  await waitFor(() => expect(location.current.pathname).toBe("/claim/master-hash"));
});

test("جاي من مسح قطعة: بعد التسجيل يرجع للمسح", async () => {
  mockRegister();
  const { location } = renderRegister("/register?redirect_tag=t1&redirect_sig=sig9");
  await fillAll();
  await waitFor(() => expect(location.current.pathname).toBe("/scan"));
  expect(location.current.search).toBe("?tag=t1&sig=sig9");
});

test("مستخدم داخل (فيه توكن) يفتح التسجيل: يروح للرئيسية", async () => {
  const { location } = renderRegister("/register", { token: "test-token" });
  expect(await screen.findByText("الرئيسية")).toBeInTheDocument();
  expect(location.current.pathname).toBe("/home");
});
