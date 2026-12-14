import { describe, expect, it } from "vitest";
import { schedule, simulate, recommendLesson } from "../apps/web/learning";
import {
  course,
  coreCourse,
  curriculum,
  sourceRoadmap,
} from "../apps/web/data";
import { reportSchema } from "../packages/shared/schema";
describe("learning", () => {
  it("resumes an existing lesson when new technologies are added before it", () => {
    expect(course.lessons[0].id).toBe("course-onboarding");
    const active = { id: "linux-01", step: 1, completed: false, updatedAt: 10 };
    expect(recommendLesson(course.lessons, [active]).id).toBe("linux-01");
    expect(
      recommendLesson(course.lessons, [{ ...active, completed: true }]).id,
    ).toBe("course-onboarding");
  });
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
    expect(coreCourse.lessons.length).toBe(20);
    expect(course.lessons.length).toBe(
      coreCourse.lessons.length + curriculum.lessons.length,
    );
    expect(course.labs.length).toBe(20);
    for (const l of course.lessons) {
      expect(l.theory.join("").length).toBeGreaterThan(200);
      expect(l.quiz.answer).toBeLessThan(l.quiz.options.length);
    }
    for (const l of course.labs)
      expect(course.lessons.some((x) => x.id === l.prerequisite)).toBe(true);
  });
  it("covers every roadmap topic with explicit original text and a reachable lesson", () => {
    const topics = sourceRoadmap.areas.flatMap((a) =>
      a.groups.flatMap((g) => g.topics),
    );
    const explained = curriculum.lessons
      .flatMap((l) => l.sections ?? [])
      .filter((s) => s.topicId);
    expect(topics).toHaveLength(394);
    expect(explained).toHaveLength(394);
    expect(new Set(explained.map((s) => s.text)).size).toBe(explained.length);
    for (const t of topics) {
      const l = course.lessons.find((l) => l.id === t.lessonId);
      expect(l?.sections?.some((s) => s.topicId === t.id)).toBe(true);
      expect(t.status).toBe("lesson");
    }
    for (const m of course.modules)
      expect(course.lessons.some((l) => l.module === m.id)).toBe(true);
  });
  it("does not present self-checked practice as automatic lab validation", () => {
    for (const l of curriculum.lessons) {
      expect(l.status).toBe("draft");
      expect(l.practice?.verification).toBe("self-check");
      expect(l.practice?.criteria.length).toBeGreaterThanOrEqual(2);
    }
    expect(course.labs).toEqual(coreCourse.labs);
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
