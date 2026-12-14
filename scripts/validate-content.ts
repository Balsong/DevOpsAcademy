import { course, sourceRoadmap } from "../apps/web/data";
import { readFileSync } from "node:fs";
const validators = JSON.parse(
  readFileSync("validators/linux.json", "utf8"),
) as Record<string, { checks: { name: string }[] }>;
const ids = [
  ...course.lessons.map((l) => l.id),
  ...course.labs.map((l) => l.id),
  ...course.cards.map((c) => c.id),
  ...sourceRoadmap.areas.flatMap((a) =>
    a.groups.flatMap((g) => g.topics.map((t) => t.id)),
  ),
];
if (new Set(ids).size !== ids.length) throw new Error("Duplicate content IDs.");
for (const area of sourceRoadmap.areas) {
  if (!course.modules.some((m) => m.id === area.module))
    throw new Error(`Unknown roadmap module: ${area.id}`);
  for (const topic of area.groups.flatMap((g) => g.topics)) {
    if (topic.lessonId && !course.lessons.some((l) => l.id === topic.lessonId))
      throw new Error(`Unknown overview lesson: ${topic.id}`);
    if (Boolean(topic.lessonId) !== (topic.status === "overview"))
      throw new Error(`Incorrect material status: ${topic.id}`);
  }
}
console.log(
  `DevOps Map: ${sourceRoadmap.areas.flatMap((a) => a.groups.flatMap((g) => g.topics)).length} topics from user PDF.`,
);
if (course.modules.length !== 16 || course.modules.some((m, i) => m.id !== i))
  throw new Error("Invalid module sequence.");
for (const lab of course.labs) {
  if (!course.lessons.some((l) => l.id === lab.prerequisite))
    throw new Error(`Unknown prerequisite: ${lab.id}`);
  if (
    JSON.stringify(validators[lab.id]?.checks.map((c) => c.name)) !==
    JSON.stringify(lab.criteria)
  )
    throw new Error(`Validator mismatch: ${lab.id}`);
}
if (
  course.lessons.length < 20 ||
  course.labs.filter((l) => l.type !== "Incident").length < 15 ||
  course.labs.filter((l) => l.type === "Incident").length < 5
)
  throw new Error("Linux MVP coverage incomplete.");
console.log(
  `Validated: ${course.modules.length} modules, ${course.lessons.length} lessons, ${course.labs.length} labs/incidents, ${course.cards.length} cards.`,
);
