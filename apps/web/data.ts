import raw from "../../content/modules/course.json" with { type: "json" };
import rawRoadmap from "../../content/roadmap.json" with { type: "json" };
import catalog from "../../content/curriculum/catalog.json" with { type: "json" };
import { z } from "zod";
import {
  courseSchema,
  roadmapSchema,
  lessonSchema,
} from "../../packages/shared/schema";
export const coreCourse = courseSchema.parse(raw);
export const curriculum = z
  .object({
    version: z.literal(1),
    authoredAt: z.string(),
    lessons: z.array(lessonSchema),
  })
  .parse(catalog);
const coverage = new Map(
  curriculum.lessons.flatMap((l) =>
    (l.sections ?? [])
      .filter((s) => s.topicId)
      .map((s) => [s.topicId!, l.id] as const),
  ),
);
const roadmap = roadmapSchema.parse(rawRoadmap);
const learningOrder = [
  "onboarding",
  "git",
  "linux",
  "python",
  "network",
  "docker",
  "cicd",
  "ansible",
  "kubernetes",
  "databases",
  "monitoring",
  "logs",
  "cloud",
  "queues",
  "terraform",
  "gitops",
  "vault",
  "security",
  "sre",
];
export const sourceRoadmap = {
  ...roadmap,
  areas: roadmap.areas.map((a) => ({
    ...a,
    groups: a.groups.map((g) => ({
      ...g,
      topics: g.topics.map((t) =>
        coverage.has(t.id)
          ? { ...t, lessonId: coverage.get(t.id)!, status: "lesson" as const }
          : t,
      ),
    })),
  })),
};
export const course = courseSchema.parse({
  ...coreCourse,
  lessons: [
    ...coreCourse.lessons.map((l) => ({ ...l, area: "linux" })),
    ...curriculum.lessons,
  ].sort(
    (a, b) =>
      learningOrder.indexOf(a.area ?? "linux") -
      learningOrder.indexOf(b.area ?? "linux"),
  ),
  cards: [
    ...coreCourse.cards,
    ...curriculum.lessons.map((l) => ({
      id: l.cardId!,
      front: l.quiz.prompt,
      back: l.remember,
      topic:
        roadmap.areas.find((a) => a.id === l.area)?.title ??
        coreCourse.modules.find((m) => m.id === l.module)?.name ??
        "DevOps",
    })),
  ],
  interviews: [
    ...coreCourse.interviews,
    ...curriculum.lessons.map((l) => ({
      id: "interview-" + l.id,
      question: l.quiz.prompt,
      answer: l.remember,
      topic: roadmap.areas.find((a) => a.id === l.area)?.title ?? "DevOps",
    })),
  ],
});
export const lessons = course.lessons;
export const labs = course.labs;
export const practiceLabs = labs.filter((l) => l.type !== "Incident");
export const incidents = labs.filter((l) => l.type === "Incident");
export function lessonCardId(id: string) {
  return lessons.find((l) => l.id === id)?.cardId ?? `card-${id.slice(-2)}`;
}
export function lessonAreaLabel(area: string | undefined) {
  return (
    sourceRoadmap.areas.find((a) => a.id === area)?.title ??
    (
      {
        onboarding: "Подготовка",
        python: "Python",
        security: "DevSecOps",
        sre: "SRE",
      } as Record<string, string>
    )[area ?? ""] ??
    "DevOps"
  );
}
