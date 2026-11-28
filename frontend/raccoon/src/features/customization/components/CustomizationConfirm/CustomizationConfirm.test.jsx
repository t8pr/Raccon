import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import CustomizationConfirm from "./CustomizationConfirm";

const renderConfirm = (action, editsRemaining = 3) =>
  render(
    <CustomizationConfirm
      action={action}
      editsRemaining={editsRemaining}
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

  const dialog = screen.getByRole("dialog", { name: "تعديل الباقة" });
  expect(dialog).toHaveTextContent("تقدر تعدّل قطعة وحدة");
  expect(dialog).toHaveTextContent("3");
});

test("مغلقة لما action = null", () => {
  renderConfirm(null);

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});
