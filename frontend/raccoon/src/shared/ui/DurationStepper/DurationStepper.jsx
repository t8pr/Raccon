import { useId } from "react";
import { Minus, Plus } from "lucide-react";
import {
  FREEZE_MIN_SECONDS,
  FREEZE_MAX_SECONDS,
} from "../../utils/trapRules";
import styles from "./DurationStepper.module.css";
import { useTranslation } from "react-i18next";

// عدّاد مدة التجميد: يختار المستخدم أي عدد ثوانٍ يبيه بالزرين أو بالكتابة.
// مستخدم في مكانين: TrapField (المالك) و TrapPicker (اللاعب).
// value قد تكون رقمًا أو نصًا أثناء الكتابة، والأب هو من يحتفظ بها.
export default function DurationStepper({
  value,
  onChange,
  disabled = false,
  min = FREEZE_MIN_SECONDS,
  max = FREEZE_MAX_SECONDS,
  labelPrefix = "common.freeze",
  showUnit = true,
  size = "md", // "md" لصفحة التخصيص · "lg" لشاشة اللاعب على الجوال
  describedBy,
}) {
  const { t } = useTranslation();
  const errorId = useId();
  const number = Number(value);
  const valid = Number.isSafeInteger(number) && number >= min && number <= max;

  function step(amount) {
    const current = valid ? number : min;
    onChange(Math.min(max, Math.max(min, current + amount)));
  }

  const describedByIds = [describedBy, valid ? null : errorId]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={`${styles.root} ${styles[size]}`}>
      <div className={styles.row}>
        {/* dir="ltr" حتى يبقى الناقص يسار والزائد يمين مثل أي عدّاد أرقام */}
        <div className={styles.stepper} dir="ltr">
          <button
            type="button"
            className={styles.button}
            aria-label={t(`${labelPrefix}.decrease`)}
            disabled={disabled || (valid && number <= min)}
            onClick={() => step(-1)}
          >
            <Minus size={18} aria-hidden="true" />
          </button>

          <input
            className={styles.input}
            type="number"
            inputMode="numeric"
            min={min}
            max={max}
            step="1"
            value={value ?? ""}
            disabled={disabled}
            onChange={(event) => onChange(event.target.value)}
            aria-label={t(`${labelPrefix}.inputLabel`)}
            aria-invalid={!valid}
            aria-describedby={describedByIds || undefined}
          />

          <button
            type="button"
            className={styles.button}
            aria-label={t(`${labelPrefix}.increase`)}
            disabled={disabled || (valid && number >= max)}
            onClick={() => step(1)}
          >
            <Plus size={18} aria-hidden="true" />
          </button>
        </div>

        {showUnit && (
          <span className={styles.unit}>{t(`${labelPrefix}.unit`)}</span>
        )}
      </div>

      {!valid && (
        <p id={errorId} role="alert" className={styles.error}>
          {t(`${labelPrefix}.rangeError`, {
            min,
            max,
          })}
        </p>
      )}
    </div>
  );
}
