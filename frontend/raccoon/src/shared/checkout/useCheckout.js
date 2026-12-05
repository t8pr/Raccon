import { useEffect, useRef, useState } from "react";

import { checkoutUrl } from "./checkoutLinks";
import { useTranslation } from "react-i18next";

/*
  الشراء: الضغط على «شراء» يحوّل مباشرة لصفحة البكج المختار في رمز (نفس التبويب)، بدون نافذة تأكيد.
    redirecting  id البكج الجاري تحويله (يعطّل باقي الأزرار)
    error        رسالة فوق البطاقات
*/
export function useCheckout() {
  const { t } = useTranslation();
  const [redirecting, setRedirecting] = useState(null);
  const [error, setError] = useState("");

  // يمنع الضغط المزدوج أثناء التحويل
  const purchaseLockRef = useRef(false);

  // الرجوع من صفحة الدفع بزر «رجوع» يعيد الصفحة من الذاكرة؛ نفك القفل.
  useEffect(() => {
    function reset() {
      purchaseLockRef.current = false;
      setRedirecting(null);
    }

    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  // زر «شراء» على البطاقة
  function buy(pkg) {
    if (purchaseLockRef.current) return;

    setError("");
    const url = checkoutUrl(pkg?.purchaseUrl);

    if (!url) {
      setError(t("store.linkUnavailable"));
      return;
    }

    purchaseLockRef.current = true;
    setRedirecting(pkg.id);

    try {
      window.location.assign(url);
    } catch {
      purchaseLockRef.current = false;
      setRedirecting(null);
      setError(t("store.openPaymentFailed"));
    }
  }

  return { redirecting, error, buy };
}
