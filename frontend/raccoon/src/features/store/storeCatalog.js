// المتجر: الفلاتر والترتيب (دوال خالصة). البكجات نفسها في shared/checkout/storePackages.
import { MODE_OPTIONS } from "../../shared/constants/modes";
import i18n from "../../i18n";

// label getter: يقرأ الترجمة وقت العرض حسب اللغة الحالية
const option = (value, key) => ({
  value,
  get label() {
    return i18n.t(key);
  },
});

export const MODE_FILTERS = [option("all", "common.all"), ...MODE_OPTIONS];

export const SORTS = [
  option("default", "store.sort.default"),
  option("price-asc", "store.sort.priceAsc"),
  option("price-desc", "store.sort.priceDesc"),
];

// يفلتر حسب الطريقة والحجم ثم يرتّب. size نص من القائمة ("all" أو عدد القطع).
// "default" يبقي ترتيب القائمة كما هو.
export function filterAndSort(source, { mode, size, sort }) {
  const visible = source.filter(
    (pkg) =>
      (mode === "all" || pkg.mode === mode) &&
      (size === "all" || pkg.pieces === Number(size)),
  );

  if (sort === "price-asc") {
    visible.sort((a, b) => a.price - b.price);
  } else if (sort === "price-desc") {
    visible.sort((a, b) => b.price - a.price);
  }

  return visible;
}
