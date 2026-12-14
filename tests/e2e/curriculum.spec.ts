import { test, expect } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { course, curriculum, sourceRoadmap } from "../../apps/web/data";

test("all technology lessons open with real explanations, practice and persistent progress", async ({
  page,
}) => {
  await page.goto("./#/learn");
  for (const area of sourceRoadmap.areas) {
    await page.getByLabel("Технология").selectOption(area.id);
    const count = course.lessons.filter((l) => l.area === area.id).length;
    await expect(page.locator(".lesson-list .list-row")).toHaveCount(count);
    expect(count).toBeGreaterThan(0);
  }
  const examples = [
    "course-git-basics",
    "course-network-protocols",
    "course-docker-images",
    "course-gitlab-basics",
    "course-ansible-playbooks",
    "course-kubernetes-workloads",
    "course-postgresql-operations",
    "course-terraform-foundations",
    "course-prometheus-basics",
    "course-vault-secrets",
  ];
  for (const id of examples) {
    const lesson = curriculum.lessons.find((l) => l.id === id)!;
    await page.goto(`./#/lesson/${id}`);
    await expect(
      page.getByRole("heading", { name: lesson.title, exact: true }),
    ).toBeVisible();
    await expect(page.locator(".lesson-topic-section")).toHaveCount(
      lesson.sections!.length,
    );
    await page.getByRole("button", { name: "Далее", exact: true }).click();
    await expect(page.locator(".lesson-practice")).toContainText(
      lesson.practice!.task,
    );
    await expect(
      page.getByText("✅ Критерии самостоятельной проверки", { exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Далее", exact: true }).click();
    await page
      .locator(".answer-options button")
      .nth(lesson.quiz.answer)
      .click();
    await page.getByRole("button", { name: "Проверить ответ" }).click();
    await expect(
      page.getByRole("heading", { name: "Ещё один шаг сделан" }),
    ).toBeVisible();
    await page.reload();
    await expect(
      page.getByRole("heading", { name: "Ещё один шаг сделан" }),
    ).toBeVisible();
  }
});

test("new technology errors are scheduled and do not claim a practical Linux skill", async ({
  page,
}) => {
  const lesson = curriculum.lessons.find(
    (l) => l.id === "course-kubernetes-architecture",
  )!;
  await page.goto(`./#/lesson/${lesson.id}`);
  await page.getByRole("button", { name: "Далее", exact: true }).click();
  await page.getByRole("button", { name: "Далее", exact: true }).click();
  await page
    .locator(".answer-options button")
    .nth((lesson.quiz.answer + 1) % lesson.quiz.options.length)
    .click();
  await page.getByRole("button", { name: "Проверить ответ" }).click();
  await expect(
    page.getByText("Тема добавлена в повторение.", { exact: true }),
  ).toBeVisible();
  await page.goto("./#/statistics");
  await expect(page.locator(".skill-panel")).toContainText("0 / 5");
  await page.goto("./#/flashcards");
  await expect(page.locator(".count-label")).toContainText(
    "к изучению и повторению",
  );
});

test("all new technology content remains available offline", async ({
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
  for (const id of [
    "course-kubernetes-network",
    "course-jenkins-basics",
    "course-message-brokers",
    "course-sre-recovery",
  ]) {
    await page.goto(`./#/lesson/${id}`);
    await page.reload();
    await expect(page.locator(".lesson-topic-section").first()).toBeVisible();
  }
  await context.setOffline(false);
});
test("new catalog and long technology lessons fit narrow phones and desktop", async ({
  page,
}, testInfo) => {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of [
      "learn",
      "lesson/course-kubernetes-network",
      "lesson/course-sre-recovery",
    ]) {
      await page.goto(`./#/${route}`);
      await expect(page.locator("main h1")).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
    }
  }
  mkdirSync(".local/qa", { recursive: true });
  const width = testInfo.project.name === "chromium" ? 1440 : 390;
  await page.setViewportSize({ width, height: 900 });
  await page.goto("./#/learn?area=kubernetes");
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: `.local/qa/${testInfo.project.name}-curriculum.png`,
    animations: "disabled",
  });
  await page.goto("./#/lesson/course-kubernetes-network");
  await page.screenshot({
    path: `.local/qa/${testInfo.project.name}-expanded-lesson.png`,
    animations: "disabled",
  });
});
