import { useTranslation } from "react-i18next";

import Button from "../../../shared/ui/Button/Button";
import InlineMessage from "../../../shared/ui/InlineMessage/InlineMessage";
import { LINKS } from "../../landing/landingContent";

// أزرار البطاقة حسب ملكية الحزمة. عرض فقط؛ claim = ما يرجّعه useClaim.

// «تواصل معنا»: نفس إيميل صفحة الهبوط
function ContactLink() {
  const { t } = useTranslation();
  return (
    <a className="ui-button ui-button--outline" href={LINKS.contact}>
      {t("claim.contact")}
    </a>
  );
}

// زائر: ينشئ حساب أو يدخل أولًا
export function GuestActions({ claim }) {
  const { t } = useTranslation();
  return (
    <div className="claim-card__actions">
      <Button onClick={() => claim.goToAuth("/register")}>
        {t("authNav.register")}
      </Button>

      <Button variant="outline" onClick={() => claim.goToAuth("/login")}>
        {t("authNav.login")}
      </Button>
    </div>
  );
}

// زائر والحزمة مستلمة: يدخل بنفس الحساب لو هي له
export function TakenGuestActions({ claim }) {
  const { t } = useTranslation();
  return (
    <div className="claim-card__actions">
      <Button onClick={() => claim.goToAuth("/login")}>
        {t("authNav.login")}
      </Button>
      <ContactLink />
    </div>
  );
}

// الحزمة لمستخدم ثاني
export function OwnedByAnotherActions({ claim }) {
  const { t } = useTranslation();
  return (
    <div className="claim-card__actions">
      <Button onClick={claim.switchAccount}>{t("claim.otherAccount")}</Button>
      <ContactLink />
    </div>
  );
}

// الحزمة للمستخدم: يجهّزها الحين أو يرجع لها من «التجارب»
export function OwnedByMeActions({ claim }) {
  const { t } = useTranslation();
  const { eventsQuery, matchingEvents, targetEvent } = claim;

  return (
    <>
      <div className="claim-card__actions">
        <Button
          onClick={claim.openCustomization}
          loading={eventsQuery.isFetching}
          disabled={!targetEvent}
        >
          {t("claim.prepareNow")}
        </Button>

        <Button variant="outline" onClick={claim.openPackages}>
          {t("nav.packages")}
        </Button>
      </div>

      {eventsQuery.isError && (
        <>
          <InlineMessage
            type="error"
            message={t("claim.customizationLinkFailed")}
          />

          <Button
            variant="outline"
            loading={eventsQuery.isFetching}
            onClick={() => eventsQuery.refetch()}
          >
            {t("common.retry")}
          </Button>
        </>
      )}

      {eventsQuery.isSuccess && !targetEvent && (
        <>
          <InlineMessage
            type="warning"
            message={
              matchingEvents.length === 0
                ? t("claim.eventNotReady")
                : t("claim.multipleEvents")
            }
          />

          {matchingEvents.length === 0 && (
            <Button
              variant="outline"
              loading={eventsQuery.isFetching}
              onClick={() => eventsQuery.refetch()}
            >
              {t("common.refresh")}
            </Button>
          )}
        </>
      )}
    </>
  );
}

// الحزمة بلا مالك والمستخدم داخل: «اربطها بحسابي» أو «مو أنت؟»
export function ClaimButton({ claim }) {
  const { t } = useTranslation();
  const { claimMutation, previewQuery } = claim;
  const sessionExpired = claimMutation.error?.status === 401;

  // انتهت الجلسة أثناء الربط: رسالة وزر دخول بس
  if (sessionExpired) {
    return (
      <>
        <InlineMessage type="error" message={t("claim.sessionExpired")} />
        <Button fullWidth onClick={() => claim.goToAuth("/login")}>
          {t("authNav.login")}
        </Button>
      </>
    );
  }

  return (
    <>
      <div className="claim-card__actions">
        <Button
          loading={claimMutation.isPending}
          disabled={previewQuery.isFetching}
          onClick={claim.claim}
        >
          {t("claim.linkToMe")}
        </Button>

        <button
          type="button"
          className="claim-card__switch"
          onClick={claim.switchAccount}
        >
          {t("claim.notYou")}
        </button>
      </div>

      {claimMutation.isError && (
        <InlineMessage type="error" message={t("claim.linkFailed")} />
      )}
    </>
  );
}
