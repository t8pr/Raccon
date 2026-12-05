import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Bomb, Dice5, Snowflake } from "lucide-react";
import { avatarImages } from "../../../../shared/constants/avatarImages";
import { DEMO_LEADERBOARD, SECTION_IDS, SHOW_CHARACTERS, TEAM } from "../../landingContent";
import useReveal from "../../hooks/useReveal";
import SectionHeader from "../SectionHeader/SectionHeader";
import TrapScanHero from "./TrapScanHero";
import "./Features.css";

/*
  Figma: Features — مسار متعرّج بـ 4 محطات مرقّمة (01–04).
  كل محطة: نص في جهة، وبطاقة تفاعلية في الجهة الثانية، وتتبادل الجهات.
*/
export default function Features() {
  const { t } = useTranslation();
  const ref = useReveal();
  // الشخصية المختارة في محطة 02 هي "أنت" في لوحة الصدارة (محطة 03)، مثل نسخة أسامة
  const [picked, setPicked] = useState("dehem");

  const stops = [
    { key: "traps", visual: <TrapsCard /> },
    SHOW_CHARACTERS && { key: "characters", visual: <CharactersCard picked={picked} onPick={setPicked} />, hint: true },
    { key: "leaderboard", visual: <DemoLeaderboard you={picked} /> },
    { key: "occasions", visual: <OccasionsCard /> },
  ].filter(Boolean);

  return (
    <section className="features landing-section" id={SECTION_IDS.forWho} aria-labelledby="features-title">
      <div className="landing-section__inner reveal" ref={ref}>
        <SectionHeader id="features-title" pill chip={t("landing.features.chip")} title={t("landing.features.title")} />

        <ol className="rail">
          {stops.map((stop, index) => (
            <li key={stop.key} className={`rail__stop rail__stop--${index % 2 ? "even" : "odd"}`}>
              <span className="rail__number" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="rail__text">
                <p className="rail__chip">{t(`landing.features.${stop.key}.chip`)}</p>
                <h3 className="rail__title">{t(`landing.features.${stop.key}.title`)}</h3>
                <p className="rail__desc">{t(`landing.features.${stop.key}.text`)}</p>
                {stop.hint && <p className="rail__hint">{t(`landing.features.${stop.key}.hint`)}</p>}
              </div>
              <div className="rail__visual">{stop.visual}</div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const TRAPS = [
  { key: "freeze", Icon: Snowflake },
  { key: "boom", Icon: Bomb },
  { key: "choose", Icon: Dice5 },
];

// الفخاخ: 3 تبويبات، التبويب المختار يعرض أعلى شاشة المسح للفخ (TrapScanHero) ووصفه
function TrapsCard() {
  const { t } = useTranslation();
  const [active, setActive] = useState("boom");

  return (
    <div className="feature-card">
      <div className="traps__tabs" role="tablist" aria-label={t("landing.features.traps.title")}>
        {TRAPS.map(({ key, Icon }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={active === key}
            className={`traps__tab${active === key ? " is-active" : ""}`}
            onClick={() => setActive(key)}
          >
            <Icon size={14} aria-hidden="true" />
            <span className="traps__tab-full">{t(`landing.features.traps.${key}`)}</span>
            <span className="traps__tab-short">{t(`landing.features.traps.${key}Short`)}</span>
          </button>
        ))}
      </div>
      <div className="traps__panel" role="tabpanel" key={active}>
        <TrapScanHero type={active} />
        <p className="traps__name">{t(`landing.features.traps.${active}Label`)}</p>
        <p className="traps__text">{t(`landing.features.traps.${active}Text`)}</p>
      </div>
    </div>
  );
}

// الشخصيات: 4 مربعات، الضغط يختار شخصيتك (تظهر "أنت" في لوحة الصدارة)
function CharactersCard({ picked, onPick }) {
  const { t } = useTranslation();
  const order = ["dehem", "mento", "sakhr", "ghamda"];

  return (
    <div className="characters" role="radiogroup" aria-label={t("landing.features.characters.title")}>
      {order.map((key) => {
        const member = TEAM.find((m) => m.character === key);
        return (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={picked === key}
            className={`characters__tile${picked === key ? " is-picked" : ""}`}
            onClick={() => onPick(key)}
          >
            <span className="characters__avatar">
              <img src={avatarImages[member.avatarId]} alt="" />
            </span>
            {t(`landing.team.characters.${key}`)}
          </button>
        );
      })}
    </div>
  );
}

// لوحة صدارة للعرض: "+1" يزيد نقاط شخصيتك ويعيد الترتيب، والصف ينبض
const START_SCORES = Object.fromEntries(DEMO_LEADERBOARD.map((row) => [row.nameKey, row.points]));
const AVATAR = Object.fromEntries(DEMO_LEADERBOARD.map((row) => [row.nameKey, row.avatarId]));

function DemoLeaderboard({ you }) {
  const { t } = useTranslation();
  const [scores, setScores] = useState(START_SCORES);
  const [pulse, setPulse] = useState(0);

  const rows = Object.entries(scores)
    .map(([nameKey, points]) => ({ nameKey, points }))
    .sort((a, b) => b.points - a.points);

  function scan() {
    setScores((current) => ({ ...current, [you]: current[you] + 1 }));
    setPulse((n) => n + 1);
  }

  return (
    <div className="feature-card board">
      <div className="board__head">
        <p className="board__title">
          <span className="board__live" aria-hidden="true" />
          {t("landing.features.leaderboard.cardTitle")}
        </p>
        <button type="button" className="board__try" onClick={scan}>
          {t("landing.features.leaderboard.try")}
        </button>
      </div>
      <ol className="board__rows" aria-live="polite">
        {rows.map((row, index) => {
          const isYou = row.nameKey === you;
          return (
            <li
              key={isYou ? `${row.nameKey}-${pulse}` : row.nameKey}
              className={[index === 0 ? "is-first" : "", isYou ? "is-you" : "", isYou && pulse ? "is-pulsing" : ""].join(" ").trim() || undefined}
            >
              <span className="board__rank" dir="ltr">#{index + 1}</span>
              {SHOW_CHARACTERS && <img src={avatarImages[AVATAR[row.nameKey]]} alt="" />}
              <span className="board__name">{t(`landing.team.characters.${row.nameKey}`)}</span>
              {isYou && <span className="board__you">{t("landing.features.leaderboard.you")}</span>}
              <span className="board__points" dir="ltr">{row.points}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

// لكل جمعة: 4 بطاقات صغيرة
function OccasionsCard() {
  const { t } = useTranslation();
  const items = t("landing.features.occasions.items", { returnObjects: true });

  return (
    <ul className="occasions">
      {Array.isArray(items) &&
        items.map((item) => (
          <li key={item.title}>
            <strong>{item.title}</strong>
            <span>{item.text}</span>
          </li>
        ))}
    </ul>
  );
}
