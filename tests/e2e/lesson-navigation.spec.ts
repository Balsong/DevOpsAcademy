import { test, expect, type Page } from "@playwright/test";
import { course } from "../../apps/web/data";
import { systemCourse } from "../../apps/web/system/data";
async function snapshot(page: Page) {
  return page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("devops-academy-v1");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise((resolve, reject) => {
        const tx = database.transaction(
            ["progress", "attempts", "reviews"],
            "readonly",
          ),
          data: Record<string, unknown> = {};
        for (const table of ["progress", "attempts", "reviews"]) {
          const r = tx.objectStore(table).getAll();
          r.onsuccess = () => {
            data[table] = r.result;
          };
        }
        tx.oncomplete = () => resolve(data);
        tx.onerror = () => reject(tx.error);
      });
    } finally {
      database.close();
    }
  });
}

test("back and reached step buttons preserve the saved cursor and an unfinished answer", async ({
  page,
}) => {
  await page.goto("./#/lesson/linux-01");
  const tabs = page.getByRole("navigation", { name: "Шаги урока" });
  await expect(
    tabs.getByRole("button", { name: "3. Проверка", exact: true }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Далее", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "⚙️ [КОМАНДА]" }),
  ).toBeVisible();
  const commandSnapshot = await snapshot(page);
  await page.getByRole("button", { name: "Назад", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "📘 [ТЕОРИЯ]" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "📘 [ТЕОРИЯ]" }),
  ).toBeVisible();
  expect(await snapshot(page)).toEqual(commandSnapshot);
  await page.getByRole("button", { name: "Далее", exact: true }).click();
  await page.getByRole("button", { name: "Далее", exact: true }).click();
  await page.getByRole("button", { name: "1 logs/app.log" }).click();
  await page.getByRole("button", { name: "Проверить ответ" }).click();
  await expect(
    page.getByRole("heading", { name: "Попробуйте ещё раз" }),
  ).toBeVisible();
  const failedSnapshot = await snapshot(page);
  await page.getByRole("button", { name: "Назад", exact: true }).click();
  await tabs.getByRole("button", { name: "1. Теория", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "📘 [ТЕОРИЯ]" }),
  ).toBeVisible();
  await tabs.getByRole("button", { name: "3. Проверка", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Попробуйте ещё раз" }),
  ).toBeVisible();
  expect(await snapshot(page)).toEqual(failedSnapshot);
  await page.getByRole("button", { name: "Повторить вопрос" }).click();
  await page.getByRole("button", { name: "3 /var/log/app.log" }).click();
  await page.getByRole("button", { name: "Проверить ответ" }).click();
  await expect(
    page.getByRole("heading", { name: "Ещё один шаг сделан" }),
  ).toBeVisible();
});
test("completed lessons can be reread and neighboring lessons open their theory without resetting completion", async ({
  page,
}) => {
  await page.goto("./#/lesson/linux-01");
  await page.getByRole("button", { name: "Далее", exact: true }).click();
  await page.getByRole("button", { name: "Далее", exact: true }).click();
  await page.getByRole("button", { name: "3 /var/log/app.log" }).click();
  await page.getByRole("button", { name: "Проверить ответ" }).click();
  await expect(
    page.getByRole("heading", { name: "Ещё один шаг сделан" }),
  ).toBeVisible();
  const before = await snapshot(page),
    tabs = page.getByRole("navigation", { name: "Шаги урока" });
  await tabs.getByRole("button", { name: "1. Теория", exact: true }).click();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "📘 [ТЕОРИЯ]" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Далее", exact: true }).click();
  await page.getByRole("button", { name: "Далее", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Проверка уже пройдена" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Проверить ответ", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "К итогу", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Ещё один шаг сделан" }),
  ).toBeVisible();
  expect(await snapshot(page)).toEqual(before);
  await page
    .getByRole("navigation", { name: "Другие уроки — конец" })
    .getByRole("link", { name: /Следующий урок/ })
    .click();
  await expect(
    page.getByRole("heading", {
      name: course.lessons.find((l) => l.id === "linux-02")!.title,
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("navigation", { name: "Другие уроки — начало" })
    .getByRole("link", { name: /Предыдущий урок/ })
    .click();
  await expect(
    page.getByRole("heading", { name: "📘 [ТЕОРИЯ]" }),
  ).toBeVisible();
  expect(await snapshot(page)).toEqual(before);
  await page.goto("./#/lesson/linux-03?step=3");
  await expect(
    page.getByRole("heading", { name: "📘 [ТЕОРИЯ]" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "4. Итог", exact: true }),
  ).toBeDisabled();
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.getByRole("button", { name: "Далее", exact: true }).click();
  await page.getByRole("button", { name: "Далее", exact: true }).click();
  await page.goto("./#/lesson/linux-03?step=2");
  await page
    .locator(".answer-options button")
    .nth(course.lessons.find((l) => l.id === "linux-03")!.quiz.answer)
    .click();
  await page.getByRole("button", { name: "Проверить ответ" }).click();
  await page.goto("./#/system-design/lesson/complexity");
  await expect(
    page.getByRole("heading", {
      name: systemCourse.lessons[0].title,
      exact: true,
    }),
  ).toBeVisible();
  const q = page.locator(".sd-question").first();
  await q
    .locator(".answer-options button")
    .nth(systemCourse.lessons[0].questions[0].answer)
    .click();
  await q.getByRole("button", { name: "Проверить ответ" }).click();
  await expect(q.getByText("Верный ответ сохранён")).toBeVisible();
});
test("System Design has previous and next links at both ends, including course boundaries", async ({
  page,
}) => {
  const first = systemCourse.lessons[0],
    second = systemCourse.lessons[1],
    last = systemCourse.lessons.at(-1)!;
  await page.goto("./#/system-design/lesson/" + first.id);
  await expect(page.getByRole("link", { name: /Предыдущий урок/ })).toHaveCount(
    0,
  );
  await page
    .getByRole("navigation", { name: "Другие уроки — конец" })
    .getByRole("link", { name: /Следующий урок/ })
    .click();
  await expect(
    page.getByRole("heading", { name: second.title, exact: true }),
  ).toBeVisible();
  await page
    .getByRole("navigation", { name: "Другие уроки — начало" })
    .getByRole("link", { name: /Предыдущий урок/ })
    .click();
  await expect(
    page.getByRole("heading", { name: first.title, exact: true }),
  ).toBeVisible();
  await page.goto("./#/system-design/lesson/" + last.id);
  await expect(page.getByRole("link", { name: /Следующий урок/ })).toHaveCount(
    0,
  );
  await expect(page.getByRole("link", { name: /Предыдущий урок/ })).toHaveCount(
    2,
  );
});
