import { useState } from "react";
import { Copy } from "lucide-react";
import { Dialog } from "radix-ui";
import { useTranslation } from "react-i18next";
import Button from "../../../shared/ui/Button/Button";
import InlineMessage from "../../../shared/ui/InlineMessage/InlineMessage";
import dialogStyles from "../../../shared/ui/ConfirmDialog/ConfirmDialog.module.css";
import { getModeLabel } from "../../../shared/constants/modes";

export default function PackDetailsDialog({ pack, onClose, triggerRef }) {
  const { t, i18n } = useTranslation();
  const [copyStatus, setCopyStatus] = useState(null);

  async function copyId() {
    try {
      await navigator.clipboard.writeText(pack.id);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("copyFailed");
    }
  }

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={dialogStyles.overlay} />
        <Dialog.Content
          className={`${dialogStyles.content} admin-pack-details-dialog`}
          dir={i18n.dir()}
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            triggerRef.current?.focus();
          }}
        >
          <Dialog.Title className={dialogStyles.title}>
            {t("admin.packDetails.title")}
          </Dialog.Title>

          <dl className="admin-pack-details">
            <div>
              <dt>{t("admin.packDetails.id")}</dt>
              <dd className="admin-pack-details__id">
                <code dir="ltr">{pack.id}</code>
                <Button
                  className="admin-pack-details__copy"
                  variant="tertiary"
                  aria-label={t("admin.packDetails.copyId")}
                  onClick={copyId}
                >
                  <Copy size={18} aria-hidden="true" />
                </Button>
              </dd>
            </div>
            <div>
              <dt>{t("admin.experienceType")}</dt>
              <dd>{getModeLabel(pack.mode)}</dd>
            </div>
            <div>
              <dt>{t("common.piecesCount")}</dt>
              <dd>{pack.pieces}</dd>
            </div>
            <div>
              <dt>{t("admin.packDetails.claimStatus")}</dt>
              <dd>
                {t(
                  pack.status === "sold"
                    ? "admin.packDetails.claimed"
                    : "admin.packDetails.unclaimed",
                )}
              </dd>
            </div>
          </dl>

          {copyStatus && (
            <InlineMessage
              type={copyStatus === "copied" ? "success" : "error"}
              message={t(`admin.packDetails.${copyStatus}`)}
            />
          )}

          <div className={dialogStyles.actions}>
            <Dialog.Close asChild>
              <Button variant="outline">{t("common.close")}</Button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
