import { useTranslation } from "react-i18next";
import { avatarImages } from "../../../../shared/constants/avatarImages";
import { SECTION_IDS, SHOW_CHARACTERS, TEAM } from "../../landingContent";
import useReveal from "../../hooks/useReveal";
import SectionHeader from "../SectionHeader/SectionHeader";
import "./Team.css";

// Figma: Team — 4 بطاقات: نص علوي ملوّن فيه الشخصية، وتحت الاسم والدور وأزرار GitHub / LinkedIn
export default function Team() {
  const { t } = useTranslation();
  const ref = useReveal();

  return (
    <section className="team landing-section" id={SECTION_IDS.team} aria-labelledby="team-title">
      <div className="landing-section__inner reveal" ref={ref}>
        <SectionHeader id="team-title" pill chip={t("landing.team.chip")} title={t("landing.team.title")} text={t("landing.team.text")} />

        <ul className="team__grid">
          {TEAM.map((member, index) => {
            const name = t(`landing.team.members.${member.key}.name`);
            return (
              <li key={member.key} className={`team__card${index % 2 ? " team__card--soft" : ""}`}>
                <div className="team__top">
                  {SHOW_CHARACTERS && <span className="team__tag">{t(`landing.team.characters.${member.character}`)}</span>}
                  <span className="team__avatar">
                    {SHOW_CHARACTERS ? <img src={avatarImages[member.avatarId]} alt="" /> : <span aria-hidden="true">{name.charAt(0)}</span>}
                  </span>
                </div>
                <div className="team__body">
                  <h3 className="team__name">{name}</h3>
                  <p className="team__role">{t(`landing.team.members.${member.key}.role`)}</p>
                  <div className="team__links">
                    {member.github && (
                      <a href={member.github} target="_blank" rel="noopener noreferrer" aria-label={`GitHub · ${name}`}>
                        GitHub
                      </a>
                    )}
                    {member.linkedin && (
                      <a href={member.linkedin} target="_blank" rel="noopener noreferrer" aria-label={`LinkedIn · ${name}`}>
                        LinkedIn
                      </a>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
