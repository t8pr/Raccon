// ملخص الرئيسية للمستخدم: دوال خالصة تشتغل على رد GET /events.

// حالات الجولة من الخادم: "live" | "draft" | "paused"
export function countByStatus(events) {
  const counts = { live: 0, draft: 0, paused: 0 };

  for (const event of events) {
    if (event.status in counts) counts[event.status] += 1;
  }

  return counts;
}

// الخطوة الجاية في البطل (hero):
//   "start"  ما عنده تجارب → يروح للحزم
//   "draft"  عنده مسودة → يكمّل تخصيصها
//   "ready"  كل تجاربه جاهزة → يروح لتجاربي
export function getNextStep(events) {
  if (events.length === 0) return { kind: "start", to: "/store" };

  const draft = events.find((event) => event.status === "draft");
  if (draft) {
    return {
      kind: "draft",
      to: `/customization/${encodeURIComponent(draft.id)}`,
      event: draft,
    };
  }

  return { kind: "ready", to: "/packages" };
}
