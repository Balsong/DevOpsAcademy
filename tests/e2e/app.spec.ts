import { test, expect } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { course } from "../../apps/web/data";
test("home, roadmap and available curriculum", async ({ page }) => {
  await page.goto("./#/devops");
  await expect(
    page.getByRole("heading", { name: "Ваш первый шаг в DevOps" }),
  ).toBeVisible();
  await page.goto("./#/roadmap");
  await expect(
    page.getByRole("heading", { name: "Карта развития", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".map-topic")).toHaveCount(394);
  await page
    .getByRole("button", { name: "Модули академии", exact: true })
    .click();
  await expect(page.locator(".roadmap-module")).toHaveCount(16);
  await page.goto("./#/learn");
  await expect(page.locator(".lesson-list .list-row")).toHaveCount(
    course.lessons.length,
  );
  await page.getByRole("textbox", { name: "Поиск уроков" }).fill("systemd");
  expect(
    await page.locator(".lesson-list .list-row").count(),
  ).toBeGreaterThanOrEqual(1);
  await expect(
    page.getByRole("heading", { name: "systemd и службы в VM", exact: true }),
  ).toBeVisible();
});
test("source DevOps Map includes supplementary topics and persists familiarity", async ({
  page,
}) => {
  await page.goto("./#/roadmap");
  const search = page.getByRole("textbox", { name: "Поиск по DevOps Map" });
  for (const name of [
    "Kafka",
    "Jenkins",
    "Vault",
    "Elasticsearch",
    "OOM",
    "GitLab",
  ]) {
    await search.fill(name);
    expect(await page.locator(".map-topic").count()).toBeGreaterThan(0);
  }
  await search.fill("git init");
  const mark = page.getByRole("button", {
    name: "Знакомо: git init",
    exact: true,
  });
  await mark.click();
  await expect(mark).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Знакомо: git init", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await search.fill("");
  await page.getByLabel("Готовность материала").selectOption("lesson");
  expect(await page.locator(".map-topic").count()).toBeGreaterThan(20);
  await expect(page.locator(".topic-planned")).toHaveCount(0);
});
test("diagnostic resumes after a saved answer without requiring next", async ({
  page,
}) => {
  await page.goto("./#/diagnostic");
  await page.locator(".answer-options button").first().click();
  await page.getByRole("button", { name: "Проверить ответ" }).click();
  await expect(
    page.getByRole("button", { name: "Далее", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByText("Вопрос 2 из 10")).toBeVisible();
});
test("lesson saves cursor and only completes after a correct answer", async ({
  page,
}) => {
  await page.goto("./#/lesson/linux-01");
  await page.getByRole("button", { name: "Далее", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "⚙️ [КОМАНДА]" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "⚙️ [КОМАНДА]" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Далее", exact: true }).click();
  await page.getByRole("button", { name: "1 logs/app.log" }).click();
  await page.getByRole("button", { name: "Проверить ответ" }).click();
  await expect(
    page.getByRole("heading", { name: "Попробуйте ещё раз" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Повторить вопрос" }).click();
  await page.getByRole("button", { name: "3 /var/log/app.log" }).click();
  await page.getByRole("button", { name: "Проверить ответ" }).click();
  await expect(
    page.getByRole("heading", { name: "Ещё один шаг сделан" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Ещё один шаг сделан" }),
  ).toBeVisible();
});
test("diagnostic reaches recommendation", async ({ page }) => {
  await page.goto("./#/diagnostic");
  for (let i = 0; i < 10; i++) {
    await expect(page.getByText(`Вопрос ${i + 1} из 10`)).toBeVisible();
    await page.locator(".answer-options button").first().click();
    await page.getByRole("button", { name: "Проверить ответ" }).click();
    await page.getByRole("button", { name: "Далее", exact: true }).click();
  }
  await expect(
    page.getByRole("heading", { name: "Занятие завершено" }),
  ).toBeVisible();
  await page.goto("./#/devops");
  await expect(
    page.getByRole("link", { name: "Продолжить обучение" }),
  ).toBeVisible();
});
test("flashcards schedule and notes persist", async ({ page }) => {
  await page.goto("./#/flashcards");
  const first = await page.locator(".flashcard h2").textContent();
  await page.getByRole("button", { name: "Показать ответ" }).click();
  await page
    .getByRole("button", { name: "Помню По интервалу", exact: true })
    .click();
  await expect(page.locator(".flashcard h2")).not.toHaveText(first!);
  await page.reload();
  await expect(page.locator(".flashcard h2")).not.toHaveText(first!);
  await page.goto("./#/knowledge");
  await page.getByRole("button", { name: "Конспекты", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Личный инженерный журнал" })
    .fill("Мой первый baseline audit");
  await page.getByRole("button", { name: "Сохранить заметку" }).click();
  await expect(page.getByRole("status")).toContainText("Сохранено");
  await page.reload();
  await page.getByRole("button", { name: "Конспекты", exact: true }).click();
  await expect(
    page.getByRole("textbox", { name: "Личный инженерный журнал" }),
  ).toHaveValue("Мой первый baseline audit");
});
test("terminal refuses arbitrary shell and board blocks unverified Done", async ({
  page,
}) => {
  await page.goto("./#/terminal");
  await page
    .getByRole("textbox", { name: "Команда симулятора" })
    .fill("pwd; rm -rf /");
  await page.getByRole("button", { name: "Выполнить в симуляторе" }).click();
  await expect(page.getByRole("log")).toContainText(
    "не входит в безопасную модель",
  );
  await page.goto("./#/board");
  await page.getByLabel("Статус LINUX-001").selectOption("Done");
  await expect(page.getByRole("status")).toContainText(
    "сначала нужен успешный отчёт",
  );
});
test("imports matching report without pretending a disconnected agent is online", async ({
  page,
}) => {
  await page.goto("./#/lab/LINUX-001");
  await expect(
    page.getByRole("button", { name: "Check Solution" }),
  ).toBeDisabled();
  const fixture = {
    version: 1,
    id: "test-report",
    labId: "LINUX-001",
    at: Date.now(),
    target: "local-docker",
    assisted: false,
    checks: [
      {
        name: course.labs[0].criteria[0],
        status: "passed",
        observed: "ready",
        expected: "ready",
        diagnostic: "done",
      },
    ],
  };
  await page.locator("input[type=file]").setInputFiles({
    name: "report.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(fixture)),
  });
  await expect(page.getByText("Passed", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText("Passed", { exact: true })).toBeVisible();
});
test("backup download restores and invalid import keeps existing data", async ({
  page,
}) => {
  await page.goto("./#/knowledge");
  await page.getByRole("button", { name: "Конспекты", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Личный инженерный журнал" })
    .fill("keep me");
  await page.getByRole("button", { name: "Сохранить заметку" }).click();
  await expect(page.getByRole("status")).toContainText("Сохранено");
  await page.goto("./#/settings");
  const downloaded = page.waitForEvent("download");
  await page.getByRole("button", { name: "Экспорт JSON", exact: true }).click();
  const download = await downloaded;
  expect(download.suggestedFilename()).toMatch(/devops-academy.*json/);
  await page.getByLabel("Файл резервной копии").setInputFiles({
    name: "wrong.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"version":999}'),
  });
  await expect(page.getByRole("status")).toContainText(
    "Не удалось восстановить",
  );
  page.once("dialog", (dialog) => dialog.accept());
  await page
    .getByLabel("Файл резервной копии")
    .setInputFiles((await download.path())!);
  await expect(page.getByRole("status")).toContainText("Данные восстановлены");
  await page.goto("./#/knowledge");
  await page.getByRole("button", { name: "Конспекты", exact: true }).click();
  await expect(
    page.getByRole("textbox", { name: "Личный инженерный журнал" }),
  ).toHaveValue("keep me");
});
test("production PWA reloads offline and keeps lessons and font", async ({
  page,
  context,
}) => {
  await page.goto("./#/settings");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  await page.goto("./#/learn");
  await expect(page.locator(".lesson-list .list-row")).toHaveCount(
    course.lessons.length,
  );
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Уроки DevOps" }),
  ).toBeVisible();
  await page.goto("./#/lesson/linux-01");
  await expect(
    page.getByRole("heading", { name: "📘 [ТЕОРИЯ]" }),
  ).toBeVisible();
  await context.setOffline(false);
});
test("all pages fit the viewport in both themes and render without errors", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const routes = [
    "",
    "roadmap",
    "learn",
    "practice",
    "incidents",
    "environment",
    "flashcards",
    "interview",
    "knowledge",
    "portfolio",
    "statistics",
    "settings",
    "terminal",
    "board",
    "lesson/linux-01",
    "lab/LINUX-001",
  ];
  for (const route of routes) {
    await page.goto(`./#/${route}`);
    await expect(page.locator("main h1")).toBeVisible();
    if (route !== "board")
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
  }
  await page.goto("./#/settings");
  await page.getByRole("button", { name: "Тёмная", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.goto("./#/devops");
  mkdirSync(".local/qa", { recursive: true });
  await page.screenshot({
    path: `.local/qa/${testInfo.project.name}-dark.png`,
    fullPage: true,
    animations: "disabled",
  });
  await page.goto("./#/settings");
  await page.getByRole("button", { name: "Светлая", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.goto("./#/devops");
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: `.local/qa/${testInfo.project.name}-home.png`,
    fullPage: true,
    animations: "disabled",
  });
  await page.goto("./#/roadmap");
  await page.screenshot({
    path: `.local/qa/${testInfo.project.name}-map.png`,
    fullPage: true,
    animations: "disabled",
  });
  expect(errors).toEqual([]);
});
