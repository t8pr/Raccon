import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import CustomizationConfirm from "./CustomizationConfirm";

const renderConfirm = (action, editsRemaining = 3, mode = "seq") =>
  render(
    <CustomizationConfirm
      action={action}
      editsRemaining={editsRemaining}
      mode={mode}
      onConfirm={() => {}}
      onCancel={() => {}}
    />,
  );

test("حفظ القطعة في وضع التعديل: ينبّه إنه بينحسب تعديل", () => {
  renderConfirm("saveEdit", 2);

  const dialog = screen.getByRole("dialog", { name: "حفظ التعديلات" });
  expect(dialog).toHaveTextContent(
    "بينحسب عليك تعديل من التعديلات المتاحة (2)",
  );
});

test("«تعديل الباقة»: قطعة وحدة وعدد التعديلات", () => {
  renderConfirm("edit", 3);

  const dialog = screen.getByRole("dialog", { name: "تعديل التجربة" });
  expect(dialog).toHaveTextContent("تقدر تعدّل قطعة وحدة");
  expect(dialog).toHaveTextContent("3");
});

test("«تعديل الباقة» في الصيد المفتوح: ينبّه إن الجولة تنعاد الحين", () => {
  renderConfirm("edit", 2, "open");

  const dialog = screen.getByRole("dialog", { name: "تعديل التجربة" });
  expect(dialog).toHaveTextContent("التعديل يعيد ضبط الجولة الحين");
  expect(dialog).toHaveTextContent("عدد التعديلات المتاحة: 2");
});

test("«إعادة ضبط الجولة»: يمسح التقدّم والقطع تبقى", () => {
  renderConfirm("reset");

  const dialog = screen.getByRole("dialog", { name: "إعادة ضبط الجولة" });
  expect(dialog).toHaveTextContent("بينمسح تقدّم كل اللاعبين ونقاطهم");
  expect(dialog).toHaveTextContent("القطع وتعديلاتك المتبقية تبقى");
});

test("مغلقة لما action = null", () => {
  renderConfirm(null);

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});
