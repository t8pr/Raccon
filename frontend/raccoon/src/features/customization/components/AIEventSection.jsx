import { useState } from "react";
import { useTranslation } from "react-i18next";
import Button from "../../../shared/ui/Button/Button";
import ConfirmDialog from "../../../shared/ui/ConfirmDialog/ConfirmDialog";
import DurationStepper from "../../../shared/ui/DurationStepper/DurationStepper";
import { ThumbsUp, ThumbsDown } from "lucide-react";

const playerOptions = ["family", "kids", "friends", "coworkers"];
const hidingOptions = ["known", "unknown"];
const AI_GENERATION_ART_URL = `${process.env.PUBLIC_URL ?? ""}/animations/raccon-ai-floating.svg`;

export default function AIEventSection({ tags, generate, mode, pending, disabled, hasUnsavedChanges, onRate }) {
  const { t } = useTranslation();
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [eventIdea, setEventIdea] = useState("");
  const [difficulty, setDifficulty] = useState("medium");
  const [clueLanguage, setClueLanguage] = useState("ar");
  const [playerTypes, setPlayerTypes] = useState(["family"]);
  const [participantCount, setParticipantCount] = useState(4);
  const [hidingMode, setHidingMode] = useState("unknown");
  const [hidingPlaces, setHidingPlaces] = useState({});
  const [confirmationBrief, setConfirmationBrief] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [progress, setProgress] = useState(null);
  const [feedbackToken, setFeedbackToken] = useState(null);
  const [selectedVote, setSelectedVote] = useState(null);
  const filledPlaces = tags.filter(({ tag_id }) => hidingPlaces[tag_id]?.trim()).length;
  const count = Number(participantCount);
  const canGenerate = !disabled && tags.length > 0 && Number.isInteger(count) && count >= 1 && count <= 100;

  async function submit(brief, confirmed = false) {
    setFeedback(null);

    try {
      const result = await generate(
        { ...brief, confirm_overwrite: confirmed },
        (event) => {
          if (event.type === "started") {
            setProgress({ done: 0, total: event.total });
          } else if (event.type === "tag_generated") {
            setProgress((current) => ({ ...current, done: current.done + 1 }));
          }
        },
      );

      setFeedbackToken(result.feedback_token ?? null);
      setFeedback("generated");
    } catch (error) {
      if (!confirmed && error.detail?.code === "overwrite_confirmation_required") {
        setConfirmationBrief(brief);
        return;
      }
      setFeedback(error.status === 429 ? "rateLimited" : "generateFailed");
    } finally {
      setProgress(null);
    }
  }

  function requestGeneration() {
    if (!canGenerate) return;
    const places = hidingMode === "known"
      ? tags.flatMap(({ tag_id, sequence_num }) => {
        const place = hidingPlaces[tag_id]?.trim();
        return place ? [[sequence_num, place]] : [];
      })
      : [];
    const include_traps = mode === "open" ? true : false;
    const brief = {
      theme: eventIdea.trim(),
      difficulty,
      language: clueLanguage.toUpperCase(),
      expected_players: count,
      player_types: playerTypes,
      hiding_places: Object.fromEntries(places),
      include_traps: include_traps
    };
    setFeedback(null);
    if (tags.some((tag) => tag.is_configured)) {
      setConfirmationBrief(brief);
    } else {
      void submit(brief);
    }
  }

  function changePlayerType(value, checked) {
    setPlayerTypes((selected) =>
      checked ? [...selected, value] : selected.filter((type) => type !== value),
    );
  }

  function GenerationRating({ pending, onRate }) {
    const { t } = useTranslation();
    const [status, setStatus] = useState("idle");
    const disabled = pending || status === "sending" || status === "saved";

    async function rate(helpful) {
      setStatus("sending");

      try {
        await onRate(helpful);
        setSelectedVote(helpful);
        setStatus("saved");
      } catch {
        setStatus("error");
      }
    }

    return (
      <div className="ai-rating">
        <p className="ai-rating__question">
          {t("customization.aiEvent.rating.question")}
        </p>

        <div className="ai-rating__actions">
          <Button
            variant={selectedVote === true ? "accent" : "secondary"}
            className="ai-rating__button"
            aria-pressed={selectedVote === true}
            disabled={disabled}
            onClick={() => rate(true)}
          >
            <span className="ai-rating__choice">
              <ThumbsUp size={17} aria-hidden="true" />
              {t("customization.aiEvent.rating.helpful")}
            </span>
          </Button>

          <Button
            variant={selectedVote === false ? "accent" : "secondary"}
            className="ai-rating__button"
            aria-pressed={selectedVote === false}
            disabled={disabled}
            onClick={() => rate(false)}
          >
            <span className="ai-rating__choice">
              <ThumbsDown size={17} aria-hidden="true" />
              {t("customization.aiEvent.rating.unhelpful")}
            </span>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="ai-section">
      <div className="ai-banner">
        <img className="ai-banner__art" src={AI_GENERATION_ART_URL} alt="" width="1332" height="666" />
        <div>
          <h2>{t("customization.aiEvent.title")}</h2>
          <p>{t("customization.aiEvent.description")}</p>
          <div className="ai-banner__actions">
            <Button
              variant={isAiOpen ? "secondary" : "accent"}
              aria-expanded={isAiOpen}
              onClick={() => setIsAiOpen((open) => !open)}
            >
              {t(isAiOpen ? "customization.aiEvent.hide" : "customization.aiEvent.start")}
            </Button>
          </div>
        </div>
      </div>
      {isAiOpen && (
        <div className="ai-setup">
          <div className="ai-config-grid">
            <div className="ai-config-column">
              <div className="ai-idea-field">
                <label htmlFor="ai-event-idea">{t("customization.aiEvent.ideaLabel")}</label>
                <input
                  type="text"
                  id="ai-event-idea"
                  maxLength={500}
                  dir="auto"
                  value={eventIdea}
                  onChange={(event) => setEventIdea(event.target.value)}
                  placeholder={t("customization.aiEvent.ideaPlaceholder")}
                />
              </div>
              <fieldset className="ai-options">
                <legend>{t("customization.aiEvent.playersLabel")}</legend>
                {playerOptions.map((value) => (
                  <label key={value}>
                    <input
                      type="checkbox"
                      name="players-type"
                      value={value}
                      checked={playerTypes.includes(value)}
                      onChange={(event) => changePlayerType(value, event.target.checked)}
                    />
                    {t(`customization.aiEvent.players.${value}`)}
                  </label>
                ))}
              </fieldset>
              <fieldset className="ai-options">
                <legend>{t("customization.participants.inputLabel")}</legend>
                <DurationStepper
                  value={participantCount}
                  onChange={setParticipantCount}
                  min={1}
                  max={100}
                  labelPrefix="customization.participants"
                  showUnit={false}
                />
              </fieldset>
            </div>
            <div className="ai-config-column">
              <fieldset className="difficulty">
                <legend>{t("customization.aiEvent.difficultyLabel")}</legend>

                <div className="difficulty__options">
                  {["easy", "medium", "hard"].map((value) => (
                    <label className="difficulty__option" key={value}>
                      <input
                        type="radio"
                        name="ai-event-difficulty"
                        value={value}
                        checked={difficulty === value}
                        onChange={(event) => setDifficulty(event.target.value)}
                      />
                      <span>{t(`customization.aiEvent.difficulty.${value}`)}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <fieldset className="difficulty">
                <legend>{t("customization.aiEvent.languageLabel")}</legend>

                <div className="difficulty__options difficulty__options--two">
                  {["ar", "en"].map((value) => (
                    <label className="difficulty__option" key={value}>
                      <input
                        type="radio"
                        name="ai-event-clue-language"
                        value={value}
                        checked={clueLanguage === value}
                        onChange={(event) => setClueLanguage(event.target.value)}
                      />
                      <span>{t(`customization.aiEvent.languages.${value}`)}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          </div>
          <fieldset className="ai-hiding">
            <legend>{t("customization.aiEvent.hidingLabel")}</legend>
            <p className="ai-hiding__intro">{t("customization.aiEvent.hidingIntro")}</p>
            <div className="ai-hiding__grid">
              {hidingOptions.map((value) => (
                <label className="ai-hiding__option" key={value}>
                  <input
                    type="radio"
                    name="ai-event-hiding-mode"
                    value={value}
                    checked={hidingMode === value}
                    onChange={() => setHidingMode(value)}
                  />
                  <span className="ai-hiding__title">
                    {hidingMode === value && <span aria-hidden="true">✓ </span>}
                    {t(`customization.aiEvent.hiding.${value}.title`)}
                  </span>
                  <span className="ai-hiding__description">
                    {t(`customization.aiEvent.hiding.${value}.description`)}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          {hidingMode === "known" && (
            <section className="ai-locations" aria-labelledby="ai-locations-title">
              <div className="ai-locations__header">
                <h3 id="ai-locations-title">{t("customization.aiEvent.locations.title")}</h3>
                <span className="ai-locations__count">
                  {t("customization.aiEvent.locations.progress", { filled: filledPlaces, total: tags.length })}
                </span>
              </div>
              {mode === "seq" && <p>{t("customization.aiEvent.locations.instructions")}</p>}
              <div className="ai-locations__fields">
                {[...tags].sort((first, second) => first.sequence_num - second.sequence_num).map(({ tag_id, sequence_num }) => (
                  <label className="ai-locations__row" key={tag_id}>
                    <span
                      aria-hidden="true"
                      className={hidingPlaces[tag_id]?.trim() ? "ai-locations__number is-filled" : "ai-locations__number"}
                    >
                      {String(sequence_num).padStart(2, "0")}
                    </span>
                    <input
                      type="text"
                      maxLength={255}
                      dir="auto"
                      aria-label={t("customization.aiEvent.locations.inputLabel", { number: sequence_num })}
                      placeholder={t("customization.aiEvent.locations.placeholder")}
                      value={hidingPlaces[tag_id] ?? ""}
                      onChange={(event) => {
                        const place = event.target.value;
                        setHidingPlaces((previous) => ({ ...previous, [tag_id]: place }));
                      }}
                    />
                  </label>
                ))}
              </div>
              <p>{t("customization.aiEvent.locations.help")}</p>
            </section>
          )}
          <div className="ai-generate">
            <Button
              type="button"
              variant="accent"
              loading={pending}
              disabled={!canGenerate}
              onClick={requestGeneration}
            >
              {t("customization.aiEvent.generate")}
            </Button>
            {hasUnsavedChanges && <p>{t("customization.aiEvent.saveBeforeGenerate")}</p>}
            {feedback && (
              <p
                className={feedback === "generated" ? "ai-generate__success" : "ai-generate__error"}
                role={feedback === "generated" ? "status" : "alert"}
              >
                {t(`customization.aiEvent.${feedback}`)}
              </p>
            )}
          </div>
          {pending && progress && (
            <div>
              <progress
                aria-label={t("customization.aiEvent.progressLabel")}
                value={progress.done}
                max={progress.total}
              />
              <p role="status">
                {progress.done === progress.total
                  ? t("customization.aiEvent.savingClues")
                  : t("customization.aiEvent.cluesGenerated", progress)}
              </p>
            </div>
          )}
          {confirmationBrief && (
            <ConfirmDialog
              open
              title={t("customization.aiEvent.overwriteTitle")}
              description={t("customization.aiEvent.overwriteDescription")}
              onCancel={() => setConfirmationBrief(null)}
              onConfirm={() => {
                if (!canGenerate) return;
                setConfirmationBrief(null);
                void submit(confirmationBrief, true);
              }}
            />
          )}
          {feedbackToken && (
          <GenerationRating
            key={feedbackToken}
            pending={pending}
            onRate={(helpful) => onRate(feedbackToken, helpful)}
          />
        )}
        </div>
      )}
    </div>
  );
}
