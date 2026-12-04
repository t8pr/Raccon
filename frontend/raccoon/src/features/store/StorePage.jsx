import { useState } from "react";

import AppNavbar from "../../shared/layout/AppNavbar/AppNavbar";
import ExperiencePackCard from "../../shared/ui/ExperiencePackCard/ExperiencePackCard";

import { StoreFilters } from "./components/StoreToolbar";
import { useCheckout } from "../../shared/checkout/useCheckout";
import { STORE_PACKAGES } from "../../shared/checkout/storePackages";
import { filterAndSort } from "./storeCatalog";
import "./StorePage.css";
import { useTranslation } from "react-i18next";

/*
  المتجر (Figma: C. المتجر): ثمانية بكجات ثابتة، والشراء يحوّل لصفحة الدفع في رمز.
    shared/checkout/checkoutLinks.js  روابط الدفع لكل بكج (الملف الوحيد الذي يتغير عند تغيير الروابط)
    shared/checkout/storePackages.js  البكجات الثمانية (يستخدمها المتجر والصفحة الرئيسية)
    storeCatalog.js   الفلاتر والترتيب
    StoreToolbar      الفلاتر
    shared/checkout/useCheckout     التحويل المباشر لصفحة البكج في رمز
*/
export default function StorePage() {
  const { t } = useTranslation();
  const [mode, setMode] = useState("all");
  const [sort, setSort] = useState("default");

  const checkout = useCheckout();

  const visiblePackages = filterAndSort(STORE_PACKAGES, { mode, size: "all", sort });

  return (
    <div className="store-view">
      <AppNavbar />

      <section className="store-page" aria-labelledby="store-title">
        <h1 id="store-title">{t("nav.store")}</h1>

        <StoreFilters
          mode={mode}
          sort={sort}
          onModeChange={setMode}
          onSortChange={setSort}
        />

        {checkout.error && <p role="alert">{checkout.error}</p>}

        <div className="store-page__grid">
          {visiblePackages.map((pkg) => (
            <ExperiencePackCard
              key={pkg.id}
              variant="store"
              {...pkg}
              loading={checkout.redirecting === pkg.id}
              disabled={Boolean(checkout.redirecting)}
              onBuy={() => checkout.buy(pkg)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
