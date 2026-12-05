import "./SectionHeader.css";

// رأس كل قسم: الشريحة الصغيرة + العنوان + نص اختياري. في المنتصف دايمًا.
// pill = الشريحة بخلفية لافندر (أقسام المزايا والفريق والأسئلة في Figma)
export default function SectionHeader({ chip, title, text, id, tone = "light", pill = false }) {
  return (
    <header className={`section-header section-header--${tone}${pill ? " section-header--pill" : ""}`}>
      {chip && <p className="section-header__chip">{chip}</p>}
      <h2 className="section-header__title" id={id}>
        {title}
      </h2>
      {text && <p className="section-header__text">{text}</p>}
    </header>
  );
}
