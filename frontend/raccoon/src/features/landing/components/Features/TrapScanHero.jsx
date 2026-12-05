import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import scan from "../../../journey/components/ScanLayout/ScanLayout.module.css";
import {
  BoomBadge,
  DiceBadge,
  FreezeBadge,
  TRAP_ORBIT,
} from "../../../journey/components/ScanBadges/ScanBadges";
import { FREEZE_DEFAULT_SECONDS } from "../../../../shared/utils/trapRules";

// نفس النجمة اللي في ScanLayout
const SPARKLE =
  "M0 -1C.12 -.12 .12 -.12 1 0C.12 .12 .12 .12 0 1C-.12 .12 -.12 .12 -1 0C-.12 -.12 -.12 -.12 0 -1Z";

// عدّاد التجميد للعرض: ينزل من 60 ولما يخلص يرجع يبدأ
function useDemoCountdown(active) {
  const [seconds, setSeconds] = useState(FREEZE_DEFAULT_SECONDS);

  useEffect(() => {
    if (!active) return undefined;
    setSeconds(FREEZE_DEFAULT_SECONDS);
    const id = setInterval(() => {
      setSeconds((value) => (value <= 1 ? FREEZE_DEFAULT_SECONDS : value - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [active]);

  return seconds;
}

/*
  أعلى شاشة المسح الحقيقية للفخ (العنوان الستيكر + الدائرة والتوهج حولها)،
  بنفس ستايلات وأيقونات شاشات المسح (ScanLayout + ScanBadges)،
  فأي تعديل على تصميم المسح يظهر هنا تلقائيًا.
  type: "boom" | "freeze" | "choose"
*/
export default function TrapScanHero({ type }) {
  const { t } = useTranslation();
  const seconds = useDemoCountdown(type === "freeze");

  const views = {
    boom: { title: t("journey.trap.boomTitle"), badge: <BoomBadge value="−1" /> },
    freeze: { title: t("journey.freeze.frozenTitle"), badge: <FreezeBadge seconds={seconds} /> },
    choose: { title: t("journey.choose.title"), badge: <DiceBadge />, orbit: TRAP_ORBIT },
  };
  const view = views[type] ?? views.boom;

  return (
    <div className={`traps__scan ${scan.open}${view.orbit ? " traps__scan--orbit" : ""}`} aria-hidden="true">
      <div className={scan.hero}>
        <p className={`${scan.title} traps__scan-title`}>{view.title}</p>

        <div className={scan.circle}>
          <svg className={scan.aura} viewBox="0 0 360 360" focusable="false">
            <circle className={scan.auraRing} cx="180" cy="180" r="127" />
            <circle className={scan.auraRing} cx="180" cy="180" r="149" />
            <circle className={scan.auraRing} cx="180" cy="180" r="171" />
            <path className={scan.sparkleA} d={SPARKLE} transform="translate(60 95) scale(18)" />
            <path className={scan.sparkleB} d={SPARKLE} transform="translate(300 70) scale(22)" />
            <path className={scan.sparkleB} d={SPARKLE} transform="translate(75 275) scale(10)" />
            <path className={scan.sparkleA} d={SPARKLE} transform="translate(290 285) scale(14)" />
          </svg>

          {view.badge}

          {view.orbit?.map((icon, index) => (
            <span key={index} className={`${scan.orbit} ${scan[`orbit${index}`]}`}>
              {icon}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
