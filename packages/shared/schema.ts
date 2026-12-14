import { z } from "zod";
export const roadmapSchema = z.object({
  version: z.literal(1),
  source: z.string(),
  sourcePages: z.literal(1),
  extractedAt: z.string(),
  note: z.string(),
  areas: z.array(
    z.object({
      id: z.string(),
      order: z.string(),
      title: z.string(),
      module: z.number().int(),
      groups: z.array(
        z.object({
          title: z.string(),
          topics: z.array(
            z.object({
              id: z.string(),
              title: z.string(),
              priority: z.enum(["P0", "P1", "P2"]),
              lessonId: z.string().nullable(),
              status: z.enum(["overview", "planned", "lesson"]),
            }),
          ),
        }),
      ),
    }),
  ),
});
export const quizSchema = z
  .object({
    id: z.string(),
    prompt: z.string(),
    options: z.array(z.string()).min(2),
    answer: z.number().int().nonnegative(),
    explanation: z.string(),
  })
  .refine((q) => q.answer < q.options.length);
export const lessonSchema = z.object({
  id: z.string(),
  module: z.number().int(),
  title: z.string(),
  summary: z.string(),
  minutes: z.number().positive(),
  priority: z.enum(["P0", "P1", "P2"]),
  theory: z.array(z.string()).min(2),
  remember: z.string(),
  work: z.string(),
  risk: z.string(),
  command: z.object({
    syntax: z.string(),
    purpose: z.string(),
    arguments: z.string(),
    example: z.string(),
    output: z.string(),
    mistake: z.string(),
  }),
  quiz: quizSchema,
  reference: z.string().url(),
  area: z.string().optional(),
  status: z.enum(["draft", "reviewed"]).optional(),
  authoredAt: z.string().optional(),
  cardId: z.string().optional(),
  sourceGroup: z.string().optional(),
  prerequisites: z.array(z.string()).optional(),
  sections: z
    .array(
      z.object({
        topicId: z.string().optional(),
        title: z.string(),
        text: z.string().min(80),
      }),
    )
    .optional(),
  practice: z
    .object({
      environment: z.string(),
      task: z.string(),
      criteria: z.array(z.string()).min(2),
      verification: z.literal("self-check"),
    })
    .optional(),
});
export const labSchema = z.object({
  id: z.string().regex(/^(LINUX|INC)-\d{3}$/),
  title: z.string(),
  type: z.enum(["Guided Lab", "Independent Lab", "Challenge", "Incident"]),
  priority: z.enum(["P0", "P1", "P2"]),
  minutes: z.number(),
  prerequisite: z.string(),
  context: z.string(),
  task: z.string(),
  criteria: z.array(z.string()).min(1),
  hints: z.array(z.string()).length(5),
  artifact: z.string(),
});
export const courseSchema = z.object({
  version: z.literal(1),
  reviewedAt: z.string(),
  target: z.string(),
  modules: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      description: z.string(),
      topics: z.array(z.string()),
    }),
  ),
  lessons: z.array(lessonSchema),
  labs: z.array(labSchema),
  diagnostic: z.array(quizSchema),
  cards: z.array(
    z.object({
      id: z.string(),
      front: z.string(),
      back: z.string(),
      topic: z.string(),
    }),
  ),
  interviews: z.array(
    z.object({
      id: z.string(),
      question: z.string(),
      answer: z.string(),
      topic: z.string(),
    }),
  ),
});
export const attemptSchema = z.object({
  id: z.string(),
  lessonId: z.string(),
  correct: z.boolean(),
  at: z.number(),
  selected: z.number(),
});
export const progressSchema = z.object({
  id: z.string(),
  step: z.number().int().nonnegative(),
  completed: z.boolean(),
  updatedAt: z.number(),
});
export const reviewSchema = z.object({
  id: z.string(),
  due: z.number(),
  interval: z.number().nonnegative(),
  ease: z.number().min(1.3),
  repetitions: z.number().int().nonnegative(),
});
export const noteSchema = z.object({
  id: z.string(),
  text: z.string().max(100000),
  updatedAt: z.number(),
});
export const reportSchema = z.object({
  version: z.literal(1),
  id: z.string(),
  labId: z.string().regex(/^(LINUX|INC)-\d{3}$/),
  at: z.number(),
  target: z.string(),
  assisted: z.boolean(),
  checks: z
    .array(
      z.object({
        name: z.string(),
        status: z.enum(["passed", "failed", "not_checked"]),
        observed: z.string(),
        expected: z.string(),
        diagnostic: z.string(),
      }),
    )
    .min(1),
});
export const taskSchema = z.object({
  id: z.string(),
  status: z.enum([
    "Backlog",
    "To Do",
    "In Progress",
    "Review",
    "Blocked",
    "Done",
  ]),
});
export const settingsSchema = z.object({
  id: z.literal("preferences"),
  theme: z.enum(["light", "dark", "system"]),
  minutes: z.number().int().min(5).max(120),
});
export const backupSchema = z.object({
  app: z.literal("devops-academy"),
  version: z.literal(1),
  exportedAt: z.number(),
  progress: z.array(progressSchema),
  attempts: z.array(attemptSchema),
  reviews: z.array(reviewSchema),
  notes: z.array(noteSchema),
  reports: z.array(reportSchema),
  tasks: z.array(taskSchema),
  settings: z.array(settingsSchema).max(1),
});
export type Lesson = z.infer<typeof lessonSchema>;
export type Lab = z.infer<typeof labSchema>;
export type Progress = z.infer<typeof progressSchema>;
export type Attempt = z.infer<typeof attemptSchema>;
export type Review = z.infer<typeof reviewSchema>;
export type Note = z.infer<typeof noteSchema>;
export type Report = z.infer<typeof reportSchema>;
export type Task = z.infer<typeof taskSchema>;
export type Settings = z.infer<typeof settingsSchema>;
