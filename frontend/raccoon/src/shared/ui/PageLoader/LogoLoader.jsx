import logoLoad from "../../../assets/raccon-logo-load.svg";
import "./PageLoader.css";

/*
  حركة شعار راكون مكان نص «جاري التحميل» داخل الصفحات (تحليلات، باقات، تخصيص...).
  طبقة شبه شفافة تغطي الشاشة كاملة. النص لقارئ الشاشة بس (role="status")، والحركة داخل ملف الـ SVG نفسه.
  label: نص التحميل · size: عرض الحركة بالبكسل
*/
export default function LogoLoader({ label, size = 360 }) {
  return (
    <div className="logo-loader" role="status">
      <img className="logo-loader__art" src={logoLoad} alt="" style={{ width: size }} />
      <span className="page-loader__sr">{label}</span>
    </div>
  );
}
