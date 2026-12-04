import { useEffect, useRef, useState } from "react";
import {
  resetEvent,
  saveTagEdits,
  saveTagSetup,
  uploadHintImage,
} from "../../../shared/api/eventsApi";
import { buildAllTagsConfig, buildTagConfig } from "../utils/tagForm";
import { useTranslation } from "react-i18next";

/*
  حفظ القطعة المختارة ووضع التعديل. «حفظ» يرسل القطعة الحالية بس للخادم، مثل ما يشتغل الباك:

    المسودة (draft)         /setup  بدون حد، تحفظ كل ما بغيت
    وضع التعديل (paused)    /edit   قطعة وحدة، وينخصم تعديل من التعديلات المتاحة،
                                    وبعدها يقفل وضع التعديل (للتعديل الثاني «تعديل الباقة» من جديد)

  الصفحة تمرّر allowed (هل الزر مسموح الآن)، والـhook يمنع الحفظ المزدوج بنفسه.
*/
export function useTagSaving({
  eventId,
  event,
  refetch,
  tagForm,
  supportsTraps,
}) {
  const { t } = useTranslation();
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState("");
  const [saveError, setSaveError] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  // يمنع الضغط المزدوج قبل أن يصل isSaving للشاشة
  const savingRef = useRef(false);

  // رسالة النجاح تختفي بعد 3 ثوانٍ
  useEffect(() => {
    if (!saveSuccess) return;

    const timer = setTimeout(() => {
      setSaveSuccess("");
    }, 3000);

    return () => clearTimeout(timer);
  }, [saveSuccess]);

  // إعداد القطعة المختارة من النموذج، والصورة الجديدة (ملف) تنرفع أول
  async function buildSelectedConfig() {
    const { selectedTag, form } = tagForm;
    const isTrap = supportsTraps && form.trap !== "none";
    let imageUrl = form.image;

    if (!isTrap && imageUrl instanceof Blob) {
      const uploaded = await uploadHintImage(imageUrl);

      if (typeof uploaded.url !== "string" || !uploaded.url) {
        throw new Error(t("customization.saving.noImageUrl"));
      }

      imageUrl = uploaded.url;
      // انرفعت: لو فشل الحفظ وأعاد المحاولة ما نرفعها مرة ثانية
      tagForm.setImage(imageUrl);
    }

    return buildTagConfig(selectedTag, {
      trap: isTrap ? form.trap : "none",
      hint: form.hint,
      imageUrl,
      freezeSeconds: form.freezeSeconds,
    });
  }

  async function saveTag({ allowed }) {
    if (!allowed || savingRef.current) return;

    const isEdit = event.status === "paused";
    const tagNumber = String(tagForm.selectedTag.sequence_num).padStart(2, "0");

    savingRef.current = true;
    setIsSaving(true);
    setSaveError("");
    setSaveSuccess("");

    try {
      const config = await buildSelectedConfig();

      if (isEdit) {
        await saveTagEdits(eventId, [config]);
      } else {
        await saveTagSetup(eventId, [config]);
      }

      setIsEditing(false);
      await refetch();
      tagForm.reset();

      setSaveSuccess(
        isEdit
          ? t("customization.saving.editSaved", { number: tagNumber })
          : t("customization.saving.tagSaved", { number: tagNumber }),
      );
    } catch (error) {
      // التعديل يبقى في النموذج، فيقدر يعيد المحاولة
      setSaveError(
        error.message ||
          (isEdit
            ? t("customization.saving.editsFailed")
            : t("customization.saving.tagFailed")),
      );
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  }

  /*
    «حفظ كل القطع» (المسودة بس): كل القطع في طلب /setup واحد.
    المحفوظة تنرسل مثل ما هي، والفاضية بتلميح فاضي (buildAllTagsConfig)،
    والقطعة المختارة بتعديلها الحالي لو فيه تعديل.
  */
  async function saveAllTags({ allowed }) {
    if (!allowed || savingRef.current) return;

    savingRef.current = true;
    setIsSaving(true);
    setSaveError("");
    setSaveSuccess("");

    try {
      const configs = buildAllTagsConfig(event.tags);

      if (tagForm.hasChanges) {
        const selected = await buildSelectedConfig();
        const index = configs.findIndex(
          (config) => config.tag_id === selected.tag_id,
        );
        configs[index] = selected;
      }

      await saveTagSetup(eventId, configs);

      await refetch();
      tagForm.reset();
      setSaveSuccess(
        t("customization.saving.allSaved", { count: configs.length }),
      );
    } catch (error) {
      setSaveError(error.message || t("customization.saving.allFailed"));
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  }

  // «تعديل الباقة» لجولة متوقفة. في الصيد المفتوح تُصفَّر الجولة أولًا.
  async function startEditing({ allowed }) {
    if (!allowed) return;

    if (event.mode === "open") {
      try {
        setIsSaving(true);
        await resetEvent(eventId);
        await refetch();
      } catch (error) {
        setSaveError(error.message || t("api.resetRoundFailed"));
        setIsSaving(false);
        return;
      } finally {
        setIsSaving(false);
      }
    }

    setIsEditing(true);
  }

  // يرجع true إذا أُلغي التعديل فعلًا (بدون ما ينخصم شي)
  function cancelEditing() {
    if (savingRef.current) return false;

    tagForm.reset();
    setSaveError("");
    setSaveSuccess("");
    setIsEditing(false);
    return true;
  }

  return {
    isSaving,
    saveError,
    saveSuccess,
    isEditing,
    saveTag,
    saveAllTags,
    startEditing,
    cancelEditing,
  };
}
