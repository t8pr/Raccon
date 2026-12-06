import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";

import { server } from "../../../test/server";
import { API } from "../../../test/handlers";
import { adminUser, makeEvent } from "../../../test/fixtures";
import { renderWithProviders } from "../../../test/renderWithProviders";
import HomePage from "../HomePage";

const hrefOf = (name) => screen.getByRole("link", { name }).getAttribute("href");

const events = [
  makeEvent({ id: "e1", title: "مكتب", mode: "seq", status: "live", tags_count: 10 }),
  makeEvent({ id: "e2", title: "حديقة", mode: "open", status: "draft", tags_count: 6 }),
  makeEvent({ id: "e3", title: "مدرسة", mode: "seq", status: "paused", tags_count: 6 }),
  makeEvent({ id: "e4", title: "بحر", mode: "open", status: "live", tags_count: 15 }),
  makeEvent({ id: "e5", title: "مخيم", mode: "seq", status: "live", tags_count: 21 }),
];

const mockEvents = (body) =>
  server.use(http.get(`${API}/events`, () => HttpResponse.json(body)));

test("المستخدم: الترحيب والمسودة الجاية، وأول تجربتين مع عدد كل حالة", async () => {
  mockEvents(events);
  renderWithProviders(<HomePage />, { route: "/home" });

  expect(await screen.findByRole("heading", { level: 1, name: "حياك الله يا عبدالرحمن" })).toBeInTheDocument();
  expect(await screen.findByText("كمّل تخصيص (حديقة) وتصير جاهزة للعب.")).toBeInTheDocument();
  expect(hrefOf("كمّل التخصيص")).toBe("/customization/e2");

  const experiences = screen.getByRole("region", { name: "التجارب" });
  expect(within(experiences).getAllByRole("article")).toHaveLength(2);
  expect(within(experiences).getByText("3 نشطة")).toBeInTheDocument();
  expect(within(experiences).getByText("1 مسودة")).toBeInTheDocument();
  expect(within(experiences).getByText("1 متوقفة")).toBeInTheDocument();
  expect(within(experiences).getByRole("link", { name: "عرض الكل" })).toHaveAttribute("href", "/packages");
});

test("المستخدم بدون تجارب: البطل يوديه للحزم", async () => {
  mockEvents([]);
  renderWithProviders(<HomePage />, { route: "/home" });

  expect(await screen.findByRole("link", { name: "تصفّح الحزم" })).toHaveAttribute("href", "/store");
  expect(screen.getByText("ما عندك تجارب للحين")).toBeInTheDocument();
});

test("المستخدم: أصغر حزمتين، وتبديل طريقة اللعب", async () => {
  mockEvents(events);
  renderWithProviders(<HomePage />, { route: "/home" });

  const packs = screen.getByRole("region", { name: "المتجر" });
  expect(within(packs).getAllByRole("article")).toHaveLength(2);
  expect(within(packs).getAllByText("تسلسلي", { selector: ".pack-card__mode" })).toHaveLength(2);

  await userEvent.click(within(packs).getByRole("button", { name: "صيد مفتوح" }));
  expect(within(packs).getAllByText("صيد مفتوح", { selector: ".pack-card__mode" })).toHaveLength(2);
  expect(within(packs).getByRole("link", { name: "عرض الكل" })).toHaveAttribute("href", "/store");
});

test("الأدمن: إنشاء تجربة وإدارة التجارب", async () => {
  server.use(http.get(`${API}/users/me`, () => HttpResponse.json(adminUser)));
  renderWithProviders(<HomePage />, { route: "/home" });

  expect(await screen.findByRole("heading", { name: "إنشاء تجربة جديدة" })).toBeInTheDocument();
  expect(hrefOf(/^انشئ/)).toBe("/admin/experiences/new");
  expect(hrefOf(/^تصفح$/)).toBe("/admin/experiences");
  expect(screen.getByText("إدارة المستخدمين والصلاحيات")).toBeInTheDocument();
});
