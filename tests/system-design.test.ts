import { afterEach, describe, expect, it } from "vitest";
import { systemCourse as c, simulatorNames } from "../apps/web/system/data";
import {
  sdDb,
  answerSD,
  exportSD,
  importSD,
  saveSDRecord,
} from "../apps/web/system/storage";
import {
  db,
  saveAnswer,
  exportBackup,
  importBackup,
} from "../apps/web/storage";
import {
  capacity,
  storageSize,
  distribute,
  cacheRun,
  queueStep,
  binarySteps,
  hashKey,
} from "../apps/web/system/models";
afterEach(async () => {
  for (const t of [...sdDb.tables, ...db.tables]) await t.clear();
});
describe("independent System Design course", () => {
  it("covers ten modules, real local practice, twelve complete cases and all sixteen project stages", () => {
    expect(c.modules).toHaveLength(10);
    expect(c.lessons).toHaveLength(50);
    expect(c.labs).toHaveLength(10);
    expect(c.cases).toHaveLength(12);
    expect(c.project.map((s) => s.id)).toEqual(
      Array.from({ length: 16 }, (_, i) => i + 1),
    );
    expect(Object.keys(simulatorNames)).toHaveLength(14);
    for (const m of c.modules) {
      expect(c.lessons.some((l) => l.module === m.id)).toBe(true);
      expect(c.labs.some((l) => l.module === m.id)).toBe(true);
    }
    expect(new Set(c.lessons.map((l) => l.id)).size).toBe(c.lessons.length);
  });
  it("budgets 40/30/20/10 by workload and 30/70 theory/practice, without claiming measured mastery", () => {
    const totals = {
      architecture: 0,
      programming: 0,
      infrastructure: 0,
      cs: 0,
    };
    let theory = 0,
      total = 0;
    for (const l of c.lessons) {
      const t = l.theoryMinutes + l.practiceMinutes;
      totals[c.modules.find((m) => m.id === l.module)!.weight] += t;
      theory += l.theoryMinutes;
      total += t;
    }
    expect(theory / total).toBeCloseTo(0.3, 3);
    expect(totals.architecture / total).toBeCloseTo(0.4, 3);
    expect(totals.programming / total).toBeCloseTo(0.3, 3);
    expect(totals.infrastructure / total).toBeCloseTo(0.2, 3);
    expect(totals.cs / total).toBeCloseTo(0.1, 3);
    expect(c.editorialStatus).toBe("draft");
  });
  it("does not alter old answers, reviews, reports or backup when the new course changes", async () => {
    await saveAnswer("linux-01", 2, true, true, 3);
    const before = await exportBackup();
    await answerSD("linux-01", 0, 1, 1, 2);
    await answerSD("linux-01", 1, 2, 2, 2);
    await saveSDRecord("lab:demo", "Own evidence, not verified report");
    expect((await sdDb.progress.get("linux-01"))?.passed).toBe(true);
    const after = await exportBackup();
    expect({ ...after, exportedAt: 0 }).toEqual({ ...before, exportedAt: 0 });
    expect(await db.reports.count()).toBe(0);
  });
  it("round trips the new backup and rejects DevOps copies and duplicates before any write", async () => {
    await answerSD("complexity", 0, 0, 0, 2);
    await saveSDRecord("note:complexity", "test");
    const backup = await exportSD();
    await sdDb.records.clear();
    await importSD(backup);
    expect((await sdDb.records.get("note:complexity"))?.value).toBe("test");
    await expect(importSD(await exportBackup())).rejects.toThrow();
    await expect(importBackup(backup)).rejects.toThrow();
    await expect(
      importSD({ ...backup, records: [backup.records[0], backup.records[0]] }),
    ).rejects.toThrow();
    expect(await sdDb.records.count()).toBe(1);
  });
  it("does not pass the knowledge check on a wrong answer and records spaced review independently", async () => {
    await answerSD("complexity", 0, 1, 0, 2);
    expect((await sdDb.progress.get("complexity"))?.passed).toBe(false);
    expect(await sdDb.reviews.count()).toBe(1);
    expect(await db.reviews.count()).toBe(0);
    await Promise.all([
      answerSD("complexity", 0, 0, 0, 2),
      answerSD("complexity", 1, 1, 1, 2),
    ]);
    expect((await sdDb.progress.get("complexity"))?.passed).toBe(true);
  });
});
describe("inspectable simulator models", () => {
  it("uses seconds and separates raw, replicated and backed up bytes", () => {
    expect(capacity(8640000, 4, 0.9, 200)).toEqual({
      average: 100,
      peak: 400,
      reads: 360,
      writes: 40,
      inflight: 80,
    });
    expect(storageSize(10, 100, 2, 0.5, 3, 1)).toEqual({
      raw: 2000,
      live: 9000,
      backup: 3000,
      total: 12000,
    });
  });
  it("never sends work to failed nodes and conserves total work", () => {
    for (const mode of ["round-robin", "least-load"] as const) {
      const r = distribute(20, 3, mode, 1);
      expect(r[1]).toBe(0);
      expect(r.reduce((a, b) => a + b, 0)).toBe(60);
    }
    expect(distribute(10, 1, "round-robin", 0)).toEqual([0]);
  });
  it("models LRU eviction and TTL separately", () => {
    expect(cacheRun([1, 2, 1, 3, 2], 2, 100).hits).toBe(1);
    expect(cacheRun([1, 1], 2, 1).hits).toBe(0);
    expect(cacheRun([1, 1], 2, 2).hits).toBe(1);
  });
  it("bounds queues and conserves input between processed, queued and rejected", () => {
    const r = queueStep(9, 8, 2, 3, 10);
    expect(r).toEqual({ queued: 4, processed: 6, dropped: 7 });
    expect(r.queued + r.processed + r.dropped).toBe(17);
  });
  it("binary search terminates for found and absent values and hashing stays in range", () => {
    expect(binarySteps([1, 3, 5, 7], 5).at(-1)?.found).toBe(true);
    expect(binarySteps([1, 3, 5, 7], 2).every((s) => !s.found)).toBe(true);
    expect(binarySteps([], 1)).toEqual([]);
    for (let n = 1; n < 10; n++) {
      const h = hashKey("product-17", n);
      expect(h).toBeGreaterThanOrEqual(0);
      expect(h).toBeLessThan(n);
    }
  });
});
