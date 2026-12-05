import { useState } from "react";
import { useTranslation } from "react-i18next";
import { MODE, MODE_OPTIONS } from "../../../../shared/constants/modes";
import { STORE_PACKAGES } from "../../../../shared/checkout/storePackages";
import { useCheckout } from "../../../../shared/checkout/useCheckout";
import ExperiencePackCard from "../../../../shared/ui/ExperiencePackCard/ExperiencePackCard";
import FilterBar from "../../../../shared/ui/FilterBar/FilterBar";
import { LINKS, SECTION_IDS } from "../../landingContent";
import useReveal from "../../hooks/useReveal";
import "./PacksSection.css";

/*
  قسم المتجر في الصفحة الرئيسية: نفس صفحة المتجر
  (نفس البطاقة، نفس البكجات، ونفس الشراء: «شراء» يحوّل مباشرة لصفحة البكج في رمز).
  الفلتر هنا طريقتين بس (تسلسلي / صيد مفتوح)، بدون «الكل» وبدون ترتيب.
*/

// إيميل بعنوان جاهز (زر الطلب بالكمية)
export function mailto(base, subject) {
  return `${base}?subject=${encodeURIComponent(subject)}`;
}

export default function PacksSection() {
  const { t } = useTranslation();
  const ref = useReveal();
  const [mode, setMode] = useState(MODE.SEQUENTIAL);
  const checkout = useCheckout();

  const visiblePackages = STORE_PACKAGES.filter((pkg) => pkg.mode === mode);

  return (
    <section className="packs landing-section" id={SECTION_IDS.packs} aria-labelledby="packs-title">
      <div className="packs__card landing-section__inner reveal" ref={ref}>
        <header className="packs__head">
          <p className="packs__chip">{t("landing.packs.chip")}</p>
          <h2 className="packs__title" id="packs-title">
            {t("landing.packs.title")}
          </h2>
          <p className="packs__hint">{t("landing.packs.modeHint")}</p>
          <FilterBar filters={MODE_OPTIONS} value={mode} onChange={setMode} label={t("common.playMode")} />
        </header>

        {checkout.error && (
          <p className="packs__error" role="alert">
            {checkout.error}
          </p>
        )}

        <div className="packs__grid">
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

        <div className="packs__foot">
          <p className="packs__inside">{t("landing.packs.inside")}</p>
          {LINKS.contact && (
            <a className="packs__bulk" href={mailto(LINKS.contact, t("landing.packs.bulkSubject"))}>
              {t("landing.packs.bulkButton")}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
