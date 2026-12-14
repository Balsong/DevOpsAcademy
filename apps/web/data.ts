import raw from "../../content/modules/course.json" with { type: "json" };
import rawRoadmap from "../../content/roadmap.json" with { type: "json" };
import { courseSchema, roadmapSchema } from "../../packages/shared/schema";
export const sourceRoadmap = roadmapSchema.parse(rawRoadmap);
export const course = courseSchema.parse(raw);
export const lessons = course.lessons;
export const labs = course.labs;
export const practiceLabs = labs.filter((l) => l.type !== "Incident");
export const incidents = labs.filter((l) => l.type === "Incident");
