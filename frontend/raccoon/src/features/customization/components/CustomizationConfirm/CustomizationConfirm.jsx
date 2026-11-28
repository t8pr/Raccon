import ConfirmDialog from "../../../../shared/ui/ConfirmDialog/ConfirmDialog";
import { useTranslation } from "react-i18next";

// نافذة تأكيد واحدة لكل إجراءات صفحة التخصيص.
// action: null (مغلقة) | "saveEdit" | "cancelEdit" | "stopRound" | "reset" | "edit"
function getCopy(action, { editsRemaining, mode }, t) {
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

  // «إعادة ضبط الجولة»: يمسح تقدّم اللاعبين، والقطع تبقى
  if (action === "reset") {
    return {
      title: t("customization.confirm.resetTitle"),
      description: t("customization.confirm.resetText"),
    };
  }

  // «تعديل الباقة»: في الصيد المفتوح الباك يطلب إعادة ضبط قبل التعديل، فننبّه إنه يصير الحين
  return {
    title: t("customization.round.editPackage"),
    description: t(
      mode === "open"
        ? "customization.confirm.editOpenText"
        : "customization.confirm.editText",
      { count: editsRemaining },
    ),
  };
}

export default function CustomizationConfirm({
  action,
  editsRemaining,
  mode,
  onConfirm,
  onCancel,
}) {
  const { t } = useTranslation();
  const { title, description } = getCopy(action, { editsRemaining, mode }, t);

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
