import { useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Download,
  FileText,
  RotateCcw,
} from "lucide-react";
import { course, lessons, labs } from "../data";
import { db, download } from "../storage";
import { schedule } from "../learning";
import { Empty, Meter, PageTitle } from "../ui";
import type { Task } from "../../../packages/shared/schema";
export function CardsPage() {
  const reviews = useLiveQuery(() => db.reviews.toArray());
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const queue = course.cards.filter((c) => {
    const r = reviews?.find((r) => r.id === c.id);
    return !r || r.due <= Date.now();
  });
  const card = queue[0];
  async function rate(rating: 0 | 1 | 2 | 3) {
    if (!card || busy) return;
    setBusy(true);
    try {
      await db.reviews.put(
        schedule(
          card.id,
          reviews?.find((r) => r.id === card.id),
          rating,
        ),
      );
      setShow(false);
    } catch {
      setError("Не удалось сохранить повторение.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageTitle
        title="Карточки"
        description="Команды и понятия, которые остаются в памяти."
        action={
          <span className="count-label">
            {queue.length} к изучению и повторению
          </span>
        }
      />
      <div className="reading-width">
        {!reviews ? (
          <Empty>Загружаем карточки…</Empty>
        ) : !card ? (
          <section className="panel lesson-complete">
            <Check size={30} />
            <h2>На сегодня всё</h2>
            <p>
              Карточки вернутся, когда подойдёт время. Продолжайте
              практиковаться.
            </p>
            <Link className="button primary" to="/practice">
              К практике
              <ArrowRight size={18} />
            </Link>
          </section>
        ) : (
          <>
            <section className="flashcard panel">
              <span className="section-label">{card.topic}</span>
              <h2>{card.front}</h2>
              {show ? (
                <div className="card-answer">
                  <p>{card.back}</p>
                </div>
              ) : (
                <button
                  className="button secondary"
                  onClick={() => setShow(true)}
                >
                  Показать ответ
                </button>
              )}
            </section>
            {show && (
              <div className="review-actions">
                {(["Не помню", "Сложно", "Помню", "Легко"] as const).map(
                  (text, i) => (
                    <button
                      className="button secondary"
                      key={text}
                      disabled={busy}
                      onClick={() => void rate(i as 0 | 1 | 2 | 3)}
                    >
                      {text}
                      <small>
                        {i === 0
                          ? "Через минуту"
                          : i === 1
                            ? "Через день"
                            : "По интервалу"}
                      </small>
                    </button>
                  ),
                )}
              </div>
            )}
            <p className="small muted">
              Оценивайте, удалось ли вспомнить ответ до раскрытия. «Не помню»
              возвращает карточку через минуту.
            </p>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
    </>
  );
}
export function InterviewPage() {
  const [index, setIndex] = useState(0);
  const [show, setShow] = useState(false);
  const item = course.interviews[index];
  return (
    <>
      <PageTitle
        title="Собеседование"
        description="Научитесь объяснять решения, а не только вспоминать команды."
      />
      <div className="reading-width">
        <div className="panel interview">
          <span className="section-label">
            Linux · {index + 1} из {course.interviews.length}
          </span>
          <h2>{item.question}</h2>
          <p className="muted">
            Сначала ответьте своими словами. Приведите пример из лаборатории.
          </p>
          {show ? (
            <div className="callout">
              <h3>Ориентир для самопроверки</h3>
              <p>{item.answer}</p>
            </div>
          ) : (
            <button className="button secondary" onClick={() => setShow(true)}>
              Открыть ориентир
            </button>
          )}
          <NoteEditor key={item.id} id={item.id} label="Ваш ответ" />
          <div className="lesson-actions">
            <button
              className="text-button"
              disabled={index === 0}
              onClick={() => {
                setIndex(index - 1);
                setShow(false);
              }}
            >
              Предыдущий
            </button>
            <button
              className="button primary"
              onClick={() => {
                setIndex((index + 1) % course.interviews.length);
                setShow(false);
              }}
            >
              Следующий вопрос
              <ArrowRight size={18} />
            </button>
          </div>
          <p className="small muted">
            Самопроверка не является экспертной аттестацией.
          </p>
        </div>
      </div>
    </>
  );
}
export function NoteEditor({
  id,
  label = "📝 [КОНСПЕКТ]",
}: {
  id: string;
  label?: string;
}) {
  const note = useLiveQuery(() => db.notes.get(id), [id]);
  const [draft, setDraft] = useState<string>();
  const [state, setState] = useState("");
  async function save() {
    try {
      await db.notes.put({
        id,
        text: draft ?? note?.text ?? "",
        updatedAt: Date.now(),
      });
      setState("Сохранено на устройстве");
    } catch {
      setState("Ошибка сохранения. Повторите попытку.");
    }
  }
  return (
    <div className="note-editor">
      <label htmlFor={`note-${id}`}>{label}</label>
      <textarea
        id={`note-${id}`}
        rows={6}
        placeholder="Сформулируйте своими словами. Запишите наблюдения, команды и вопросы…"
        value={draft ?? note?.text ?? ""}
        onChange={(e) => {
          setDraft(e.target.value);
          setState("Есть несохранённые изменения");
        }}
      />
      <div className="note-controls">
        <span className="small muted" role="status">
          {state}
        </span>
        <button className="button secondary" onClick={() => void save()}>
          Сохранить заметку
        </button>
      </div>
    </div>
  );
}
export function KnowledgePage() {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<"commands" | "notes">("commands");
  const notes = useLiveQuery(() => db.notes.toArray()) ?? [];
  return (
    <>
      <PageTitle
        title="База знаний"
        description="Личная шпаргалка инженера. Команды, объяснения и ваши заметки."
      />
      <div className="toolbar">
        <div className="segmented">
          <button
            className={tab === "commands" ? "active" : ""}
            onClick={() => setTab("commands")}
          >
            Команды
          </button>
          <button
            className={tab === "notes" ? "active" : ""}
            onClick={() => setTab("notes")}
          >
            Конспекты
          </button>
        </div>
        <input
          aria-label="Поиск по базе знаний"
          placeholder="Поиск по командам…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      {tab === "commands" ? (
        <div className="panel command-list">
          {lessons
            .filter((l) =>
              (l.command.syntax + l.title)
                .toLowerCase()
                .includes(query.toLowerCase()),
            )
            .map((l) => (
              <Link className="command-row" key={l.id} to={`/lesson/${l.id}`}>
                <code>{l.command.syntax}</code>
                <span>{l.command.purpose}</span>
                <ChevronRight size={17} />
              </Link>
            ))}
        </div>
      ) : (
        <div className="reading-width">
          <NoteEditor id="personal-notes" label="Личный инженерный журнал" />
          {notes
            .filter(
              (n) =>
                n.id !== "personal-notes" &&
                !n.id.startsWith("hints-") &&
                n.text.includes(query),
            )
            .map((n) => (
              <section className="panel saved-note" key={n.id}>
                <div className="section-heading">
                  <h3>
                    {labs.find((l) => l.id === n.id)?.title ??
                      lessons.find((l) => `lesson-note-${l.id}` === n.id)
                        ?.title ??
                      course.interviews.find((q) => q.id === n.id)?.question ??
                      n.id}
                  </h3>
                  <FileText size={18} />
                </div>
                <p className="preserve-space">{n.text}</p>
              </section>
            ))}
        </div>
      )}
    </>
  );
}
export function StatsPage() {
  const data = useLiveQuery(async () => ({
    progress: await db.progress.toArray(),
    attempts: await db.attempts.toArray(),
    reports: await db.reports.toArray(),
    reviews: await db.reviews.toArray(),
  }));
  const done = lessons.filter((l) =>
    data?.progress.some((p) => p.id === l.id && p.completed),
  ).length;
  const reports = data?.reports ?? [];
  const solved = new Set(
    reports
      .filter((r) => r.checks.every((c) => c.status === "passed"))
      .map((r) => r.labId),
  );
  const independent = new Set(
    reports
      .filter(
        (r) => r.checks.every((c) => c.status === "passed") && !r.assisted,
      )
      .map((r) => r.labId),
  );
  const attempts = data?.attempts ?? [];
  const linuxDone = lessons.filter(
    (l) =>
      l.module === 1 &&
      data?.progress.some((p) => p.id === l.id && p.completed),
  ).length;
  const level = independent.size ? 3 : solved.size ? 2 : linuxDone ? 1 : 0;
  return (
    <>
      <PageTitle
        title="Ваш прогресс"
        description="Понимание и практические навыки учитываются отдельно."
      />
      <div className="stat-summary">
        <div>
          <strong>
            {done}
            <small> / {lessons.length}</small>
          </strong>
          <span>уроков завершено</span>
        </div>
        <div>
          <strong>{independent.size}</strong>
          <span>задач без полного решения</span>
        </div>
        <div>
          <strong>{solved.size - independent.size}</strong>
          <span>задач с помощью</span>
        </div>
        <div>
          <strong>
            {attempts.length
              ? Math.round(
                  (attempts.filter((a) => a.correct).length / attempts.length) *
                    100,
                )
              : 0}
            %
          </strong>
          <span>точность ответов</span>
        </div>
      </div>
      <section className="panel skill-panel">
        <div className="section-heading">
          <h2>Linux System Administration</h2>
          <strong>{level} / 5</strong>
        </div>
        <Meter value={level} max={5} />
        <p>
          {
            [
              "Пока не знакомы — начните с первого урока.",
              "Понимаете назначение — теория уже есть.",
              "Выполняете с помощью — закрепляйте самостоятельностью.",
              "Есть самостоятельная практика — развивайте диагностику.",
            ][level]
          }
        </p>
        <p className="small muted">
          Уровни 4–5 требуют отдельной аттестации: самостоятельной диагностики и
          применения в новой ситуации. Просмотры и серия занятий их не повышают.
        </p>
      </section>
      <section className="panel">
        <h2>Теория по модулям</h2>
        <div className="module-theory-progress">
          {course.modules.map((m) => {
            const items = lessons.filter((l) => l.module === m.id);
            const completed = items.filter((l) =>
              data?.progress.some((p) => p.id === l.id && p.completed),
            ).length;
            return (
              <Link key={m.id} to={`/learn?module=${m.id}`}>
                <span>{m.name}</span>
                <strong>
                  {completed} / {items.length}
                </strong>
              </Link>
            );
          })}
        </div>
        <p className="small muted">
          Выполненные теоретические уроки других технологий не повышают
          практический уровень Linux.
        </p>
      </section>
      <section className="panel">
        <h2>Что освежить</h2>
        {data?.reviews.filter((r) => r.due <= Date.now()).length ? (
          <Link className="text-button" to="/flashcards">
            <RotateCcw size={17} />
            {data.reviews.filter((r) => r.due <= Date.now()).length} карточек к
            повторению
            <ArrowRight size={17} />
          </Link>
        ) : (
          <p className="muted">Срочных повторений пока нет.</p>
        )}
      </section>
    </>
  );
}
export function PortfolioPage() {
  const data = useLiveQuery(async () => ({
    notes: await db.notes.toArray(),
    reports: await db.reports.toArray(),
    progress: await db.progress.toArray(),
  }));
  function exportMarkdown() {
    const passed =
      data?.reports.filter((r) =>
        r.checks.every((c) => c.status === "passed"),
      ) ?? [];
    const text = [
      "# DevOps Academy — Learning Progress",
      `Экспорт: ${new Date().toISOString()}`,
      "## Теория",
      ...lessons
        .filter((l) => data?.progress.some((p) => p.id === l.id && p.completed))
        .map((l) => `- ${l.title}`),
      "## Фактические проверки",
      ...passed.map(
        (r) =>
          `- ${r.labId}: ${r.assisted ? "с помощью полного решения" : "без полного решения"}, ${new Date(r.at).toISOString()}, target: ${r.target}`,
      ),
      "## Заметки",
      ...(data?.notes
        .filter((n) => n.text)
        .map((n) => `### ${n.id}\n\n${n.text}`) ?? []),
      "\nЛокальные отчёты не являются независимой сертификацией.",
    ].join("\n\n");
    download("LEARNING_PROGRESS.md", text, "text/markdown");
  }
  return (
    <>
      <PageTitle
        title="Портфолио"
        description="Собирайте собственные результаты. Каждый артефакт — из вашей практики."
        action={
          <button className="button secondary" onClick={exportMarkdown}>
            <Download size={18} />
            Экспорт Markdown
          </button>
        }
      />
      <section className="portfolio-project panel">
        <span className="module-chip">Сквозной проект</span>
        <h2>VoteOps Platform</h2>
        <p>
          Путь приложения: Linux → контейнеры → CI/CD → Kubernetes → мониторинг.
          Сейчас готовим инженерные основы. Исходники Voting App пока не
          включены; лицензия, зависимости и ARM64 будут проверены перед
          интеграцией.
        </p>
        <div className="architecture-flow">
          <span>Подготовка Linux</span>
          <ArrowRight size={18} />
          <span>Контейнеризация</span>
          <ArrowRight size={18} />
          <span>Надёжная платформа</span>
        </div>
      </section>
      <div className="panel">
        <div className="section-heading">
          <h2>Результаты лабораторий</h2>
          <span className="muted">{data?.reports.length ?? 0} отчётов</span>
        </div>
        {data?.reports.length ? (
          data.reports.map((r) => (
            <div className="report-row" key={r.id}>
              <div>
                <strong>{r.labId}</strong>
                <p className="muted small">
                  {new Date(r.at).toLocaleString("ru-RU")} ·{" "}
                  {r.assisted ? "С помощью" : "Без полного решения"}
                </p>
              </div>
              <span
                className={`status-tag ${r.checks.every((c) => c.status === "passed") ? "success" : ""}`}
              >
                {r.checks.every((c) => c.status === "passed")
                  ? "Passed"
                  : "Требует работы"}
              </span>
              <button
                className="icon-button"
                aria-label={`Скачать отчёт ${r.labId}`}
                onClick={() =>
                  download(`${r.labId}.json`, JSON.stringify(r, null, 2))
                }
              >
                <Download size={18} />
              </button>
            </div>
          ))
        ) : (
          <Empty>
            <BookOpen size={24} />
            <p>
              Здесь появятся настоящие отчёты проверок. Начните первую
              лабораторию.
            </p>
            <Link className="text-button" to="/practice">
              Открыть практику
              <ArrowRight size={17} />
            </Link>
          </Empty>
        )}
      </div>
    </>
  );
}
export function BoardPage() {
  const tasks = useLiveQuery(() => db.tasks.toArray()) ?? [];
  const reports = useLiveQuery(() => db.reports.toArray()) ?? [];
  const [message, setMessage] = useState("");
  const statuses: Task["status"][] = [
    "Backlog",
    "To Do",
    "In Progress",
    "Review",
    "Blocked",
    "Done",
  ];
  async function move(id: string, status: Task["status"]) {
    if (
      status === "Done" &&
      !reports.some(
        (r) => r.labId === id && r.checks.every((c) => c.status === "passed"),
      )
    ) {
      setMessage(`${id}: сначала нужен успешный отчёт проверки.`);
      return;
    }
    try {
      await db.tasks.put({ id, status });
      setMessage("Статус сохранён.");
    } catch {
      setMessage("Не удалось сохранить статус.");
    }
  }
  return (
    <>
      <PageTitle
        title="Рабочая доска"
        description="NorthStack Technologies · Ваши первые инженерные задачи"
      />
      <div className="notice">
        DevOps Intern: берите задачу, выполняйте лабораторию, прикладывайте
        проверку. Done доступен после успешного отчёта.
      </div>
      <div className="board">
        {statuses.map((status) => (
          <section className="board-column" key={status}>
            <h2>
              {status}
              <span>
                {
                  labs
                    .slice(0, 6)
                    .filter(
                      (l) =>
                        (tasks.find((t) => t.id === l.id)?.status ??
                          "Backlog") === status,
                    ).length
                }
              </span>
            </h2>
            {labs
              .slice(0, 6)
              .filter(
                (l) =>
                  (tasks.find((t) => t.id === l.id)?.status ?? "Backlog") ===
                  status,
              )
              .map((l) => (
                <article className="board-task" key={l.id}>
                  <span className="small muted">
                    {l.id} · {l.priority}
                  </span>
                  <Link to={`/lab/${l.id}`}>
                    <h3>{l.title}</h3>
                  </Link>
                  <p className="small muted">От Senior DevOps</p>
                  <label className="sr-only" htmlFor={`status-${l.id}`}>
                    Статус {l.id}
                  </label>
                  <select
                    id={`status-${l.id}`}
                    value={status}
                    onChange={(e) =>
                      void move(l.id, e.target.value as Task["status"])
                    }
                  >
                    {statuses.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </article>
              ))}
          </section>
        ))}
      </div>
      <p role="status">{message}</p>
    </>
  );
}
