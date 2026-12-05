import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";

import { renderWithProviders } from "../../../test/renderWithProviders";
import LandingPage from "../LandingPage";

// حركة غيداء تحمّل ملف من public؛ ما لها دخل في الاختبار
vi.mock("../../auth/components/HeroScanAnimation", () => ({ default: () => null }));

function renderLanding() {
  return renderWithProviders(<LandingPage />, { token: null, route: "/" });
}

describe("LandingPage", () => {
  test("يعرض العنوان الرئيسي وزر الطلب", () => {
    renderLanding();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("حوّل أي مكان");
    expect(screen.getAllByRole("link", { name: "اطلب حزمتك الآن" })[0]).toHaveAttribute("href", "#packs");
  });

  test("كل رابط في الناف بار له قسم في الصفحة", () => {
    const { container } = renderLanding();
    const nav = screen.getByRole("navigation", { name: "التنقل في الصفحة" });
    within(nav)
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"))
      .filter((href) => href?.startsWith("#"))
      .forEach((href) => {
        expect(container.querySelector(href)).not.toBeNull();
      });
  });

  test("المتجر: نفس بطاقة صفحة المتجر بزر شراء لكل حجم", () => {
    const { container } = renderLanding();
    const packs = container.querySelector("#packs");
    expect(within(packs).getAllByRole("button", { name: /شراء ·/ })).toHaveLength(4);
  });

  test("المتجر: فلتر تسلسلي / صيد مفتوح فقط، وكل طريقة بلونها", async () => {
    const user = userEvent.setup();
    const { container } = renderLanding();
    const packs = container.querySelector("#packs");
    expect(within(packs).queryByRole("button", { name: "الكل" })).not.toBeInTheDocument();
    expect(packs.querySelectorAll(".pack-card--seq")).toHaveLength(4);
    expect(packs.querySelectorAll(".pack-card--open")).toHaveLength(0);

    await user.click(within(packs).getByRole("button", { name: "صيد مفتوح" }));
    expect(packs.querySelectorAll(".pack-card--open")).toHaveLength(4);
    expect(packs.querySelectorAll(".pack-card--seq")).toHaveLength(0);
  });

  test("المتجر: «شراء» يحوّل مباشرة لصفحة البكج المختار في رمز (مثل المتجر)", async () => {
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign });
    const user = userEvent.setup();
    const { container } = renderLanding();
    const packs = container.querySelector("#packs");

    await user.click(within(packs).getByRole("button", { name: "صيد مفتوح" }));
    await user.click(within(packs).getByRole("button", { name: /شراء · 195/ }));

    expect(screen.queryByRole("dialog", { hidden: true })).not.toBeInTheDocument();
    expect(assign).toHaveBeenCalledWith("https://raccon.rmz.gg/product/15open");
    vi.unstubAllGlobals();
  });

  test("المزايا: الشخصية المختارة تصير أنت، و+1 يزيد نقاطها", async () => {
    const user = userEvent.setup();
    const { container } = renderLanding();
    await user.click(screen.getByRole("radio", { name: /منتو/ }));
    const you = () => container.querySelector(".board__rows li.is-you");
    expect(you()).toHaveTextContent("منتو");
    const before = Number(you().querySelector(".board__points").textContent);
    await user.click(screen.getByRole("button", { name: /جرّب مسحة/ }));
    expect(Number(you().querySelector(".board__points").textContent)).toBe(before + 1);
  });

  test("الأسئلة: فتح سؤال يسكّر اللي قبله", async () => {
    const user = userEvent.setup();
    renderLanding();
    const second = screen.getByRole("button", { name: /وش الجوالات/ });
    await user.click(second);
    expect(second).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: /تحميل تطبيق/ })).toHaveAttribute("aria-expanded", "false");
  });
});
