import Button from "../../../shared/ui/Button/Button";
import { useTranslation } from "react-i18next";

/*
  إعدادات الجولة:
    ابدأ / إنهاء الجولة            عرض كامل فوق
    تعديل الباقة | شحن التعديلات   جنب بعض
    ───────────
    إعادة ضبط الجولة               أحمر، تحت خط فاصل

  الأزرار تطلع دايمًا. «شحن التعديلات» و«إعادة ضبط الجولة» يشتغلون بس والجولة متوقفة،
  و«شحن التعديلات» كمان لازم التعديلات تكون خلصت (0)، وإلا يطلع سطر «يتفعّل لما تخلص تعديلاتك».
  وسطر تحتهم يوضح ليش هم معطّلين:
    مسودة    «يشتغلون بعد ما تبدأ الجولة وتوقفها»
    شغّالة   «أوقف الجولة أول»
    متوقفة   وش يسوي إعادة الضبط

  عرض فقط: القرارات (can…) تُحسب في CustomizationPage.
*/
const MAINTENANCE_HINT = {
  draft: "customization.round.startFirst",
  live: "customization.round.pauseFirst",
  paused: "customization.round.resetHint",
};

export default function RoundSettings({
  status,
  isLive,
  isStarting,
  canChangeRoundStatus,
  canRequestEdit,
  canMaintainRound,
  canRebuild,
  hasEditsLeft,
  isResetting,
  allTagsReady,
  canSaveAll,
  startError,
  resetError,
  onToggleRound,
  onRequestSaveAll,
  onRequestEdit,
  onRequestRebuild,
  onRequestReset,
}) {
  const { t } = useTranslation();
  return (
    <section className="Round-settings">
      <h2>{t("customization.round.title")}</h2>

      <Button
        onClick={onToggleRound}
        loading={isStarting}
        disabled={!canChangeRoundStatus}
        variant={isLive ? "outline" : "primary"}
        className={["round-main", isLive && "round-stop"]
          .filter(Boolean)
          .join(" ")}
      >
        {isLive ? t("customization.round.end") : t("customization.round.start")}
      </Button>

      <div className="Round-settings__actions">
        <Button
          variant="outline"
          onClick={onRequestEdit}
          disabled={!canRequestEdit}
        >
          {t("customization.round.editPackage")}
        </Button>

        <Button
          variant="secondary"
          onClick={onRequestRebuild}
          disabled={!canRebuild}
        >
          {t("customization.round.rebuild")}
        </Button>
      </div>

      {status === "paused" && hasEditsLeft && (
        <p className="Round-settings__hint">
          {t("customization.round.rebuildWhenEmpty")}
        </p>
      )}

      {!isLive && !allTagsReady && (
        <p className="customization-note">
          {t("customization.round.saveAllFirst")}
        </p>
      )}

      {/* «حفظ كل القطع»: في المسودة لما يكون فيه قطع ما انحفظت */}
      {status === "draft" && !allTagsReady && (
        <Button
          variant="outline"
          className="round-main"
          onClick={onRequestSaveAll}
          disabled={!canSaveAll}
        >
          {t("customization.round.saveAll")}
        </Button>
      )}

      {startError && <p role="alert">{startError}</p>}

      <div className="Round-settings__danger">
        <Button
          variant="outline"
          className="round-reset"
          onClick={onRequestReset}
          loading={isResetting}
          disabled={!canMaintainRound}
        >
          {t("customization.round.reset")}
        </Button>

        <p className="Round-settings__hint">
          {t(MAINTENANCE_HINT[status] ?? MAINTENANCE_HINT.paused)}
        </p>

        {resetError && <p role="alert">{resetError}</p>}
      </div>
    </section>
  );
}
