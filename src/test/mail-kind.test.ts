import { expect, it } from "vitest";
import { mailKind, primaryActionLabel } from "@/lib/mail-kind";

it("classifies reply / action / calendar / news from subject and snippet", () => {
  expect(mailKind("Подтверждение участия", "Просим подтвердить")).toBe("reply");
  expect(mailKind("Возврат заказа", "Подтвердите способ возврата")).toBe("action");
  expect(mailKind("Напоминание о приёме", "Педиатр завтра")).toBe("calendar");
  expect(mailKind("Еженедельный дайджест", "Отписаться можно здесь")).toBe("news");
  expect(mailKind("Привет", "Как дела")).toBe("other");
});

it("picks a primary action label per kind", () => {
  expect(primaryActionLabel("reply")).toBe("Ответить");
  expect(primaryActionLabel("calendar")).toBe("Добавить в календарь");
});
