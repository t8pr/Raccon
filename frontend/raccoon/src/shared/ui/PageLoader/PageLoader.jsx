import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import logoLoad from "../../../assets/raccon-logo-load.svg";
import "./PageLoader.css";

// ما يظهر إلا لو التحميل طوّل أكثر من كذا (التحميل السريع ما يبيّن شي)
export const LOADER_DELAY_MS = 300;

/*
  لودر الصفحات: يُستخدم كـ fallback لـ <Suspense> في App.js.
  يعرض حركة شعار راكون (raccon-logo-load.svg): الحركة داخل ملف الـ SVG نفسه،
  فيشتغل كصورة عادية بدون أي كود حركة هنا.
*/
export default function PageLoader() {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), LOADER_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <div className="page-loader" role="status">
      <img className="page-loader__art" src={logoLoad} alt="" />
      <span className="page-loader__sr">{t("common.loading")}</span>
    </div>
  );
}
