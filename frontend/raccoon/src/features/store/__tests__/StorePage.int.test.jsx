import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { renderWithProviders } from "../../../test/renderWithProviders";
import StorePage from "../StorePage";

let assign;

beforeEach(() => {
  assign = vi.fn();
  vi.stubGlobal("location", { ...window.location, assign });
  return () => vi.unstubAllGlobals();
});

const renderStore = (options) =>
  renderWithProviders(<StorePage />, { route: "/store", ...options });
const cards = () =>
  screen.getAllByRole("article").map((card) => card.getAttribute("aria-label"));

test("8 بكجات للزائر والمستخدم بدون أي طلب للخادم", () => {
  renderStore({ token: null });

  expect(screen.getByRole("heading", { name: "المتجر" })).toBeInTheDocument();
  expect(cards()).toEqual([
    "تسلسلي · 6 قطعة",
    "تسلسلي · 10 قطعة",
    "تسلسلي · 15 قطعة",
    "تسلسلي · 21 قطعة",
    "صيد مفتوح · 6 قطعة",
    "صيد مفتوح · 10 قطعة",
    "صيد مفتوح · 15 قطعة",
    "صيد مفتوح · 21 قطعة",
  ]);
});

describe("الفلاتر والترتيب", () => {
  // Figma "User · Store": أزرار الطريقة + الترتيب «الحجم والسعر». ما فيه قائمة حجم ولا «امسح الفلاتر».
  test("فلتر الطريقة، والترتيب الافتراضي «الحجم والسعر»", async () => {
    renderStore();

    expect(screen.queryByRole("combobox", { name: "الحجم والسعر" })).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "ترتيب الباكجات" })).toHaveTextContent(
      "ترتيب: الحجم والسعر",
    );

    await userEvent.click(screen.getByRole("button", { name: "صيد مفتوح" }));
    expect(cards()).toHaveLength(4);
    expect(cards().every((label) => label.startsWith("صيد مفتوح"))).toBe(true);

    await userEvent.click(screen.getByRole("button", { name: "الكل" }));
    expect(cards()).toHaveLength(8);
  });

  test("الترتيب من الأغلى", async () => {
    renderStore();

    await userEvent.click(screen.getByRole("combobox", { name: "ترتيب الباكجات" }));
    await userEvent.click(await screen.findByRole("option", { name: "السعر: الأعلى أولًا" }));

    expect(cards().slice(0, 2)).toEqual([
      "تسلسلي · 21 قطعة",
      "صيد مفتوح · 21 قطعة",
    ]);
  });
});

describe("الشراء", () => {
  test("«شراء» يحوّل مباشرة لصفحة البكج في رمز، بدون نافذة تأكيد", async () => {
    renderStore();

    const card = screen.getByRole("article", { name: "صيد مفتوح · 15 قطعة" });
    await userEvent.click(within(card).getByRole("button"));

    expect(screen.queryByRole("dialog", { hidden: true })).not.toBeInTheDocument();
    expect(assign).toHaveBeenCalledWith("https://raccon.rmz.gg/product/15open");
    expect(screen.getByText("جاري التحويل للدفع...")).toBeInTheDocument();
    expect(
      screen
        .getAllByRole("button", { name: /شراء ·/ })
        .every((button) => button.disabled),
    ).toBe(true);
  });
});
