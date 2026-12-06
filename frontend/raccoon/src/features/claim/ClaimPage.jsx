import { useParams } from "react-router-dom";

import AppNavbar from "../../shared/layout/AppNavbar/AppNavbar";
import AuthNavbar from "../auth/components/AuthNavbar/AuthNavbar";
import { useAuth } from "../../shared/auth/AuthContext";

import { useClaim } from "./hooks/useClaim";
import PackDetails from "./components/PackDetails";
import {
  CheckingState,
  InvalidLinkState,
  MissingPackState,
  PreviewErrorState,
  RestoreErrorState,
} from "./components/ClaimStates";
import "./ClaimPage.css";

/*
  صفحة استلام الحزمة (Figma: Claim · Option C): المستخدم يفتح رابط الإيميل ويربط الحزمة بحسابه.
  المنطق في useClaim، والمحتوى حسب الحالة في components/.
  الناف بار: الداخل يشوف ناف بار التطبيق، والزائر ناف بار الدخول والتسجيل.
*/
export default function ClaimPage() {
  const { masterAuthHash } = useParams();
  const auth = useAuth();

  // إعادة حالة الصفحة إذا تغير الرابط أو المستخدم.
  return (
    <ClaimContent
      key={`${masterAuthHash}:${auth.user?.id ?? "guest"}`}
      masterAuthHash={masterAuthHash}
      auth={auth}
    />
  );
}

function ClaimContent({ masterAuthHash, auth }) {
  const claim = useClaim(masterAuthHash, auth);
  const { validHash, signedIn, isRestoring, restoreError, previewQuery, pack } =
    claim;

  let content;

  if (!validHash) {
    content = <InvalidLinkState homePath={signedIn ? "/home" : "/"} />;
  } else if (previewQuery.isPending || isRestoring) {
    content = <CheckingState />;
  } else if (restoreError) {
    content = <RestoreErrorState message={restoreError} />;
  } else if (previewQuery.isError) {
    content = (
      <PreviewErrorState
        notFound={previewQuery.error?.status === 404}
        retrying={previewQuery.isFetching}
        onRetry={() => previewQuery.refetch()}
      />
    );
  } else if (pack) {
    content = <PackDetails claim={claim} />;
  } else {
    content = <MissingPackState />;
  }

  return (
    <div className="claim-view">
      {signedIn ? <AppNavbar /> : <AuthNavbar />}

      <section className="claim-page" aria-labelledby="claim-title">
        <article className="claim-card">{content}</article>
      </section>
    </div>
  );
}
