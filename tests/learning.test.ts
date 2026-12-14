import { describe, expect, it } from "vitest";
import { schedule, simulate } from "../apps/web/learning";
import { course } from "../apps/web/data";
import { reportSchema } from "../packages/shared/schema";
describe("learning", () => {
  it("resets forgotten cards and enforces a lower ease bound", () => {
    const p = { id: "a", due: 0, interval: 10, ease: 1.3, repetitions: 4 };
    const next = schedule("a", p, 0, 100);
    expect(next.due).toBe(60100);
    expect(next.interval).toBe(0);
    expect(next.repetitions).toBe(0);
    expect(next.ease).toBe(1.3);
  });
  it("spaces successive recalls", () => {
    const first = schedule("a", undefined, 2, 0);
    const second = schedule("a", first, 2, first.due);
    const third = schedule("a", second, 2, second.due);
    expect(first.interval).toBe(1);
    expect(second.interval).toBe(6);
    expect(third.interval).toBeGreaterThan(6);
  });
  it("refuses shell injection in the simulator", () => {
    expect(simulate("pwd; rm -rf /")).toContain("не входит");
    expect(simulate("$(curl example.com)")).toContain("не входит");
    expect(simulate("pwd")).toBe("/workspace");
  });
  it("provides actual lessons, answer ranges and prerequisites", () => {
    expect(course.lessons.length).toBe(20);
    expect(course.labs.length).toBe(20);
    for (const l of course.lessons) {
      expect(l.theory.join("").length).toBeGreaterThan(200);
      expect(l.quiz.answer).toBeLessThan(l.quiz.options.length);
    }
    for (const l of course.labs)
      expect(course.lessons.some((x) => x.id === l.prerequisite)).toBe(true);
  });
  it("rejects empty or fabricated report statuses", () => {
    expect(
      reportSchema.safeParse({
        version: 1,
        id: "a",
        labId: "LINUX-001",
        at: 1,
        target: "local",
        assisted: false,
        checks: [],
      }).success,
    ).toBe(false);
  });
});
