import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { STORE_PACKAGES } from "./storePackages";
import { useCheckout } from "./useCheckout";

const pkg = STORE_PACKAGES.find((item) => item.id === "open-15");
let assign;

beforeEach(() => {
  assign = vi.fn();
  vi.stubGlobal("location", { ...window.location, assign });

  return () => vi.unstubAllGlobals();
});

describe("buy", () => {
  test("يحوّل مباشرة لصفحة البكج في رمز ويعطّل باقي الأزرار", () => {
    const { result } = renderHook(() => useCheckout());

    act(() => result.current.buy(pkg));

    expect(assign).toHaveBeenCalledWith("https://raccon.rmz.gg/product/15open");
    expect(result.current.redirecting).toBe("open-15");
  });

  test("ضغطتين ما تحوّل مرتين", () => {
    const { result } = renderHook(() => useCheckout());

    act(() => {
      result.current.buy(pkg);
      result.current.buy(STORE_PACKAGES[0]);
    });

    expect(assign).toHaveBeenCalledTimes(1);
  });

  test("رابط دفع غير صالح: رسالة خطأ بدون تحويل", () => {
    const { result } = renderHook(() => useCheckout());

    act(() =>
      result.current.buy({ ...pkg, purchaseUrl: "http://insecure.test" }),
    );

    expect(result.current.error).toBe(
      "رابط الدفع لهذه الحزمة غير متاح حاليًا، حاول لاحقًا",
    );
    expect(assign).not.toHaveBeenCalled();
    expect(result.current.redirecting).toBeNull();
  });

  test("فشل فتح صفحة الدفع: رسالة ويرجع كل شي", () => {
    assign.mockImplementation(() => {
      throw new Error("blocked");
    });
    const { result } = renderHook(() => useCheckout());

    act(() => result.current.buy(pkg));

    expect(result.current.error).toBe("تعذر فتح صفحة الدفع، حاول مرة أخرى");
    expect(result.current.redirecting).toBeNull();
  });
});

test("الرجوع من صفحة الدفع (pageshow) يفك القفل", () => {
  const { result } = renderHook(() => useCheckout());
  act(() => result.current.buy(pkg));

  act(() => window.dispatchEvent(new Event("pageshow")));

  expect(result.current.redirecting).toBeNull();
  act(() => result.current.buy(STORE_PACKAGES[0]));
  expect(assign).toHaveBeenCalledTimes(2);
});
