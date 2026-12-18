import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Clock3,
  Code2,
  Monitor,
  RotateCcw,
  Terminal,
} from "lucide-react";
import {
  course,
  lessons,
  practiceLabs,
  sourceRoadmap,
  lessonCardId,
  lessonAreaLabel,
} from "../data";
import { db, saveAnswer, saveQuizAnswer } from "../storage";
import { Back, Empty, LessonNavigation, Meter, PageTitle, Row } from "../ui";
import { useAgent } from "../agent";
import { NoteEditor } from "./Library";
import { recommendLesson } from "../learning";
export function HomePage() {
  const [minutes, setMinutes] = useState(10);
  const agentTarget = useAgent();
  const data = useLiveQuery(async () => ({
    progress: await db.progress.toArray(),
    attempts: await db.attempts.toArray(),
    reviews: await db.reviews.toArray(),
    reports: await db.reports.toArray(),
  }));
  const progress = data?.progress ?? [];
  const completed = lessons.filter((l) =>
    progress.some((p) => p.id === l.id && p.completed),
  ).length;
  const diagnostic = progress.find((p) => p.id === "diagnostic");
  const current = recommendLesson(lessons, progress);
  const due = data?.reviews.filter((r) => r.due <= Date.now()).length ?? 0;
  const verified = new Set(
    data?.reports
      .filter(
        (r) => r.checks.every((c) => c.status === "passed") && !r.assisted,
      )
      .map((r) => r.labId),
  ).size;
  const today = new Date().toLocaleDateString("ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const weeks = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + i);
    return d;
  });
  return (
    <>
      <PageTitle
        title="Сегодня"
        description={today}
        action={
          <Link className="text-button" to="/settings">
            <ArrowDownToLine size={17} />
            Офлайн и данные
          </Link>
        }
      />
      <div className="home-layout">
        <div className="home-main">
          <section className="next-session">
            <div className="session-caption">
              <span className="module-chip">
                {diagnostic?.completed
                  ? String(current.module).padStart(2, "0")
                  : "Старт"}
              </span>
              <span>
                {diagnostic?.completed
                  ? course.modules.find((m) => m.id === current.module)?.name
                  : "Знакомство с академией"}
              </span>
            </div>
            <h2>
              {diagnostic?.completed
                ? current.title
                : "Ваш первый шаг в DevOps"}
            </h2>
            <p>
              {diagnostic?.completed
                ? current.summary
                : "Узнайте, что уже знакомо, и начните с подходящего места. Десять вопросов об основах Linux — без оценок и спешки."}
            </p>
            <div className="session-action">
              <Link
                className="button primary"
                to={
                  diagnostic?.completed
                    ? `/lesson/${current.id}`
                    : "/diagnostic"
                }
              >
                {diagnostic?.completed
                  ? "Продолжить обучение"
                  : diagnostic
                    ? "Продолжить диагностику"
                    : "Пройти диагностику"}
                <ArrowRight size={19} />
              </Link>
              <span className="duration">
                <Clock3 size={16} />
                {diagnostic?.completed ? current.minutes : 7} минут
              </span>
            </div>
            <div className="session-bottom">
              <span>Можно прерваться и продолжить</span>
              <span>Прогресс на устройстве</span>
            </div>
          </section>
          <section className="quick-session">
            <div className="section-heading">
              <h2>Сколько есть времени?</h2>
              <span className="muted">В дороге или дома</span>
            </div>
            <div
              className="time-selector"
              role="group"
              aria-label="Время занятия"
            >
              {[5, 10, 15, 30, 60, 120].map((n) => (
                <button
                  key={n}
                  aria-pressed={minutes === n}
                  className={minutes === n ? "active" : ""}
                  onClick={() => setMinutes(n)}
                >
                  {n}
                  <span>мин</span>
                </button>
              ))}
            </div>
            <div className="quick-footer">
              <span className="muted">
                {minutes < 30
                  ? "Короткая проверка основ Linux"
                  : "Практическая сессия за компьютером"}
              </span>
              <Link
                className="text-button"
                to={minutes < 30 ? `/quick?minutes=${minutes}` : "/practice"}
              >
                Начать занятие
                <ArrowRight size={17} />
              </Link>
            </div>
          </section>
          <section className="home-course">
            <div className="section-heading">
              <div>
                <span className="section-label">Ваш маршрут</span>
                <h2>От основ к первой работе</h2>
              </div>
              <Link className="text-button" to="/roadmap">
                Вся карта
                <ChevronRight size={17} />
              </Link>
            </div>
            <div className="course-stops">
              {course.modules.slice(0, 4).map((m) => (
                <Row
                  key={m.id}
                  to={`/learn?module=${m.id}`}
                  code={String(m.id).padStart(2, "0")}
                  title={m.name}
                  description={m.description}
                  end={`${lessons.filter((l) => l.module === m.id && progress.some((p) => p.id === l.id && p.completed)).length} / ${lessons.filter((l) => l.module === m.id).length}`}
                />
              ))}
            </div>
            <div className="course-progress">
              <Meter value={completed} max={lessons.length} />
              <span>
                {completed} из {lessons.length} уроков завершено
              </span>
            </div>
          </section>
          <Link className="desktop-prompt" to="/practice">
            <Terminal size={26} />
            <div>
              <h3>Время настоящей практики</h3>
              <p>Ubuntu, рабочая задача и проверка результата.</p>
            </div>
            <ArrowRight size={20} />
          </Link>
        </div>
        <aside className="home-side">
          <section className="side-section">
            <h2>Шаг за шагом</h2>
            <div className="daily-number">
              {completed}
              <span> / {lessons.length} уроков</span>
            </div>
            <Meter value={completed} max={lessons.length} />
            <div className="week-dots">
              {weeks.map((d, i) => {
                const active = data?.attempts.some(
                  (a) => new Date(a.at).toDateString() === d.toDateString(),
                );
                return (
                  <div
                    key={i}
                    className={
                      d.toDateString() === new Date().toDateString()
                        ? "today"
                        : ""
                    }
                  >
                    <span>{["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"][i]}</span>
                    <i className={active ? "filled" : ""}>
                      {active ? <Check size={12} /> : null}
                    </i>
                  </div>
                );
              })}
            </div>
            <p className="small muted">
              Каждое занятие имеет значение. Без штрафов за пропуски.
            </p>
          </section>
          <section className="side-section">
            <div className="section-heading">
              <h2>Освежить знания</h2>
              <RotateCcw size={18} />
            </div>
            <p>
              {due
                ? `${due} карточек ждут повторения`
                : "Начните собирать уверенные знания"}
            </p>
            <Link className="button secondary full" to="/flashcards">
              {due ? "Повторить карточки" : "Открыть карточки"}
              <ArrowRight size={17} />
            </Link>
          </section>
          <section className="side-section environment-summary">
            <Monitor size={23} />
            <h2>Учебное окружение</h2>
            <p>
              {agentTarget ? `Агент: ${agentTarget}` : "Агент не подключён"}
            </p>
            <Link className="text-button" to="/environment">
              Настроить окружение
              <ChevronRight size={16} />
            </Link>
            <div className="side-divider" />
            <span className="section-label">Практический опыт</span>
            <p>
              <strong>{verified}</strong> подтверждённых задач
            </p>
            <span className="small muted">
              Навыки растут вместе с практикой.
            </span>
          </section>
          <div className="quiet-note">
            <BookOpen size={18} />
            <p>
              На телефоне — знания.
              <br />
              За компьютером — опыт.
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
export function ModulesRoadmap() {
  const progress = useLiveQuery(() => db.progress.toArray()) ?? [];
  return (
    <>
      <div className="notice">
        {lessons.length} уроков во всех {course.modules.length} модулях. Новые
        авторские материалы проходят рецензию. Реальные автоматические проверки
        пока доступны для Linux; практикумы других уроков проверяются
        самостоятельно.
      </div>
      <div className="roadmap-list">
        {course.modules.map((m) => (
          <section
            className={`roadmap-module ${m.id === 1 ? "available" : ""}`}
            key={m.id}
          >
            <span className="roadmap-number">
              {String(m.id).padStart(2, "0")}
            </span>
            <div>
              <div className="section-heading">
                <h2>{m.name}</h2>
                <span className="status-tag success">
                  {lessons.filter((l) => l.module === m.id).length} уроков
                </span>
              </div>
              <p className="muted">{m.description}</p>
              <div className="topic-list">
                {m.topics.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
              {lessons.some((l) => l.module === m.id) ? (
                <>
                  <Meter
                    value={
                      lessons.filter(
                        (l) =>
                          l.module === m.id &&
                          progress.some((p) => p.id === l.id && p.completed),
                      ).length
                    }
                    max={lessons.filter((l) => l.module === m.id).length}
                  />
                  <Link className="text-button" to={`/learn?module=${m.id}`}>
                    Перейти к урокам
                    <ArrowRight size={17} />
                  </Link>
                </>
              ) : m.id === 0 ? (
                <Link className="text-button" to="/environment">
                  Подготовить окружение
                  <ArrowRight size={17} />
                </Link>
              ) : null}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
export function LearnPage() {
  const [query, setQuery] = useState("");
  const [params, setParams] = useSearchParams();
  const area = params.get("area") ?? "all";
  const module = params.get("module");
  const progress = useLiveQuery(() => db.progress.toArray()) ?? [];
  const areas = [
    ...new Set([
      ...sourceRoadmap.areas.map((a) => a.id),
      "onboarding",
      "python",
      "security",
      "sre",
    ]),
  ];
  const filtered = lessons.filter(
    (l) =>
      (area === "all" || l.area === area) &&
      (module === null || l.module === Number(module)) &&
      [
        l.title,
        l.command.syntax,
        lessonAreaLabel(l.area),
        ...(l.sections ?? []).map((s) => s.title),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <>
      <PageTitle
        title="Уроки DevOps"
        description={`${lessons.length} уроков: от первых команд до Kubernetes, доставки и надёжности.`}
        action={
          <Link className="button secondary" to="/diagnostic">
            Входная диагностика
          </Link>
        }
      />
      <div className="toolbar">
        <input
          aria-label="Поиск уроков"
          placeholder="Найти тему или команду…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          aria-label="Технология"
          value={area}
          onChange={(e) => {
            const next = new URLSearchParams(params);
            next.delete("module");
            if (e.target.value === "all") next.delete("area");
            else next.set("area", e.target.value);
            setParams(next);
          }}
        >
          <option value="all">Все технологии</option>
          {areas.map((a) => (
            <option key={a} value={a}>
              {lessonAreaLabel(a)}
            </option>
          ))}
        </select>
      </div>
      <div className="lesson-catalog-summary">
        <span>
          {filtered.length} уроков
          {module !== null
            ? ` · Модуль ${String(module).padStart(2, "0")}`
            : ""}
        </span>
        {module !== null && (
          <Link className="text-button" to="/learn">
            Все модули
          </Link>
        )}
      </div>
      <p className="small muted curriculum-note">
        Новые материалы — авторские черновики с заданиями и критериями
        самопроверки. Проверка понимания и настоящая лаборатория учитываются
        отдельно.
      </p>
      <div className="panel lesson-list">
        {filtered.map((l, i) => (
          <Row
            key={l.id}
            to={`/lesson/${l.id}`}
            code={
              progress.some((p) => p.id === l.id && p.completed) ? (
                <Check size={19} />
              ) : (
                String(i + 1).padStart(2, "0")
              )
            }
            title={l.title}
            description={`${lessonAreaLabel(l.area)} · ${l.sourceGroup ?? l.command.syntax}`}
            end={`${l.minutes} мин`}
          />
        ))}
      </div>
      {!filtered.length && <Empty>По запросу ничего не найдено.</Empty>}
    </>
  );
}
export function LessonPage() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const lesson = lessons.find((l) => l.id === id);
  const progress = useLiveQuery(() => db.progress.get(id ?? ""), [id]);
  const [selected, setSelected] = useState<number>();
  const [result, setResult] = useState<boolean>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const savedStep = Math.min(progress?.step ?? 0, 3);
  const requestedStep = params.get("step");
  const parsedStep = requestedStep === null ? NaN : Number(requestedStep);
  const step =
    Number.isInteger(parsedStep) && parsedStep >= 0 && parsedStep <= savedStep
      ? parsedStep
      : savedStep;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);
  if (!lesson)
    return (
      <Empty>
        Урок не найден. <Link to="/learn">Откройте список уроков.</Link>
      </Empty>
    );
  const index = lessons.indexOf(lesson);
  const previous = lessons[index - 1];
  const next = lessons[index + 1];
  const quizPassed = Boolean(progress?.completed);
  const selectedAnswer = quizPassed ? lesson.quiz.answer : selected;
  const related = practiceLabs.find((l) => l.prerequisite === lesson.id);
  function viewStep(value: number) {
    const updated = new URLSearchParams(params);
    if (value === savedStep) updated.delete("step");
    else updated.set("step", String(value));
    setParams(updated);
    setError("");
  }
  function resumeSavedStep() {
    if (!params.has("step")) return;
    const updated = new URLSearchParams(params);
    updated.delete("step");
    setParams(updated, { replace: true });
  }
  async function advance() {
    if (step < savedStep) {
      viewStep(step + 1);
      return;
    }
    resumeSavedStep();
    setBusy(true);
    try {
      await db.transaction("rw", db.progress, async () => {
        const existing = await db.progress.get(lesson!.id);
        if (existing && (existing.completed || existing.step !== step))
          throw new Error("В другой вкладке уже сохранён следующий шаг.");
        await db.progress.put({
          id: lesson!.id,
          step: step + 1,
          completed: false,
          updatedAt: Date.now(),
        });
      });
    } catch {
      setError("Не удалось сохранить прогресс. Попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  }
  async function answer() {
    if (selected === undefined) return;
    resumeSavedStep();
    setBusy(true);
    try {
      const correct = selected === lesson!.quiz.answer;
      await saveAnswer(
        lesson!.id,
        selected,
        correct,
        correct,
        correct ? 3 : 2,
        lessonCardId(lesson!.id),
      );
      setResult(correct);
    } catch {
      setError("Не удалось сохранить ответ. Попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="reading-width">
      <Back />
      <LessonNavigation
        label="Другие уроки — начало"
        previous={
          previous
            ? { to: `/lesson/${previous.id}?step=0`, title: previous.title }
            : undefined
        }
        next={
          next
            ? { to: `/lesson/${next.id}?step=0`, title: next.title }
            : undefined
        }
      />
      <div className="lesson-meta">
        <span>
          Модуль {String(lesson.module).padStart(2, "0")} ·{" "}
          {lessonAreaLabel(lesson.area)}
        </span>
        <span>
          <Clock3 size={15} />
          {lesson.minutes} мин · {lesson.priority}
        </span>
      </div>
      <PageTitle title={lesson.title} />
      {lesson.status === "draft" && (
        <p className="lesson-draft-note">
          Авторский материал · рецензия в процессе
        </p>
      )}
      {Boolean(lesson.prerequisites?.length) && (
        <div className="lesson-prerequisites">
          <span>Перед уроком:</span>
          {lesson.prerequisites?.map((id) => (
            <Link className="text-button" key={id} to={`/lesson/${id}`}>
              {lessons.find((l) => l.id === id)?.title ?? id}
            </Link>
          ))}
        </div>
      )}
      <nav className="step-tabs" aria-label="Шаги урока">
        {["Теория", "Команда", "Проверка", "Итог"].map((s, i) => (
          <button
            key={s}
            type="button"
            className={step === i ? "active" : ""}
            disabled={i > savedStep || busy}
            aria-current={step === i ? "step" : undefined}
            onClick={() => viewStep(i)}
          >
            {i + 1}. {s}
          </button>
        ))}
      </nav>
      {step === 0 && (
        <article className="lesson-body panel">
          <h2>📘 [ТЕОРИЯ]</h2>
          {lesson.theory.map((p) => (
            <p key={p}>{p}</p>
          ))}
          {lesson.sections?.map((section, i) => (
            <section
              className="lesson-topic-section"
              key={section.topicId ?? section.title}
              id={`lesson-topic-${i}`}
            >
              <h3>{section.title}</h3>
              <p>{section.text}</p>
            </section>
          ))}
          <div className="callout">
            <h3>🧠 [ЗАПОМНИТЬ]</h3>
            <p>{lesson.remember}</p>
          </div>
          <h3>🏢 [РЕАЛЬНАЯ РАБОТА]</h3>
          <p>{lesson.work}</p>
          <h3>🔐 [БЕЗОПАСНОСТЬ]</h3>
          <p>{lesson.risk}</p>
        </article>
      )}
      {step === 1 && (
        <article className="lesson-body panel">
          <h2>⚙️ [КОМАНДА]</h2>
          <p>{lesson.command.purpose}</p>
          <pre>
            <code>{lesson.command.syntax}</code>
          </pre>
          <h3>Каждый аргумент</h3>
          <p>{lesson.command.arguments}</p>
          <h3>Пример</h3>
          <pre>
            <code>{lesson.command.example}</code>
          </pre>
          <h3>Ожидаемый результат</h3>
          <p>{lesson.command.output}</p>
          <div className="callout warning">
            <h3>❌ [ОШИБКА]</h3>
            <p>{lesson.command.mistake}</p>
          </div>
          <h3>📚 [ДОКУМЕНТАЦИЯ]</h3>
          <a
            className="text-button"
            href={lesson.reference}
            target="_blank"
            rel="noreferrer"
          >
            Официальная документация
            <ArrowRight size={17} />
          </a>
          {lesson.practice && (
            <div className="lesson-practice">
              <h2>💻 [ПРАКТИКА]</h2>
              <p className="small muted">
                Среда: {lesson.practice.environment}
              </p>
              <p>{lesson.practice.task}</p>
              <h3>✅ Критерии самостоятельной проверки</h3>
              <ul>
                {lesson.practice.criteria.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
              <p className="small muted">
                Это самостоятельный практикум. Автоматический валидатор для него
                пока не подключён; просмотр урока и ответы на вопросы не
                засчитывают практику.
              </p>
            </div>
          )}
        </article>
      )}
      {step === 2 && (
        <section className="panel exercise">
          <h2>✅ [ПРОВЕРКА]</h2>
          <h3>{lesson.quiz.prompt}</h3>
          <div className="answer-options">
            {lesson.quiz.options.map((o, i) => (
              <button
                key={o}
                className={selectedAnswer === i ? "selected" : ""}
                aria-pressed={selectedAnswer === i}
                disabled={quizPassed || result !== undefined}
                onClick={() => setSelected(i)}
              >
                <span>{i + 1}</span>
                {o}
                {selectedAnswer === i && <Check size={18} />}
              </button>
            ))}
          </div>
          {quizPassed && (
            <div className="feedback">
              <h3>Проверка уже пройдена</h3>
              <p>{lesson.quiz.explanation}</p>
            </div>
          )}
          {!quizPassed && result === false && (
            <div className="feedback warning">
              <h3>Попробуйте ещё раз</h3>
              <p>{lesson.quiz.explanation}</p>
              <p>Тема добавлена в повторение.</p>
              <button
                className="text-button"
                onClick={() => {
                  setResult(undefined);
                  setSelected(undefined);
                }}
              >
                Повторить вопрос
              </button>
            </div>
          )}
          {!quizPassed && result === undefined && (
            <button
              className="button primary"
              disabled={selected === undefined || busy}
              onClick={() => void answer()}
            >
              Проверить ответ
            </button>
          )}
        </section>
      )}
      {step === 3 && (
        <section className="panel lesson-complete">
          <span className="complete-icon">
            <Check size={30} />
          </span>
          <h2>Ещё один шаг сделан</h2>
          <p>
            Теория по теме «{lesson.title}» завершена.{" "}
            {lesson.practice
              ? "Вернитесь к заданию и проверьте результат по критериям."
              : "Закрепите её в настоящем Linux."}
          </p>
          <div className="button-row">
            {related && (
              <Link className="button primary" to={`/lab/${related.id}`}>
                К практике
                <Terminal size={18} />
              </Link>
            )}
            {next && (
              <Link className="button secondary" to={`/lesson/${next.id}`}>
                Следующий урок
                <ArrowRight size={18} />
              </Link>
            )}
          </div>
          <p className="small muted">
            Просмотр теории не подтверждает практический навык.
          </p>
          {lesson.practice && (
            <details className="completed-practice">
              <summary>Задание для закрепления</summary>
              <p>{lesson.practice.task}</p>
              <ul>
                {lesson.practice.criteria.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
              <p className="small muted">
                Самостоятельная проверка в среде: {lesson.practice.environment}.
              </p>
            </details>
          )}
        </section>
      )}
      {lesson.sections && (
        <NoteEditor
          id={`lesson-note-${lesson.id}`}
          label="📝 [КОНСПЕКТ] Ваши выводы по теме"
        />
      )}
      {error && (
        <p role="alert" className="error-text">
          {error}
        </p>
      )}
      <div className="lesson-actions">
        {step > 0 && (
          <button
            className="button secondary"
            disabled={busy}
            onClick={() => viewStep(step - 1)}
          >
            <ArrowLeft size={18} />
            Назад
          </button>
        )}
        <span className="muted">
          {step < savedStep
            ? "Повторение — прогресс сохранён"
            : "Сохраняем после каждого шага"}
        </span>
        {step < 2 && (
          <button
            className="button primary"
            disabled={busy}
            onClick={() => void advance()}
          >
            Далее
            <ArrowRight size={18} />
          </button>
        )}
        {step === 2 && quizPassed && (
          <button className="button primary" onClick={() => viewStep(3)}>
            К итогу
            <ArrowRight size={18} />
          </button>
        )}
      </div>
      <LessonNavigation
        label="Другие уроки — конец"
        previous={
          previous
            ? { to: `/lesson/${previous.id}?step=0`, title: previous.title }
            : undefined
        }
        next={
          next
            ? { to: `/lesson/${next.id}?step=0`, title: next.title }
            : undefined
        }
      />
    </div>
  );
}
export function QuizPage({ diagnostic = false }: { diagnostic?: boolean }) {
  const [params] = useSearchParams();
  const minutes = Math.max(
    5,
    Math.min(15, Number(params.get("minutes")) || 10),
  );
  const questions = diagnostic
    ? course.diagnostic
    : lessons.slice(0, Math.floor(minutes / 2)).map((l) => l.quiz);
  const id = diagnostic ? "diagnostic" : `quick-${minutes}`;
  const progress = useLiveQuery(() => db.progress.get(id), [id]);
  const [selected, setSelected] = useState<number>();
  const [feedback, setFeedback] = useState<{
    question: (typeof questions)[number];
    correct: boolean;
    index: number;
  }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const step = progress?.step ?? 0;
  const question = feedback?.question ?? questions[step];
  const attempts =
    useLiveQuery(
      () => db.attempts.where("lessonId").equals(id).sortBy("at"),
      [id],
    ) ?? [];
  async function answer() {
    if (selected === undefined || !question || busy) return;
    setBusy(true);
    try {
      const correct = selected === question.answer;
      const card = lessons.find((l) => l.quiz.id === question.id);
      await saveQuizAnswer(
        id,
        step,
        selected,
        correct,
        questions.length,
        card ? lessonCardId(card.id) : undefined,
      );
      setFeedback({ question, correct, index: step });
    } catch {
      setError(
        "Ответ не сохранён. Если вопрос уже пройден в другой вкладке, перезагрузите страницу.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function restart() {
    await db.progress.delete(id);
    setSelected(undefined);
    setFeedback(undefined);
  }
  const score = attempts
    .slice(-questions.length)
    .filter((a) => a.correct).length;
  return (
    <div className="reading-width">
      <Back to="/">На главную</Back>
      <PageTitle
        title={diagnostic ? "Проверим основы" : "Короткое занятие"}
        description={
          diagnostic
            ? "Это точка старта, а не экзамен. Можно вернуться позже."
            : `${minutes} минут на основы Linux`
        }
      />
      <Meter value={Math.min(step, questions.length)} max={questions.length} />
      {!question ? (
        <section className="panel lesson-complete">
          <Check size={32} />
          <h2>Занятие завершено</h2>
          <p>
            Верных ответов: {score} из {questions.length}. Ошибки добавлены в
            повторение.
          </p>
          <p>
            {score >= questions.length * 0.8
              ? "Основы уже знакомы. Закрепите их лабораторией."
              : "Начните с первого урока и закрепляйте каждую тему практикой."}
          </p>
          <div className="button-row">
            <Link className="button primary" to="/learn">
              Перейти к Linux
              <ArrowRight size={18} />
            </Link>
            {!diagnostic && (
              <button
                className="button secondary"
                onClick={() => void restart()}
              >
                Повторить занятие
              </button>
            )}
          </div>
        </section>
      ) : (
        <section className="panel exercise">
          <span className="muted">
            Вопрос {(feedback?.index ?? step) + 1} из {questions.length}
          </span>
          <h2>{question.prompt}</h2>
          <div className="answer-options">
            {question.options.map((o, i) => (
              <button
                key={o}
                disabled={Boolean(feedback) || busy}
                className={selected === i ? "selected" : ""}
                aria-pressed={selected === i}
                onClick={() => setSelected(i)}
              >
                <span>{i + 1}</span>
                {o}
              </button>
            ))}
          </div>
          {feedback ? (
            <>
              <div
                className={`feedback ${feedback.correct ? "success" : "warning"}`}
              >
                <h3>{feedback.correct ? "Верно" : "Есть что освежить"}</h3>
                <p>{question.explanation}</p>
              </div>
              <button
                className="button primary"
                onClick={() => {
                  setSelected(undefined);
                  setFeedback(undefined);
                }}
              >
                Далее
                <ArrowRight size={18} />
              </button>
            </>
          ) : (
            <button
              className="button primary"
              disabled={selected === undefined || busy}
              onClick={() => void answer()}
            >
              Проверить ответ
            </button>
          )}
        </section>
      )}
      {error && <p role="alert">{error}</p>}
      <Link className="text-button" to="/terminal">
        <Code2 size={18} />
        Попробовать симулятор команд
      </Link>
    </div>
  );
}
