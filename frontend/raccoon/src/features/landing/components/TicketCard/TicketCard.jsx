import "./TicketCard.css";

/*
  بطاقة على شكل تذكرة: فتحتين نص دائرة على الجانبين + خط متقطع.
  stub = الجزء العلوي (رقم الخطوة أو العنوان)، children = الجسم.
  الغلاف الخارجي يرسم الظل، والداخلي يقص الفتحات (لو حطيناهم بنفس العنصر الـ mask يقص الظل).
*/
export default function TicketCard({ stub, children, tone = "light", as: Tag = "article", className = "" }) {
  return (
    <Tag className={`ticket ticket--${tone} ${className}`.trim()}>
      <div className="ticket__shape">
        {stub && <div className="ticket__stub">{stub}</div>}
        <div className="ticket__body">{children}</div>
      </div>
    </Tag>
  );
}
