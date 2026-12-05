import { Navigate, useLocation, useSearchParams } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { useTranslation } from "react-i18next";
import LogoLoader from "../ui/PageLoader/LogoLoader";

// same value as features/auth/v5/authRules.js (set by POST /auth/google)
const GOOGLE_PLACEHOLDER_PHONE = "000000000";

export default function ProtectedRoute({ children }) {
  const { t } = useTranslation();
  const { accessToken, user, isRestoring, restoreError } = useAuth();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  if (isRestoring) {
    return <LogoLoader label={t("common.loading")} />;
  }

  if (restoreError) {
    return (
      <div role="alert">
        <p>{restoreError}</p>
        <button type="button" onClick={() => window.location.reload()}>
          {t("common.retry")}
        </button>
      </div>
    );
  }

  // A new Google account has the backend's placeholder phone until the user
  // finishes "One last step" (auth-v5 D2) on the login page.
  const needsProfile = Boolean(user) && user.phone_number === GOOGLE_PLACEHOLDER_PHONE;

  if (!accessToken || !user || needsProfile) {
    const tag = searchParams.get("tag");
    if (location.pathname === "/scan" && tag) {
      const sigParam = searchParams.get("sig"); 
      if (sigParam) {
        return <Navigate to={`/login?redirect_tag=${tag}&redirect_sig=${sigParam}`} replace />;
      }
      return <Navigate to={`/login?redirect_tag=${tag}`} replace />;
    }
    
    return <Navigate to="/login" replace />;
  }

  return children;
}
