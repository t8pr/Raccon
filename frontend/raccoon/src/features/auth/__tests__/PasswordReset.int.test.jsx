// auth-v5 · E: forgot password (E1 → E2) and reset password (E3 → E4 / E5).
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { Route, Routes } from "react-router-dom";
import { describe, expect, test } from "vitest";

import { server } from "../../../test/server";
import { API } from "../../../test/handlers";
import { renderWithProviders } from "../../../test/renderWithProviders";
import ForgotPasswordPage from "../ForgotPasswordPage";
import ResetPasswordPage from "../ResetPasswordPage";

function renderPages(route) {
  return renderWithProviders(
    <Routes>
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/login" element={<p>صفحة الدخول</p>} />
    </Routes>,
    { token: null, route },
  );
}

describe("نسيت كلمة المرور", () => {
  test("يرسل الإيميل ويعرض «شيّك إيميلك» بإيميل مخفي وعدّاد", async () => {
    let body = null;
    server.use(
      http.post(`${API}/auth/forgot-password`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ message: "If an account with this email exists, the reset link is sent." });
      }),
    );
    renderPages("/forgot-password");

    await userEvent.type(screen.getByLabelText("الإيميل"), "abdu@example.com");
    await userEvent.click(screen.getByRole("button", { name: "أرسل الرابط" }));

    expect(await screen.findByText("شيّك إيميلك")).toBeInTheDocument();
    expect(body).toEqual({ email: "abdu@example.com" });
    expect(screen.getByText("a•••••@example.com")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /أعد الإرسال بعد (2:00|1:5\d)/ })).toBeDisabled();
  });

  test("الإيميل جاي من خطوة كلمة المرور", () => {
    renderPages({ pathname: "/forgot-password", state: { email: "abdu@example.com" } });
    expect(screen.getByLabelText("الإيميل")).toHaveValue("abdu@example.com");
  });

  test("إيميل غلط ما ينرسل", async () => {
    renderPages("/forgot-password");
    await userEvent.type(screen.getByLabelText("الإيميل"), "abdu");
    await userEvent.click(screen.getByRole("button", { name: "أرسل الرابط" }));
    expect(screen.getByText("تأكد من الإيميل، لازم يكون مثل name@mail.com")).toBeInTheDocument();
  });
});

describe("كلمة مرور جديدة", () => {
  async function fill(password = "newpass123", confirm = password) {
    await userEvent.type(screen.getByLabelText("كلمة المرور الجديدة"), password);
    await userEvent.type(screen.getByLabelText("أكّد كلمة المرور"), confirm);
    await userEvent.click(screen.getByRole("button", { name: "احفظ" }));
  }

  test("نجاح: يرسل التوكن وكلمة المرور ← «تم تغيير كلمة المرور» ← الدخول", async () => {
    let body = null;
    server.use(
      http.post(`${API}/auth/reset-password`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ message: "ok" });
      }),
    );
    const { location } = renderPages("/reset-password?token=abc");
    await fill();

    expect(await screen.findByText("تم تغيير كلمة المرور")).toBeInTheDocument();
    expect(body).toEqual({ token: "abc", new_password: "newpass123" });
    await userEvent.click(screen.getByRole("button", { name: "سجّل دخول" }));
    expect(location.current.pathname).toBe("/login");
    expect(location.current.state).toEqual({ passwordReset: true });
  });

  test("التأكيد مو مطابق", async () => {
    renderPages("/reset-password?token=abc");
    await fill("newpass123", "newpass124");
    expect(screen.getByText("كلمتين المرور مو متطابقة.")).toBeInTheDocument();
  });

  test("E5: «Invalid reset token» يعرض «الرابط انتهى»", async () => {
    server.use(
      http.post(`${API}/auth/reset-password`, () =>
        HttpResponse.json({ detail: "Invalid reset token" }, { status: 400 }),
      ),
    );
    renderPages("/reset-password?token=old");
    await fill();
    expect(await screen.findByText("الرابط انتهى")).toBeInTheDocument();
  });

  test("بدون توكن: «الرابط انتهى» وزر رابط جديد", async () => {
    const { location } = renderPages("/reset-password");
    expect(screen.getByText("الرابط انتهى")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "أرسل رابط جديد" }));
    expect(location.current.pathname).toBe("/forgot-password");
  });
});
