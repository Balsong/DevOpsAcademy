import { z } from "zod";
export const questionSchema = z
  .object({
    prompt: z.string().min(12),
    options: z.array(z.string()).min(3),
    answer: z.number().int().nonnegative(),
    explanation: z.string().min(50),
  })
  .refine((q) => q.answer < q.options.length);
export const sdLessonSchema = z.object({
  id: z.string(),
  module: z.number().int().min(1).max(10),
  title: z.string(),
  minutes: z.number(),
  topics: z.array(z.string()).min(1),
  sections: z
    .array(z.object({ title: z.string(), text: z.string().min(140) }))
    .min(3),
  plain: z.string().min(60),
  code: z.string().min(30),
  language: z.string(),
  diagram: z.array(z.string()).min(3),
  decision: z.string().min(80),
  tradeoffs: z.array(z.string()).min(2),
  mistakes: z.array(z.string()).min(2),
  assignment: z.string().min(80),
  criteria: z.array(z.string()).min(3),
  questions: z.array(questionSchema).min(2),
  interview: z.object({ question: z.string(), answer: z.string().min(60) }),
  reference: z.string().url(),
  theoryMinutes: z.number().positive(),
  practiceMinutes: z.number().positive(),
});
export const sdLabSchema = z.object({
  id: z.string(),
  module: z.number(),
  title: z.string(),
  goal: z.string(),
  requirements: z.array(z.string()),
  diagram: z.array(z.string()),
  steps: z
    .array(
      z.object({ title: z.string(), text: z.string(), command: z.string() }),
    )
    .min(4),
  guided: z.string(),
  independent: z.string(),
  design: z.string(),
  tests: z.array(z.string()).min(3),
  troubleshooting: z.array(z.string()).min(2),
  cleanup: z.string(),
  solution: z.string().min(80),
  extra: z.string(),
});
export const sdCaseSchema = z.object({
  id: z.string(),
  title: z.string(),
  requirements: z.array(z.string()).min(3),
  load: z.string().min(100),
  diagram: z.array(z.string()).min(4),
  data: z.string().min(100),
  api: z.string().min(80),
  decisions: z.string().min(140),
  security: z.string().min(80),
  cost: z.string().min(80),
  resilience: z.string().min(100),
  tradeoff: z.string().min(80),
  task: z.string().min(80),
});
export const sdCatalogSchema = z.object({
  id: z.literal("system-design"),
  version: z.literal(1),
  title: z.literal("System Design & Software Engineering"),
  editorialStatus: z.literal("draft"),
  modules: z
    .array(
      z.object({
        id: z.number(),
        title: z.string(),
        outcome: z.string(),
        weight: z.enum(["architecture", "programming", "infrastructure", "cs"]),
      }),
    )
    .length(10),
  lessons: z.array(sdLessonSchema).min(30),
  labs: z.array(sdLabSchema).min(10),
  cases: z.array(sdCaseSchema).length(12),
  project: z
    .array(
      z.object({
        id: z.number(),
        title: z.string(),
        task: z.string(),
        deliverable: z.string(),
        acceptance: z.string(),
        rollback: z.string(),
      }),
    )
    .length(16),
  glossary: z
    .array(z.object({ term: z.string(), definition: z.string() }))
    .min(30),
});
export type SDLesson = z.infer<typeof sdLessonSchema>;
export type SDLab = z.infer<typeof sdLabSchema>;
