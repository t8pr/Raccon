import { useState } from "react";
import Button from "../../../shared/ui/Button/Button";

export default function AiHuntSection() {
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [huntIdea, setHuntIdea] = useState("");
  const [difficulty, setDifficulty] = useState("medium");
  const [clueLanguage, setClueLanguage] = useState("ar");

  return (
    <div className="ai-section">
      <div className="ai-banner">
        <div>
          <h2>اصنع التجربة بالذكاء الاصطناعي</h2>
          <p>قل له فكرتك ووين بتخبّي القطع، ويكتب لك ألغاز على مقاسها.</p>
          <div className="ai-banner__actions">
            <Button
              variant={isAiOpen ? "secondary" : "accent"}
              aria-expanded={isAiOpen}
              onClick={() => setIsAiOpen((open) => !open)}
            >
              {isAiOpen ? "إخفاء" : "ابدأ"}
            </Button>
          </div>
        </div>
      </div>
      {isAiOpen && (
        <div className="ai-setup">
          <div className="ai-idea-field">
            <label htmlFor="hunt-idea">فكرة التجربة (اختياري)</label>
            <input
              type="text"
              id="hunt-idea"
              dir="auto"
              value={huntIdea}
              onChange={(event) => setHuntIdea(event.target.value)}
              placeholder="مثال: رحلة فضائية للعثور على قطع مفقودة"
            />
          </div>
          <fieldset className="ai-options">
            <legend>الصعوبة</legend>
            <label>
              <input
                type="radio"
                name="hunt-difficulty"
                value="easy"
                checked={difficulty === "easy"}
                onChange={() => setDifficulty("easy")}
              />
              سهل
            </label>
            <label>
              <input
                type="radio"
                name="hunt-difficulty"
                value="medium"
                checked={difficulty === "medium"}
                onChange={() => setDifficulty("medium")}
              />
              متوسط
            </label>
            <label>
              <input
                type="radio"
                name="hunt-difficulty"
                value="hard"
                checked={difficulty === "hard"}
                onChange={() => setDifficulty("hard")}
              />
              صعب
            </label>
          </fieldset>
          <fieldset className="ai-options">
            <legend>اللغة</legend>
            <label>
              <input
                type="radio"
                name="clue-language"
                value="ar"
                checked={clueLanguage === "ar"}
                onChange={() => setClueLanguage("ar")}
              />
              العربية
            </label>
            <label>
              <input
                type="radio"
                name="clue-language"
                value="en"
                checked={clueLanguage === "en"}
                onChange={() => setClueLanguage("en")}
              />
              الأنجليزية
            </label>
          </fieldset>
        </div>
      )}
    </div>
  );
}
