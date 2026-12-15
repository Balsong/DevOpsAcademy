import {
  course,
  sourceRoadmap,
  curriculum,
  coreCourse,
} from "../apps/web/data";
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
    if (
      Boolean(topic.lessonId) !==
      (topic.status === "overview" || topic.status === "lesson")
    )
      throw new Error(`Incorrect material status: ${topic.id}`);
    if (
      topic.status === "lesson" &&
      !course.lessons
        .find((l) => l.id === topic.lessonId)
        ?.sections?.some((s) => s.topicId === topic.id)
    )
      throw new Error(`Missing actual topic explanation: ${topic.id}`);
  }
}
console.log(
  `DevOps Map: ${sourceRoadmap.areas.flatMap((a) => a.groups.flatMap((g) => g.topics)).length} topics from user PDF.`,
);
const topicIds = new Set(
  sourceRoadmap.areas.flatMap((a) =>
    a.groups.flatMap((g) => g.topics.map((t) => t.id)),
  ),
);
const covered = curriculum.lessons.flatMap((l) =>
  (l.sections ?? []).flatMap((s) => (s.topicId ? [s.topicId] : [])),
);
if (
  covered.length !== topicIds.size ||
  new Set(covered).size !== covered.length ||
  covered.some((id) => !topicIds.has(id))
)
  throw new Error(
    "Curriculum must explicitly cover every roadmap topic exactly once.",
  );
for (const m of course.modules)
  if (!course.lessons.some((l) => l.module === m.id))
    throw new Error(`Empty curriculum module: ${m.id}`);
for (const l of curriculum.lessons) {
  if (!l.practice || !l.sections?.length || l.status !== "draft")
    throw new Error(
      `New lesson must include actual explanations, practice and editorial status: ${l.id}`,
    );
  for (const id of l.prerequisites ?? [])
    if (!course.lessons.some((x) => x.id === id) || id === l.id)
      throw new Error(`Invalid prerequisite: ${l.id} -> ${id}`);
  if (!course.cards.some((c) => c.id === l.cardId))
    throw new Error(`Missing review card: ${l.id}`);
}
if (coreCourse.lessons.some((l) => !course.lessons.some((x) => x.id === l.id)))
  throw new Error("Legacy lesson was removed.");
console.log(
  `Curriculum: ${curriculum.lessons.length} new lessons, ${covered.length} explicit topic explanations, all 16 modules available. Practice remains self-checked until validators exist.`,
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

const { systemCourse } = await import("../apps/web/system/data");
const sdIds = systemCourse.lessons.map((l) => l.id);
if (new Set(sdIds).size !== sdIds.length)
  throw Error("Duplicate System Design lessons");
for (const module of systemCourse.modules) {
  const group = systemCourse.lessons.filter((l) => l.module === module.id);
  if (!group.length || !systemCourse.labs.some((l) => l.module === module.id))
    throw Error("Missing System Design module practice");
}
if (
  !systemCourse.lessons.every((l) =>
    systemCourse.modules.some((m) => m.id === l.module),
  )
)
  throw Error("Invalid System Design module");
console.log(
  `Independent System Design: ${sdIds.length} lessons, ${systemCourse.labs.length} local labs, ${systemCourse.cases.length} cases.`,
);
