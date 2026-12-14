import { afterEach, describe, expect, it } from "vitest";
import {
  db,
  exportBackup,
  importBackup,
  saveAnswer,
  saveQuizAnswer,
} from "../apps/web/storage";
afterEach(async () => {
  for (const t of db.tables) await t.clear();
});
describe("IndexedDB and backups", () => {
  it("puts a new technology error into its existing review card without changing lab results", async () => {
    await saveAnswer(
      "course-kubernetes-workloads",
      1,
      false,
      false,
      2,
      "lesson-card-course-kubernetes-workloads",
    );
    expect(
      (await db.reviews.get("lesson-card-course-kubernetes-workloads"))?.due,
    ).toBeLessThanOrEqual(Date.now());
    expect(await db.reports.count()).toBe(0);
  });
  it("saves quiz answer and next cursor atomically, rejecting a stale second tab", async () => {
    await saveQuizAnswer("diagnostic", 0, 1, false, 10, "card-01");
    expect((await db.progress.get("diagnostic"))?.step).toBe(1);
    await expect(
      saveQuizAnswer("diagnostic", 0, 1, false, 10, "card-01"),
    ).rejects.toThrow();
    expect(await db.attempts.count()).toBe(1);
  });
  it("does not regress a completed lesson from a stale tab", async () => {
    await saveAnswer("linux-01", 2, true, true, 3);
    await expect(saveAnswer("linux-01", 0, false, false, 2)).rejects.toThrow();
    expect((await db.progress.get("linux-01"))?.completed).toBe(true);
    expect(await db.attempts.count()).toBe(1);
  });
  it("atomically records answers, progress and an error review", async () => {
    await saveAnswer("linux-01", 0, false, false, 2);
    expect(await db.attempts.count()).toBe(1);
    expect((await db.progress.get("linux-01"))?.completed).toBe(false);
    expect((await db.reviews.get("card-01"))?.due).toBeLessThanOrEqual(
      Date.now(),
    );
  });
  it("round trips progress, notes and reports without a secret field", async () => {
    await saveAnswer("linux-01", 2, true, true, 3);
    await db.notes.put({ id: "mine", text: "audit", updatedAt: 10 });
    const copy = await exportBackup();
    await db.notes.clear();
    await importBackup(copy);
    expect((await db.notes.get("mine"))?.text).toBe("audit");
    expect((await db.progress.get("linux-01"))?.completed).toBe(true);
    expect(JSON.stringify(copy)).not.toContain("token");
  });
  it("preserves current data on invalid backup", async () => {
    await db.notes.put({ id: "mine", text: "keep", updatedAt: 10 });
    await expect(
      importBackup({ app: "devops-academy", version: 999 }),
    ).rejects.toThrow();
    expect((await db.notes.get("mine"))?.text).toBe("keep");
  });
  it("rejects duplicate IDs before replacing data", async () => {
    await db.notes.put({ id: "mine", text: "keep", updatedAt: 10 });
    const copy = await exportBackup();
    copy.notes.push(copy.notes[0]);
    await expect(importBackup(copy)).rejects.toThrow("повторяющиеся");
    expect(await db.notes.count()).toBe(1);
  });
});
