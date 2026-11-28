import { useEffect, useState } from "react";
import { rebuildEvent, resetEvent } from "../../../shared/api/eventsApi";
import { rebuildErrorKey } from "../utils/rebuildCode";
import { useTranslation } from "react-i18next";

/*
  صيانة الجولة المتوقفة (الصفحة تقرّر متى يُسمح عن طريق canMaintainRound):

    إعادة الضبط   /reset    يمسح تقدّم اللاعبين ونقاطهم، والقطع والتعديلات تبقى مثل ما هي
    شحن التعديلات /rebuild  بكود: نفس المسح، والجولة ترجع مسودة والتعديلات تتصفّر

  rebuild يرجّع true لو نجح، عشان النافذة تتسكّر، وخطأه يطلع داخل النافذة (rebuildError).
*/
export function useRoundMaintenance({ eventId, refetch }) {
  const { t } = useTranslation();
  const [isResetting, setIsResetting] = useState(false);
  const [isRebuilding, setIsRebuilding] = useState(false);
  const [resetError, setResetError] = useState("");
  const [rebuildError, setRebuildError] = useState("");
  const [success, setSuccess] = useState("");

  // رسالة النجاح تختفي بعد 3 ثوانٍ
  useEffect(() => {
    if (!success) return;

    const timer = setTimeout(() => setSuccess(""), 3000);
    return () => clearTimeout(timer);
  }, [success]);

  async function reset() {
    setIsResetting(true);
    setResetError("");
    setSuccess("");

    try {
      await resetEvent(eventId);
      await refetch();
      setSuccess(t("customization.reset.done"));
    } catch (error) {
      setResetError(error.message || t("api.resetRoundFailed"));
    } finally {
      setIsResetting(false);
    }
  }

  async function rebuild(code) {
    setIsRebuilding(true);
    setRebuildError("");
    setSuccess("");

    try {
      await rebuildEvent(eventId, code);
      await refetch();
      setSuccess(t("customization.rebuild.done"));
      return true;
    } catch (error) {
      setRebuildError(t(rebuildErrorKey(error)));
      return false;
    } finally {
      setIsRebuilding(false);
    }
  }

  function clearRebuildError() {
    setRebuildError("");
  }

  return {
    isResetting,
    isRebuilding,
    isBusy: isResetting || isRebuilding,
    resetError,
    rebuildError,
    success,
    reset,
    rebuild,
    clearRebuildError,
  };
}
