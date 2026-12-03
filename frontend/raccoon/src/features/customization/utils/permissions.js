/*
  كل قرارات «مسموح / ممنوع» في صفحة التخصيص، في دالة خالصة واحدة.
  تستلم الحالة الحالية وترجع قيمًا منطقية؛ لا state ولا طلبات.

  حالات الجولة:
    draft   مسودة: التخصيص مفتوح
    paused  متوقفة: التخصيص يحتاج «تعديل الباقة» ويستهلك تعديلًا
    live    شغّالة: لا تخصيص، فقط إيقاف
*/
export function getPermissions({
  event,
  selectedTag,
  isEditing,
  hasChanges,
  freezeIsValid,
  isPreparingImage,
  isSaving,
  isStarting,
  isFetching,
  isMaintaining = false,
}) {
  const isLive = event.status === "live";

  const canStartEditing =
    event.status === "paused" && event.edits_remaining > 0;

  const canCustomize =
    event.status === "draft" || (canStartEditing && isEditing);

  const configuredCount = event.tags.filter((tag) => tag.is_configured).length;

  const allTagsReady =
    event.tags.length > 0 && configuredCount === event.tags.length;

  // «حفظ» يرسل القطعة الحالية: يحتاج تعديل عليها، أو تكون ما انحفظت أبد
  // (القطعة الفاضية تنحفظ بتلميح فاضي، لأن البدء يحتاج كل القطع محفوظة)
  const canSave =
    Boolean(selectedTag) &&
    canCustomize &&
    (hasChanges || !selectedTag.is_configured) &&
    freezeIsValid &&
    !isPreparingImage;

  // البدء يحتاج كل القطع محفوظة وبلا تعديلات معلّقة
  const canStartRound =
    (event.status === "draft" || event.status === "paused") &&
    allTagsReady &&
    !isFetching &&
    !hasChanges &&
    !isEditing &&
    !isSaving &&
    !isStarting &&
    !isPreparingImage;

  // «حفظ كل القطع»: في المسودة بس، ولما يكون فيه قطع ما انحفظت
  // (القطع الفاضية تنحفظ بتلميح فاضي، والقطعة المختارة بتعديلها الحالي)
  const canSaveAll =
    event.status === "draft" &&
    !allTagsReady &&
    freezeIsValid &&
    !isPreparingImage &&
    !isSaving &&
    !isStarting &&
    !isMaintaining;

  const canChangeRoundStatus = isLive
    ? !isSaving && !isStarting
    : canStartRound && !isMaintaining;

  const canRequestEdit =
    canStartEditing && !isEditing && !isSaving && !isStarting && !isMaintaining;

  const busy = isSaving || isStarting || isPreparingImage || isMaintaining;

  // «شحن التعديلات» و«إعادة ضبط الجولة»: يشتغلون بس والجولة متوقفة
  // (الباك ما يتحقق من الحالة في /reset، ولو انضغط في المسودة يحوّلها متوقفة)
  const canMaintainRound =
    event.status === "paused" && !isEditing && !busy && !isFetching;

  // «شحن التعديلات» زيادة على ذلك: بس لما تخلص التعديلات (0)، لأن الشحن يرجّعها من جديد
  const canRebuild = canMaintainRound && event.edits_remaining <= 0;

  return {
    isLive,
    canStartEditing,
    canCustomize,
    configuredCount,
    allTagsReady,
    canSave,
    canSaveAll,
    canChangeRoundStatus,
    canRequestEdit,
    canMaintainRound,
    canRebuild,
    busy,
  };
}
