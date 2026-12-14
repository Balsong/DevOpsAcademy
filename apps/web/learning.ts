import type { Review, Lesson, Progress } from "../../packages/shared/schema";
export function recommendLesson(lessons: Lesson[], progress: Progress[]) {
  const active = progress
    .filter((p) => !p.completed && lessons.some((l) => l.id === p.id))
    .sort((a, b) => b.updatedAt - a.updatedAt)[0];
  return (
    lessons.find((l) => l.id === active?.id) ??
    lessons.find((l) => !progress.some((p) => p.id === l.id && p.completed)) ??
    lessons[0]
  );
}
export function schedule(
  id: string,
  previous: Review | undefined,
  rating: 0 | 1 | 2 | 3,
  now = Date.now(),
): Review {
  const p = previous ?? {
    id,
    due: now,
    interval: 0,
    ease: 2.5,
    repetitions: 0,
  };
  if (rating === 0)
    return {
      ...p,
      due: now + 60000,
      interval: 0,
      repetitions: 0,
      ease: Math.max(1.3, p.ease - 0.2),
    };
  const ease = Math.max(
    1.3,
    p.ease + (rating === 1 ? -0.15 : rating === 3 ? 0.15 : 0),
  );
  const repetitions = p.repetitions + 1;
  const interval =
    rating === 1
      ? 1
      : repetitions === 1
        ? 1
        : repetitions === 2
          ? 6
          : Math.max(
              1,
              Math.round(p.interval * ease * (rating === 3 ? 1.3 : 1)),
            );
  return { id, due: now + interval * 86400000, interval, repetitions, ease };
}
export function simulate(command: string): string {
  const c = command.trim().replace(/\s+/g, " ");
  const outputs: Record<string, string> = {
    help: "Доступно: pwd, ls, ls -la, whoami, uname -m, cat /etc/os-release, cat app.log, grep ERROR app.log, chmod 640 config.ini, stat -c %a config.ini, clear. Это модель, команды на устройстве не выполняются.",
    pwd: "/workspace",
    ls: "app.log  config.ini  data  README.md",
    "ls -la":
      "drwxr-xr-x data\n-rw-r----- config.ini\n-rw-r--r-- app.log\n-rw-r--r-- README.md",
    whoami: "student (симуляция)",
    "uname -m": "aarch64 (модель учебной VM)",
    "cat /etc/os-release":
      'NAME="Ubuntu"\nVERSION_ID="24.04"\n(учебная модель)',
    "cat app.log":
      "INFO application ready\nERROR database timeout\nINFO retry scheduled",
    "grep ERROR app.log": "ERROR database timeout",
    "chmod 640 config.ini":
      "В модели права уже 640. Для реальной проверки откройте лабораторию.",
    "stat -c %a config.ini": "640",
  };
  return (
    outputs[c] ??
    "Команда не входит в безопасную модель. Введите help. Для настоящего Linux откройте лабораторию."
  );
}
