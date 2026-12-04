// البكجات الثمانية (طريقتين × 4 أحجام) مع رابط الدفع في رمز لكل بكج.
// مشتركة بين صفحة المتجر والصفحة الرئيسية، فمكانها shared.
import { MODE } from "../constants/modes";
import { PACK_SIZES } from "../constants/packSizes";
import { CHECKOUT_LINKS } from "./checkoutLinks";

export const STORE_PACKAGES = [MODE.SEQUENTIAL, MODE.OPEN].flatMap((mode) =>
  PACK_SIZES.map((size) => ({
    ...size,
    mode,
    id: `${mode}-${size.pieces}`,
    purchaseUrl: CHECKOUT_LINKS[`${mode}-${size.pieces}`],
  })),
);
