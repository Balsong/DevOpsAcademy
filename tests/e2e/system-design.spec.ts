import { test, expect } from "@playwright/test";
import { readFile, mkdir } from "node:fs/promises";
import { systemCourse as c, simulatorNames } from "../../apps/web/system/data";
test("course choice and old DevOps progress survive the separate curriculum", async ({
  page,
}) => {
  await page.goto("./");
  await expect(
    page.getByRole("heading", { name: "Выберите курс" }),
  ).toBeVisible();
  await page.getByRole("link", { name: /Перейти к DevOps/ }).click();
  await expect(
    page.getByRole("heading", { name: "Ваш первый шаг в DevOps" }),
  ).toBeVisible();
  await page.goto("./#/lesson/linux-01");
  await page.getByRole("button", { name: "Далее", exact: true }).click();
  await page.getByRole("button", { name: "Далее", exact: true }).click();
  await page.getByRole("button", { name: "3 /var/log/app.log" }).click();
  await page.getByRole("button", { name: "Проверить ответ" }).click();
  await page.goto("./#/system-design/lesson/complexity");
  const l = c.lessons.find((l) => l.id === "complexity")!;
  for (let i = 0; i < 2; i++) {
    const block = page.locator(".sd-question").nth(i);
    await block
      .locator(".answer-options button")
      .nth(l.questions[i].answer)
      .click();
    await block.getByRole("button", { name: "Проверить ответ" }).click();
    await expect(block.getByText("Верный ответ сохранён")).toBeVisible();
  }
  await page.reload();
  await expect(page.getByText("Верный ответ сохранён")).toHaveCount(2);
  await page.goto("./#/lesson/linux-01");
  await expect(
    page.getByRole("heading", { name: "Ещё один шаг сделан" }),
  ).toBeVisible();
  await page.goto("./#/system-design/progress");
  await expect(page.locator(".sd-skill").first()).toContainText("тесты 1/4");
});
test("new backup is scoped, validates wrong-course files and preserves notes", async ({
  page,
}) => {
  await page.goto("./#/system-design/lesson/python-basics");
  await page
    .getByLabel("Рабочий конспект")
    .fill("Отдельный проект и мой первый Python модуль");
  await page.getByRole("button", { name: "Сохранить запись" }).click();
  await expect(page.getByRole("status").last()).toContainText("Сохранено");
  await page.goto("./#/system-design/backup");
  const promise = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Экспортировать прогресс System Design" })
    .click();
  const file = await promise;
  const data = JSON.parse(await readFile((await file.path())!, "utf8"));
  expect(data.app).toBe("system-design-academy");
  expect(data.records[0].value).toContain("Отдельный проект");
  page.on("dialog", (d) => d.accept());
  await page.locator("input[type=file]").setInputFiles({
    name: "wrong.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ ...data, app: "devops-academy" })),
  });
  await expect(page.getByRole("status")).toContainText("Неверный формат");
  await page.locator("input[type=file]").setInputFiles({
    name: "right.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(data)),
  });
  await expect(page.getByRole("status")).toContainText("восстановлен");
  await page.goto("./#/system-design/lesson/python-basics");
  await expect(page.getByLabel("Рабочий конспект")).toHaveValue(
    "Отдельный проект и мой первый Python модуль",
  );
});
test("simulators change results, persist architecture and execute actual SQL", async ({
  page,
}) => {
  await page.goto("./#/system-design/trainers/rps");
  await expect(page.getByRole("status")).toContainText("Пик: 400.00");
  await page.getByLabel("Пиковый множитель").fill("8");
  await expect(page.getByRole("status")).toContainText("Пик: 800.00");
  await page.goto("./#/system-design/trainers/queue");
  await page.getByRole("button", { name: "Следующий такт" }).click();
  await expect(page.getByRole("status")).toContainText("очередь 4");
  await page.goto("./#/system-design/trainers/replication");
  await page.getByRole("button", { name: "Записать новую версию" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Primary v1, replica v0",
  );
  await page.getByRole("button", { name: "Такт репликации" }).click();
  await page.getByRole("button", { name: "Такт репликации" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Primary v1, replica v1",
  );
  await page.goto("./#/system-design/trainers/architecture");
  await page
    .getByRole("button", { name: "Добавить Redis", exact: true })
    .click();
  await page.getByRole("button", { name: "Сохранить схему" }).click();
  await expect(page.getByRole("status")).toContainText("Схема сохранена");
  await page.reload();
  await page.getByRole("button", { name: "Загрузить сохранённую" }).click();
  await expect(page.locator("svg.sd-canvas text")).toContainText([
    "Клиент",
    "API",
    "PostgreSQL",
    "Redis",
  ]);
  await page.goto("./#/system-design/trainers/sql");
  await page.getByRole("button", { name: "Выполнить SQL" }).click();
  await expect(page.getByRole("log")).toContainText("min_price");
  await expect(page.getByRole("log")).toContainText("1100");
  await page
    .getByLabel("SQL запрос")
    .fill("SELECT COUNT(*) AS actual_rows FROM offers;");
  await page.getByRole("button", { name: "Выполнить SQL" }).click();
  await expect(page.getByRole("log")).toContainText("actual_rows");
  await expect(page.getByRole("log")).toContainText("5");
  await page.getByLabel("SQL запрос").fill("SELECT missing FROM offers;");
  await page.getByRole("button", { name: "Выполнить SQL" }).click();
  await expect(page.getByRole("log")).toContainText("no such column");
});
test("offline textbook, SQLite, labs download and responsive pages", async ({
  page,
  context,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./#/system-design");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.goto("./#/system-design/lesson/raft-coordination");
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Согласованный журнал" }),
  ).toBeVisible();
  await page.goto("./#/system-design/trainers/sql");
  await page.getByRole("button", { name: "Выполнить SQL" }).click();
  await expect(page.getByRole("log")).toContainText("min_price");
  await page.goto("./#/system-design/labs");
  const d = page.waitForEvent("download");
  await page.getByRole("button", { name: "Скачать учебный комплект" }).click();
  expect((await d).suggestedFilename()).toBe("workspace.zip");
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of [
      "",
      "/roadmap",
      "/cases/messenger",
      "/project",
      "/labs",
      "/assessment",
      ...Object.keys(simulatorNames).map((id) => "/trainers/" + id),
    ]) {
      await page.goto("./#/system-design" + path);
      const expected = path.startsWith("/trainers/")
        ? simulatorNames[
            path.slice("/trainers/".length) as keyof typeof simulatorNames
          ]
        : (
            {
              "": c.title,
              "/roadmap": "Программа System Design",
              "/cases/messenger": "Telegram-подобный мессенджер",
              "/project": "Pricewatch: сквозной проект",
              "/labs": "Локальные лаборатории",
              "/assessment": "Итоговая аттестация",
            } as Record<string, string>
          )[path];
      await expect(
        page.getByRole("heading", { name: expected, exact: true }),
      ).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        path + " at " + width,
      ).toBe(true);
    }
  }
  expect(errors).toEqual([]);
  await context.setOffline(false);
  await mkdir(".local/qa", { recursive: true });
  await page.setViewportSize({
    width: info.project.name === "chromium" ? 1440 : 390,
    height: 900,
  });
  await page.goto("./#/system-design");
  await expect(
    page.getByRole("heading", { name: c.title, exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: `.local/qa/${info.project.name}-system-design.png`,
    animations: "disabled",
  });
});

test("new-course answers and Python drafts survive browser process restart", async ({
  browserName,
  playwright,
  baseURL,
}, info) => {
  const profile = info.outputPath("system-design-persistent-profile"),
    engine = playwright[browserName];
  let context = await engine.launchPersistentContext(profile, {
    baseURL,
    headless: true,
  });
  try {
    let page = context.pages()[0] ?? (await context.newPage());
    await page.goto("./#/system-design/lesson/complexity");
    const q = c.lessons.find((l) => l.id === "complexity")!.questions[0],
      block = page.locator(".sd-question").first();
    await block.locator(".answer-options button").nth(q.answer).click();
    await block.getByRole("button", { name: "Проверить ответ" }).click();
    await expect(block.getByText("Верный ответ сохранён")).toBeVisible();
    await page.goto("./#/system-design/trainers/coding");
    await page
      .getByLabel("Python решение")
      .fill("def first_duplicate(values):\n    return None\n");
    const d = page.waitForEvent("download");
    await page
      .getByRole("button", { name: "Сохранить и скачать Python" })
      .click();
    expect((await d).suggestedFilename()).toBe("solution.py");
    await expect(page.getByRole("status")).toContainText("Код сохранён");
    await context.close();
    context = await engine.launchPersistentContext(profile, {
      baseURL,
      headless: true,
    });
    page = context.pages()[0] ?? (await context.newPage());
    await page.goto("./#/system-design/lesson/complexity");
    await expect(page.getByText("Верный ответ сохранён")).toHaveCount(1);
    await page.goto("./#/system-design/trainers/coding");
    await expect(page.getByLabel("Python решение")).toHaveValue(
      "def first_duplicate(values):\n    return None\n",
    );
    await page
      .locator("input[type=file]")
      .setInputFiles({
        name: "other-source.json",
        mimeType: "application/json",
        buffer: Buffer.from(
          JSON.stringify({
            course: "system-design",
            exercise: "first-duplicate",
            passed: true,
            total: 7,
            failures: 0,
            code_sha256: "a".repeat(64),
            at: new Date().toISOString(),
          }),
        ),
      });
    await expect(page.getByRole("status")).toContainText("другому коду");
  } finally {
    await context.close();
  }
});
