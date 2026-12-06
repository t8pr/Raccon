import { Link } from "react-router-dom";
import { CircleAlert, Unlink } from "lucide-react";
import { useTranslation } from "react-i18next";

import Button from "../../../shared/ui/Button/Button";
import { LINKS } from "../../landing/landingContent";

// محتوى البطاقة قبل وصول بيانات الحزمة: رابط خاطئ، تحميل، أو فشل.

// شكل موحّد للأخطاء: أيقونة في دائرة، عنوان، سطر، وأزرار
function ErrorState({ icon: Icon, title, text, children }) {
  return (
    <div className="claim-state">
      <span className="claim-state__icon" aria-hidden="true">
        <Icon size={28} />
      </span>
      <h1 id="claim-title">{title}</h1>
      <p className="claim-card__intro">{text}</p>
      {children && <div className="claim-card__actions">{children}</div>}
    </div>
  );
}

export function InvalidLinkState({ homePath }) {
  const { t } = useTranslation();
  return (
    <ErrorState
      icon={Unlink}
      title={t("claim.invalidLinkTitle")}
      text={t("claim.invalidLinkText")}
    >
      <Link className="ui-button ui-button--primary" to={homePath}>
        {t("nav.home")}
      </Link>
      <a className="ui-button ui-button--outline" href={LINKS.contact}>
        {t("claim.contact")}
      </a>
    </ErrorState>
  );
}

// هيكل رمادي بنفس شكل الصفحة لين توصل الحزمة
export function CheckingState() {
  const { t } = useTranslation();
  return (
    <div className="claim-skeleton" aria-busy="true">
      <p className="claim-skeleton__sr" role="status">
        {t("claim.checking")}
      </p>
      <div className="claim-skeleton__steps" aria-hidden="true" />
      <div className="claim-layout" aria-hidden="true">
        <div className="claim-layout__head">
          <span className="claim-skeleton__bar claim-skeleton__bar--title" />
          <span className="claim-skeleton__bar" />
          <span className="claim-skeleton__bar claim-skeleton__bar--short" />
        </div>
        <div className="claim-layout__pack">
          <span className="claim-skeleton__pack" />
        </div>
      </div>
    </div>
  );
}

export function RestoreErrorState({ message }) {
  const { t } = useTranslation();
  return (
    <ErrorState
      icon={CircleAlert}
      title={t("claim.restoreErrorTitle")}
      text={message}
    >
      <Button variant="outline" onClick={() => window.location.reload()}>
        {t("claim.tryAgain")}
      </Button>
    </ErrorState>
  );
}

export function PreviewErrorState({ notFound, retrying, onRetry }) {
  const { t } = useTranslation();
  return (
    <ErrorState
      icon={CircleAlert}
      title={t("claim.previewErrorTitle")}
      text={notFound ? t("claim.notFound") : t("claim.serverError")}
    >
      <Button variant="outline" loading={retrying} onClick={onRetry}>
        {t("claim.tryAgain")}
      </Button>
    </ErrorState>
  );
}

export function MissingPackState() {
  const { t } = useTranslation();
  return (
    <ErrorState
      icon={CircleAlert}
      title={t("claim.previewErrorTitle")}
      text={t("claim.missingPack")}
    />
  );
}
