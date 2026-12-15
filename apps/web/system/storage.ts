import Dexie, { type EntityTable } from "dexie";
import { z } from "zod";
const progressSchema = z.object({
  id: z.string(),
  read: z.boolean(),
  answers: z.record(z.string(), z.number().int().nonnegative()),
  passed: z.boolean(),
  updatedAt: z.number(),
});
const recordSchema = z.object({
  id: z.string(),
  value: z.string().max(500000),
  updatedAt: z.number(),
});
const reviewSchema = z.object({
  id: z.string(),
  due: z.number(),
  interval: z.number().nonnegative(),
});
export const sdBackupSchema = z.object({
  app: z.literal("system-design-academy"),
  version: z.literal(1),
  exportedAt: z.number(),
  progress: z.array(progressSchema),
  records: z.array(recordSchema),
  reviews: z.array(reviewSchema),
});
type Progress = z.infer<typeof progressSchema>;
export const sdDb = new Dexie("system-design-academy-v1") as Dexie & {
  progress: EntityTable<Progress, "id">;
  records: EntityTable<z.infer<typeof recordSchema>, "id">;
  reviews: EntityTable<z.infer<typeof reviewSchema>, "id">;
};
sdDb.version(1).stores({
  progress: "id,updatedAt",
  records: "id,updatedAt",
  reviews: "id,due",
});
export async function saveSDRecord(id: string, value: string) {
  await sdDb.records.put({ id, value, updatedAt: Date.now() });
}
export async function answerSD(
  id: string,
  index: number,
  selected: number,
  answer: number,
  total: number,
) {
  return sdDb.transaction("rw", sdDb.progress, sdDb.reviews, async () => {
    const p = (await sdDb.progress.get(id)) ?? {
      id,
      read: false,
      answers: {},
      passed: false,
      updatedAt: 0,
    };
    const answers = { ...p.answers };
    if (selected === answer) answers[String(index)] = selected;
    else delete answers[String(index)];
    const passed = Object.keys(answers).length === total;
    await sdDb.progress.put({ ...p, answers, passed, updatedAt: Date.now() });
    if (selected !== answer)
      await sdDb.reviews.put({
        id: `${id}:${index}`,
        due: Date.now(),
        interval: 0,
      });
    return selected === answer;
  });
}
export async function exportSD() {
  return sdDb.transaction("r", sdDb.tables, async () =>
    sdBackupSchema.parse({
      app: "system-design-academy",
      version: 1,
      exportedAt: Date.now(),
      progress: await sdDb.progress.toArray(),
      records: await sdDb.records.toArray(),
      reviews: await sdDb.reviews.toArray(),
    }),
  );
}
export async function importSD(input: unknown) {
  const data = sdBackupSchema.parse(input);
  for (const key of ["progress", "records", "reviews"] as const)
    if (new Set(data[key].map((r) => r.id)).size !== data[key].length)
      throw new Error("Повторяющиеся записи в резервной копии");
  await sdDb.transaction("rw", sdDb.tables, async () => {
    for (const key of ["progress", "records", "reviews"] as const) {
      await sdDb.table(key).clear();
      await sdDb.table(key).bulkAdd(data[key]);
    }
  });
}
