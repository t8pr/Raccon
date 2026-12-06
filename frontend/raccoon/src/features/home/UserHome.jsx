import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import AppNavbar from "../../shared/layout/AppNavbar/AppNavbar";
import Button from "../../shared/ui/Button/Button";
import Chip from "../../shared/ui/Chip/Chip";
import FilterBar from "../../shared/ui/FilterBar/FilterBar";
import LogoLoader from "../../shared/ui/PageLoader/LogoLoader";
import ExperiencePackCard from "../../shared/ui/ExperiencePackCard/ExperiencePackCard";
import { useAuth } from "../../shared/auth/AuthContext";
import { avatarImages } from "../../shared/constants/avatarImages";
import { MODE, MODE_OPTIONS } from "../../shared/constants/modes";
import { STORE_PACKAGES } from "../../shared/checkout/storePackages";
import { useCheckout } from "../../shared/checkout/useCheckout";
import { useMyPackages } from "../packages/hooks/useMyPackages";
import EventPackCard from "../packages/components/EventPackCard";
import { getDisplayName } from "../packages/packageItems";
import { filterAndSort } from "../store/storeCatalog";
import { countByStatus, getNextStep } from "./homeSummary";

// تنسيق رأس بطاقة الجولة (event-pack__heading) موجود في صفحة التجارب
import "../packages/PackagesPage.css";
// قسم الحزم بنفس شكل قسم الحزم في صفحة الهبوط (.packs و .packs__grid)
import "../landing/components/PacksSection/PacksSection.css";
import "./UserHome.css";

/*
  رئيسية المستخدم (Figma: "Option L1 v2"): ملخّص لباقي الصفحات.
    البطل      الترحيب + الخطوة الجاية (homeSummary.getNextStep)
    تجاربي     أول جولتين بنفس بطاقة صفحة التجارب + عدد كل حالة
    الحزم      نفس قسم الحزم في صفحة الهبوط: أصغر حجمين واختيار طريقة اللعب
*/

// كم بطاقة تظهر في كل قسم؛ الباقي في صفحة التجارب وصفحة المتجر
const CARDS_LIMIT = 2;

export default function UserHome() {
  const auth = useAuth();
  const { eventsQuery, items } = useMyPackages(auth);
  const events = eventsQuery.data ?? [];

  return (
    <div className="user-home-shell">
      <AppNavbar />

      <main className="user-home">
        <HomeHero
          name={auth.user?.name}
          events={events}
          loaded={eventsQuery.isSuccess}
        />

        <div className="user-home__sections">
          <ExperiencesSection
            eventsQuery={eventsQuery}
            events={events}
            items={items}
          />
          <PacksSection />
        </div>
      </main>
    </div>
  );
}

function HomeHero({ name, events, loaded }) {
  const { t } = useTranslation();
  const step = getNextStep(events);

  return (
    <section className="user-home__hero" aria-labelledby="user-home-title">
      <div className="user-home__copy">
        <h1 id="user-home-title" className="user-home__title">
          {name ? t("home.user.greeting", { name }) : t("home.user.greetingNoName")}
        </h1>

        {/* الخطوة الجاية تبان بعد ما توصل التجارب، عشان ما يتغير الزر قدام المستخدم */}
        {loaded && (
          <>
            <p className="user-home__lead">
              {t(`home.user.${step.kind}.lead`, {
                name: step.event && getDisplayName(step.event.title),
              })}
            </p>
            <Link to={step.to} className="ui-button ui-button--primary user-home__cta">
              {t(`home.user.${step.kind}.cta`)}
            </Link>
          </>
        )}
      </div>

      <div className="user-home__characters" aria-hidden="true">
        {Object.values(avatarImages).map((image) => (
          <span key={image} className="user-home__coin">
            <img src={image} alt="" />
          </span>
        ))}
      </div>
    </section>
  );
}

function ExperiencesSection({ eventsQuery, events, items }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const counts = countByStatus(events);

  function openPackage(pkg) {
    navigate(`/customization/${encodeURIComponent(pkg.eventId)}`);
  }

  let content;
  if (eventsQuery.isPending) {
    content = <LogoLoader label={t("packages.loading")} />;
  } else if (eventsQuery.isError) {
    content = (
      <div className="user-home__empty">
        <p role="alert">{eventsQuery.error.message}</p>
        <Button variant="outline" onClick={() => eventsQuery.refetch()}>
          {t("common.retry")}
        </Button>
      </div>
    );
  } else if (items.length === 0) {
    content = (
      <div className="user-home__empty">
        <p role="status">{t("packages.empty")}</p>
        <Button onClick={() => navigate("/store")}>{t("packages.explore")}</Button>
      </div>
    );
  } else {
    content = (
      <div className="user-home__grid user-home__grid--experiences">
        {items.slice(0, CARDS_LIMIT).map((pkg) => (
          <EventPackCard key={pkg.id} pkg={pkg} onOpen={openPackage} />
        ))}
      </div>
    );
  }

  return (
    <section className="user-home__section" aria-labelledby="home-experiences-title">
      <header className="user-home__section-head">
        <h2 id="home-experiences-title">{t("nav.packages")}</h2>

        {events.length > 0 && (
          <ul className="user-home__counts" aria-label={t("home.user.countsLabel")}>
            {counts.live > 0 && (
              <li><Chip tone="mint">{t("home.user.counts.live", { count: counts.live })}</Chip></li>
            )}
            {counts.draft > 0 && (
              <li><Chip tone="warning">{t("home.user.counts.draft", { count: counts.draft })}</Chip></li>
            )}
            {counts.paused > 0 && (
              <li><Chip tone="neutral">{t("home.user.counts.paused", { count: counts.paused })}</Chip></li>
            )}
          </ul>
        )}

        <Link to="/packages" className="user-home__see-all">
          {t("home.user.seeAll")}
        </Link>
      </header>

      {content}
    </section>
  );
}

function PacksSection() {
  const { t } = useTranslation();
  const [mode, setMode] = useState(MODE.SEQUENTIAL);
  const checkout = useCheckout();
  const packs = filterAndSort(STORE_PACKAGES, { mode, size: "all", sort: "default" }).slice(0, CARDS_LIMIT);

  return (
    <section className="user-home__section packs" aria-labelledby="home-packs-title">
      <header className="user-home__section-head">
        <h2 id="home-packs-title">{t("nav.store")}</h2>

        <FilterBar
          label={t("common.playMode")}
          filters={MODE_OPTIONS}
          value={mode}
          onChange={setMode}
        />

        <Link to="/store" className="user-home__see-all">
          {t("home.user.seeAll")}
        </Link>
      </header>

      {checkout.error && <p role="alert">{checkout.error}</p>}

      <div className="packs__grid">
        {packs.map((pkg) => (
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
  );
}
