import Dexie, { type EntityTable } from "dexie";
import {
  backupSchema,
  type Attempt,
  type Progress,
  type Review,
  type Note,
  type Report,
  type Task,
  type Settings,
} from "../../packages/shared/schema";
export const db = new Dexie("devops-academy-v1") as Dexie & {
  progress: EntityTable<Progress, "id">;
  attempts: EntityTable<Attempt, "id">;
  reviews: EntityTable<Review, "id">;
  notes: EntityTable<Note, "id">;
  reports: EntityTable<Report, "id">;
  tasks: EntityTable<Task, "id">;
  settings: EntityTable<Settings, "id">;
};
db.version(1).stores({
  progress: "id, updatedAt",
  attempts: "id, lessonId, at",
  reviews: "id, due",
  notes: "id, updatedAt",
  reports: "id, labId, at",
  tasks: "id",
  settings: "id",
});
export async function exportBackup() {
  return db.transaction("r", db.tables, async () =>
    backupSchema.parse({
      app: "devops-academy",
      version: 1,
      exportedAt: Date.now(),
      progress: await db.progress.toArray(),
      attempts: await db.attempts.toArray(),
      reviews: await db.reviews.toArray(),
      notes: await db.notes.toArray(),
      reports: await db.reports.toArray(),
      tasks: await db.tasks.toArray(),
      settings: await db.settings.toArray(),
    }),
  );
}
export async function importBackup(input: unknown) {
  const parsed = backupSchema.parse(input);
  for (const key of [
    "progress",
    "attempts",
    "reviews",
    "notes",
    "reports",
    "tasks",
    "settings",
  ] as const) {
    if (new Set(parsed[key].map((x) => x.id)).size !== parsed[key].length)
      throw new Error("В копии найдены повторяющиеся записи.");
  }
  await db.transaction("rw", db.tables, async () => {
    for (const key of [
      "progress",
      "attempts",
      "reviews",
      "notes",
      "reports",
      "tasks",
      "settings",
    ] as const) {
      await db.table(key).clear();
      await db.table(key).bulkAdd(parsed[key]);
    }
  });
}
export async function saveAnswer(
  lessonId: string,
  selected: number,
  correct: boolean,
  completed: boolean,
  nextStep: number,
  reviewCardId?: string,
) {
  await db.transaction(
    "rw",
    [db.progress, db.attempts, db.reviews],
    async () => {
      const existing = await db.progress.get(lessonId);
      if (
        existing &&
        (existing.step > nextStep || (existing.completed && !completed))
      )
        throw new Error("В другой вкладке уже сохранён более новый прогресс.");
      await db.attempts.add({
        id: crypto.randomUUID(),
        lessonId,
        selected,
        correct,
        at: Date.now(),
      });
      await db.progress.put({
        id: lessonId,
        step: nextStep,
        completed,
        updatedAt: Date.now(),
      });
      if (!correct)
        await db.reviews.put({
          id:
            reviewCardId ??
            (lessonId.startsWith("linux-")
              ? `card-${lessonId.slice(-2)}`
              : `mistake-${lessonId}-${nextStep}`),
          due: Date.now(),
          interval: 0,
          ease: 2.5,
          repetitions: 0,
        });
    },
  );
}
export async function saveQuizAnswer(
  sessionId: string,
  step: number,
  selected: number,
  correct: boolean,
  total: number,
  cardId?: string,
) {
  await db.transaction(
    "rw",
    [db.progress, db.attempts, db.reviews],
    async () => {
      const current = await db.progress.get(sessionId);
      if ((current?.step ?? 0) !== step)
        throw new Error("Вопрос уже сохранён в другой вкладке.");
      await db.attempts.add({
        id: crypto.randomUUID(),
        lessonId: sessionId,
        selected,
        correct,
        at: Date.now(),
      });
      await db.progress.put({
        id: sessionId,
        step: step + 1,
        completed: step + 1 >= total,
        updatedAt: Date.now(),
      });
      if (!correct && cardId)
        await db.reviews.put({
          id: cardId,
          due: Date.now(),
          interval: 0,
          ease: 2.5,
          repetitions: 0,
        });
    },
  );
}
export function download(
  name: string,
  body: string,
  type = "application/json",
) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
