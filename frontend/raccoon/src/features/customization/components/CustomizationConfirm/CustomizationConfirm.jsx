import ConfirmDialog from "../../../../shared/ui/ConfirmDialog/ConfirmDialog";
import { useTranslation } from "react-i18next";

// نافذة تأكيد واحدة لكل إجراءات صفحة التخصيص.
// action: null (مغلقة) | "saveEdit" | "cancelEdit" | "stopRound" | "edit"
function getCopy(action, { editsRemaining }, t) {
  // حفظ القطعة في وضع التعديل: ينخصم تعديل
  if (action === "saveEdit") {
    return {
      title: t("customization.confirm.saveEditsTitle"),
      description: t("customization.confirm.saveEditText", {
        count: editsRemaining,
      }),
    };
  }

  // «إلغاء التعديل» وفيه تعديل ما انحفظ
  if (action === "cancelEdit") {
    return {
      title: t("customization.confirm.cancelEditTitle"),
      description: t("customization.confirm.cancelEditText"),
    };
  }

  if (action === "stopRound") {
    return {
      title: t("customization.confirm.stopTitle"),
      description: t("customization.confirm.stopText"),
    };
  }

  return {
    title: t("customization.round.editPackage"),
    description: t("customization.confirm.editText", { count: editsRemaining }),
  };
}

export default function CustomizationConfirm({
  action,
  editsRemaining,
  onConfirm,
  onCancel,
}) {
  const { t } = useTranslation();
  const { title, description } = getCopy(action, { editsRemaining }, t);

  return (
    <ConfirmDialog
      open={action !== null}
      title={title}
      description={description}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
