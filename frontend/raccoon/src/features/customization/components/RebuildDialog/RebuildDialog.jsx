import { useState } from "react";
import { Dialog } from "radix-ui";
import { useTranslation } from "react-i18next";
import { X } from "lucide-react";

import AuthField from "../../../../shared/ui/AuthField/AuthField";
import Button from "../../../../shared/ui/Button/Button";
import styles from "../../../../shared/ui/ConfirmDialog/ConfirmDialog.module.css";
import "./RebuildDialog.css";
import { formatRebuildCode, isValidRebuildCode } from "../../utils/rebuildCode";
import {
  CHECKOUT_LINKS,
  checkoutUrl,
} from "../../../../shared/checkout/checkoutLinks";

const BUY_URL = checkoutUrl(CHECKOUT_LINKS.rebuild);

export default function RebuildDialog({
  open,
  maxEdits,
  isSubmitting,
  serverError,
  onClearServerError,
  onSubmit,
  onClose,
}) {
  const { t, i18n } = useTranslation();
  const [code, setCode] = useState("");
  const [touched, setTouched] = useState(false);

  const isComplete = isValidRebuildCode(code);
  const formatError =
    touched && code && !isComplete ? t("customization.rebuild.incomplete") : "";

  function close() {
    if (isSubmitting) return;

    setCode("");
    setTouched(false);
    onClearServerError();
    onClose();
  }

  function changeCode(event) {
    setCode(formatRebuildCode(event.target.value));
    if (serverError) onClearServerError();
  }

  async function submit(event) {
    event.preventDefault();
    setTouched(true);
    if (!isComplete || isSubmitting) return;

    const succeeded = await onSubmit(code);

    if (succeeded) {
      setCode("");
      setTouched(false);
      onClose();
    }
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) close();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content
          className={`${styles.content} rebuild-dialog`}
          dir={i18n.dir()}
        >
          <Dialog.Close
            className="rebuild-dialog__close"
            aria-label={t("common.close")}
            disabled={isSubmitting}
          >
            <X size={24} aria-hidden="true" />
          </Dialog.Close>

          <Dialog.Title className={styles.title}>
            {t("customization.rebuild.title")}
          </Dialog.Title>
          <Dialog.Description className={styles.description}>
            {t("customization.rebuild.text", { max: maxEdits })}
          </Dialog.Description>

          <form className="rebuild-dialog__form" onSubmit={submit} noValidate>
            <AuthField
              label={t("customization.rebuild.codeLabel")}
              name="rebuild-code"
              value={code}
              onChange={changeCode}
              onBlur={() => setTouched(true)}
              placeholder="RBLD-XXXX-XXXX"
              helper={t("customization.rebuild.codeHelper")}
              error={serverError || formatError}
              success={isComplete && !serverError}
              disabled={isSubmitting}
              inputDir="ltr"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              autoFocus
            />

            <div className={styles.actions}>
              <Button
                type="submit"
                loading={isSubmitting}
                disabled={!isComplete}
              >
                {t("customization.rebuild.submit")}
              </Button>
              {BUY_URL && (
                <a
                  className="ui-button ui-button--outline"
                  href={BUY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>{t("customization.rebuild.buy")}</span>
                </a>
              )}
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
