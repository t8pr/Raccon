import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";

/*
  خطوات الاستلام الثلاث (Figma: Claim · Option C):
    فتحت الرابط → سجّل دخولك → تطلع في «التجارب»
  current: رقم الخطوة الحالية (1–3). اللي قبلها تمّت، و4 تعني كلها تمّت.
*/
const STEPS = ["link", "account", "experiences"];

export default function ClaimSteps({ current }) {
  const { t } = useTranslation();

  return (
    <ol className="claim-steps" aria-label={t("claim.steps.label")}>
      {STEPS.map((step, index) => {
        const number = index + 1;
        const state =
          number < current ? "done" : number === current ? "current" : "todo";

        return (
          <li
            key={step}
            className={`claim-steps__step claim-steps__step--${state}`}
            aria-current={state === "current" ? "step" : undefined}
          >
            <span className="claim-steps__dot" aria-hidden="true">
              {state === "done" ? <Check size={16} strokeWidth={3} /> : number}
            </span>

            {/* اللابتوب: الاسم الكامل، والجوال: الاسم القصير */}
            <span className="claim-steps__label">
              <span className="claim-steps__label-long">
                {t(`claim.steps.${step}.${state === "done" ? "done" : "label"}`)}
              </span>
              <span className="claim-steps__label-short" aria-hidden="true">
                {t(`claim.steps.${step}.short`)}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
