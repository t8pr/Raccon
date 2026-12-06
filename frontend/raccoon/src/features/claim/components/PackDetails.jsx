import { useState } from "react";
import { Check, Copy, Lock } from "lucide-react";
import { useTranslation } from "react-i18next";

import Chip from "../../../shared/ui/Chip/Chip";
import ClaimSteps from "./ClaimSteps";
import PackPreview from "./PackPreview";
import {
  ClaimButton,
  GuestActions,
  OwnedByAnotherActions,
  OwnedByMeActions,
  TakenGuestActions,
} from "./ClaimActions";

/*
  محتوى الصفحة لما توصل بيانات الحزمة. الحالات (Figma: Claim · States):
    guest         زائر والحزمة متاحة        الخطوة 2
    takenGuest    زائر والحزمة مستلمة       بدون خطوات
    ready         داخل والحزمة متاحة         الخطوة 3
    mine          الحزمة له                 كل الخطوات تمّت
    other         الحزمة لحساب ثاني          بدون خطوات
*/
function getView(claim) {
  const { signedIn, pack, ownedByMe, ownedByAnother } = claim;

  if (!signedIn) return pack.owner_id == null ? "guest" : "takenGuest";
  if (ownedByAnother) return "other";
  if (ownedByMe) return "mine";
  return "ready";
}

const STEP_BY_VIEW = { guest: 2, ready: 3, mine: 4 };

const ACTIONS_BY_VIEW = {
  guest: GuestActions,
  takenGuest: TakenGuestActions,
  ready: ClaimButton,
  mine: OwnedByMeActions,
  other: OwnedByAnotherActions,
};

export default function PackDetails({ claim }) {
  const { t } = useTranslation();
  const { pack, user, claimMutation } = claim;
  const view = getView(claim);
  const Actions = ACTIONS_BY_VIEW[view];

  // الحزمة انربطت الحين (مو من قبل): عنوان التهنئة
  const justClaimed = view === "mine" && claimMutation.isSuccess;
  const textKey = justClaimed ? "claimed" : view;
  const taken = view === "other" || view === "takenGuest";
  const sessionExpired = claimMutation.error?.status === 401;

  return (
    <>
      {STEP_BY_VIEW[view] && (
        <ClaimSteps current={sessionExpired ? 2 : STEP_BY_VIEW[view]} />
      )}

      <div className="claim-layout">
        <div className="claim-layout__head">
          {view === "mine" && (
            <Chip tone="mint">
              <Check size={14} aria-hidden="true" />
              {t("claim.badgeMine")}
            </Chip>
          )}
          {taken && (
            <Chip tone="error">
              <Lock size={14} aria-hidden="true" />
              {t(view === "other" ? "claim.badgeOther" : "claim.badgeTaken")}
            </Chip>
          )}

          <h1 id="claim-title" aria-live="polite">
            {t(`claim.views.${textKey}.title`)}
          </h1>
          <p className="claim-card__intro">
            {sessionExpired
              ? t("claim.views.expired.text")
              : t(`claim.views.${textKey}.text`, { name: user?.name })}
          </p>
        </div>

        <div className="claim-layout__pack">
          <PackPreview pack={pack} taken={taken} />
        </div>

        <div className="claim-layout__rest">
          {!taken && <PackId id={pack.id} />}
          {view === "guest" && (
            <p className="claim-card__note">{t("claim.note")}</p>
          )}
          <Actions claim={claim} />
        </div>
      </div>
    </>
  );
}

// رقم الحزمة: مختصر في الشاشة، وكامل عند النسخ
function PackId({ id }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const full = String(id);
  const short = full.length > 14 ? `${full.slice(0, 6)}…${full.slice(-6)}` : full;

  async function copy() {
    try {
      await navigator.clipboard.writeText(full);
      setCopied(true);
    } catch {
      // المتصفح منع النسخ: الرقم ظاهر ويقدر ينسخه بيده
    }
  }

  return (
    <div className="claim-id">
      <span className="claim-id__label">{t("claim.info.id")}</span>
      <bdi className="claim-id__value" title={full}>
        {short}
      </bdi>
      <button
        type="button"
        className="claim-id__copy"
        onClick={copy}
        aria-label={copied ? t("claim.copied") : t("claim.copyId")}
      >
        {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
      </button>
    </div>
  );
}
