import { useState } from "react";
import { useParams } from "react-router-dom";
import "./CustomizationPage.css";

import AppNavbar from "../../shared/layout/AppNavbar/AppNavbar";
import Button from "../../shared/ui/Button/Button";
import { useAuth } from "../../shared/auth/AuthContext";

import AIEventSection from "./components/AIEventSection";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { generateEventContent, submitAiFeedback} from "../../shared/api/eventsApi";
import { queryKeys } from "../../shared/constants/queryKeys";
import TagEditor from "./components/TagEditor";
import TagSelector from "./components/TagSelector";
import RoundSettings from "./components/RoundSettings";
import CustomizationConfirm from "./components/CustomizationConfirm/CustomizationConfirm";
import EventNameEditor from "./components/EventNameEditor";
import RebuildDialog from "./components/RebuildDialog/RebuildDialog";

import { useEventDetails } from "./hooks/useEventDetails";
import { useTagForm } from "./hooks/useTagForm";
import { useTagSaving } from "./hooks/useTagSaving";
import { useRoundStatus } from "./hooks/useRoundStatus";
import { useEventRename } from "./hooks/useEventRename";
import { useRoundMaintenance } from "./hooks/useRoundMaintenance";
import { getPermissions } from "./utils/permissions";
import { useTranslation } from "react-i18next";
import LogoLoader from "../../shared/ui/PageLoader/LogoLoader";

/*
  صفحة تخصيص الجولة: تختار قطعة، تكتب تلميحها أو تجعلها فخًا، تحفظ، ثم تبدأ الجولة.

  مصادر المنطق:
    useEventDetails  بيانات الجولة من الخادم
    useTagForm       نموذج القطعة المختارة (المحفوظ مقابل المعدَّل)
    useTagSaving     حفظ القطعة المختارة، ووضع التعديل
    useRoundStatus   بدء الجولة وإيقافها
    useEventRename   تعديل اسم الجولة من العنوان
    useRoundMaintenance  إعادة ضبط الجولة وشحن التعديلات (بكود)
    getPermissions   ما المسموح الآن
  الصفحة نفسها تربطها ببعض فقط.
*/
export default function CustomizationPage() {
  const { eventId } = useParams();
  const { accessToken } = useAuth();

  const eventQuery = useEventDetails(eventId);
  const { t } = useTranslation();
  const event = eventQuery.data;
  const queryClient = useQueryClient();
  const generation = useMutation({
    mutationFn: ({ eventId, brief, onProgress }) =>
      generateEventContent(eventId, brief, onProgress),

    onSuccess: ({ event: updatedEvent }, request) => {
      queryClient.setQueryData(
        queryKeys.event(request.eventId, request.accessToken),
        updatedEvent,
      );

      return queryClient.invalidateQueries({
        queryKey: ["event", request.eventId],
      });
    },
  });
  const supportsTraps = event?.mode === "open";

  const tags = event?.tags ?? [];

  const tagForm = useTagForm(tags, supportsTraps);
  const round = useRoundStatus({ eventId, refetch: eventQuery.refetch });
  const rename = useEventRename(eventId);
  const maintenance = useRoundMaintenance({
    eventId,
    refetch: eventQuery.refetch,
  });
  const saving = useTagSaving({
    eventId,
    event,
    refetch: eventQuery.refetch,
    tagForm,
    supportsTraps,
  });

  // نافذة التأكيد المفتوحة: null | "saveEdit" | "saveAll" | "cancelEdit" | "stopRound" | "reset" | "edit"
  const [confirmation, setConfirmation] = useState(null);
  const [rebuildOpen, setRebuildOpen] = useState(false);

  let content;

  if (!eventId) {
    content = <p>{t("customization.pickRound")}</p>;
  } else if (!accessToken) {
    content = <p>{t("customization.pleaseLogin")}</p>;
  } else if (eventQuery.isPending) {
    content = <LogoLoader label={t("customization.loading")} />;
  } else if (eventQuery.isError) {
    content = (
      <div role="alert">
        <p>{eventQuery.error.message}</p>

        <Button onClick={() => eventQuery.refetch()}>
          {t("common.tryAgainOther")}
        </Button>
      </div>
    );
  }

  if (content) {
    return (
      <div className="customization-view">
        <AppNavbar />

        <div className="customization-empty">{content}</div>
      </div>
    );
  }

  const { selectedTag } = tagForm;

  const can = getPermissions({
    event,
    selectedTag,
    isEditing: saving.isEditing,
    hasChanges: tagForm.hasChanges,
    freezeIsValid: tagForm.freezeIsValid,
    isPreparingImage: tagForm.isPreparingImage,
    isSaving: saving.isSaving || generation.isPending,
    isStarting: round.isStarting,
    isFetching: eventQuery.isFetching,
    isMaintaining: maintenance.isBusy,
  });

  /*
    زر «حفظ» يرسل القطعة الحالية:
      المسودة       مباشرة، بدون حد
      وضع التعديل   نافذة تأكيد أول، لأنه ينخصم تعديل من التعديلات المتاحة
  */
  function pressSave() {
    if (!can.canSave || can.busy) return;

    if (saving.isEditing) {
      setConfirmation("saveEdit");
    } else {
      saving.saveTag({ allowed: true });
    }
  }

  // «حفظ كل القطع»: نافذة تأكيد أول، لأن القطع الفاضية بتنحفظ فاضية
  function requestSaveAll() {
    if (!can.canSaveAll) return;

    setConfirmation("saveAll");
  }

  function changeRoundStatus() {
    if (!can.canChangeRoundStatus) return;

    round.changeStatus(can.isLive ? "paused" : "live");
  }

  // الجولة الشغّالة تحتاج تأكيدًا قبل الإيقاف؛ البدء مباشر
  function toggleRound() {
    if (!can.canChangeRoundStatus) return;

    if (can.isLive) {
      setConfirmation("stopRound");
    } else {
      changeRoundStatus();
    }
  }

  function requestEdit() {
    if (!can.canRequestEdit) return;

    setConfirmation("edit");
  }

  function requestReset() {
    if (!can.canMaintainRound) return;

    setConfirmation("reset");
  }

  function requestRebuild() {
    if (!can.canRebuild) return;

    setRebuildOpen(true);
  }

  function confirmAction() {
    const action = confirmation;
    setConfirmation(null);

    if (action === "saveEdit") {
      saving.saveTag({ allowed: can.canSave && !can.busy });
    } else if (action === "saveAll") {
      saving.saveAllTags({ allowed: can.canSaveAll });
    } else if (action === "cancelEdit") {
      if (!can.busy) saving.cancelEditing();
    } else if (action === "stopRound") {
      changeRoundStatus();
    } else if (action === "reset") {
      if (can.canMaintainRound) maintenance.reset();
    } else if (action === "edit") {
      saving.startEditing({
        allowed:
          can.canStartEditing &&
          !saving.isEditing &&
          !saving.isSaving &&
          !round.isStarting &&
          !tagForm.isPreparingImage,
      });
    }
  }

  function cancelEditing() {
    if (can.busy) return;

    // الإلغاء يمسح تعديل القطعة الحالية، فنسأل أول (نافذة تأكيد) لو فيه شي بيروح
    if (tagForm.hasChanges) {
      setConfirmation("cancelEdit");
      return;
    }

    saving.cancelEditing();
  }

  function selectTag(tag) {
    if (can.busy) return;
    if (tag.tag_id === selectedTag?.tag_id) return;

    if (tagForm.hasChanges) {
      const shouldDiscard = window.confirm(t("customization.discardConfirm"));

      if (!shouldDiscard) return;
    }

    tagForm.selectTag(tag.tag_id);
  }

  return (
    <div className="customization-view">
      <AppNavbar />

      {(saving.saveSuccess || maintenance.success) && (
        <div className="customization-toast" role="status">
          <span>{saving.saveSuccess || maintenance.success}</span>
        </div>
      )}

      <CustomizationConfirm
        action={confirmation}
        editsRemaining={event.edits_remaining}
        mode={event.mode}
        emptyCount={tags.length - can.configuredCount}
        onConfirm={confirmAction}
        onCancel={() => setConfirmation(null)}
      />

      <RebuildDialog
        open={rebuildOpen}
        maxEdits={event.max_edits}
        isSubmitting={maintenance.isRebuilding}
        serverError={maintenance.rebuildError}
        onClearServerError={maintenance.clearRebuildError}
        onSubmit={maintenance.rebuild}
        onClose={() => setRebuildOpen(false)}
      />

      <div className="customization-space">
        <EventNameEditor title={event.title} rename={rename} />

        {event.status === "draft" && (
          <AIEventSection
            key={eventId}
            tags={tags}
            generate={(brief, onProgress) => generation.mutateAsync({ eventId, accessToken, brief, onProgress })}
            mode={event.mode}
            pending={generation.isPending}
            disabled={can.busy || tagForm.hasChanges}
            hasUnsavedChanges={tagForm.hasChanges}
            onRate={(feedbackToken, helpful) => submitAiFeedback(eventId, feedbackToken, helpful)}
          />
        )}

        <TagEditor
          eventId={eventId}
          tag={selectedTag}
          editsRemaining={event.edits_remaining}
          maxEdits={event.max_edits}
          form={tagForm.form}
          onHintChange={tagForm.setHint}
          onImageChange={tagForm.setImage}
          onImageBusyChange={tagForm.setIsPreparingImage}
          onTrapChange={tagForm.setTrap}
          onFreezeSecondsChange={tagForm.setFreezeSeconds}
          supportsTraps={supportsTraps}
          fieldsDisabled={can.busy || !can.canCustomize}
          busy={can.busy}
          isSaving={saving.isSaving}
          isEditing={saving.isEditing}
          canSave={can.canSave}
          saveError={saving.saveError}
          onSave={pressSave}
          onCancelEditing={cancelEditing}
        />

        <TagSelector
          tags={tags}
          selectedTagId={selectedTag.tag_id}
          configuredCount={can.configuredCount}
          canCustomize={can.canCustomize}
          supportsTraps={supportsTraps}
          disabled={can.busy}
          onSelect={selectTag}
        >
          <RoundSettings
            status={event.status}
            isLive={can.isLive}
            isStarting={round.isStarting}
            canChangeRoundStatus={can.canChangeRoundStatus}
            canRequestEdit={can.canRequestEdit}
            canMaintainRound={can.canMaintainRound}
            canRebuild={can.canRebuild}
            hasEditsLeft={event.edits_remaining > 0}
            isResetting={maintenance.isResetting}
            allTagsReady={can.allTagsReady}
            canSaveAll={can.canSaveAll}
            startError={round.startError}
            resetError={maintenance.resetError}
            onToggleRound={toggleRound}
            onRequestSaveAll={requestSaveAll}
            onRequestEdit={requestEdit}
            onRequestRebuild={requestRebuild}
            onRequestReset={requestReset}
          />
        </TagSelector>
      </div>
    </div>
  );
}
