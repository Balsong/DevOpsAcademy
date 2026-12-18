import { useState } from "react";
import { Link, Route, Routes, useParams, useLocation } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowRight, BookOpen, Terminal, Network } from "lucide-react";
import { z } from "zod";
import { PageTitle, Row, Meter, Back, Empty, LessonNavigation } from "../ui";
import { download } from "../storage";
import { course } from "../data";
import {
  systemCourse as c,
  sdBase as base,
  simulatorNames,
  type SimulatorId,
} from "./data";
import { sdDb, answerSD, saveSDRecord, exportSD, importSD } from "./storage";
import type { SDLesson } from "./schema";
import { projectRubric } from "./models";
import { Simulators } from "./Simulators";
import { WorkspaceDownload } from "./WorkspaceDownload";
export function CourseHub() {
  return (
    <>
      <PageTitle
        title="Выберите курс"
        description="Два самостоятельных маршрута. Учитесь в своём темпе и возвращайтесь к сохранённому месту."
      />
      <div className="sd-course-choice">
        <Link to="/devops" className="panel sd-course-option">
          <Terminal size={30} />
          <h2>DevOps Engineering</h2>
          <p>Linux, сеть, контейнеры, автоматизация и эксплуатация.</p>
          <span>{course.lessons.length} уроков · существующий курс</span>
          <strong>
            Перейти к DevOps <ArrowRight size={17} />
          </strong>
        </Link>
        <Link to={base} className="panel sd-course-option">
          <Network size={30} />
          <h2>System Design &amp; Software Engineering</h2>
          <p>От кода и контракта API до архитектуры распределённой системы.</p>
          <span>10 модулей · {c.lessons.length} уроков · 12 кейсов</span>
          <strong>
            Перейти к System Design <ArrowRight size={17} />
          </strong>
        </Link>
      </div>
      <p className="muted">
        Прогресс, задания и резервные копии курсов независимы. Реальные
        лаборатории выполняются на вашем компьютере.
      </p>
    </>
  );
}
function Diagram({ nodes }: { nodes: string[] }) {
  return (
    <figure className="sd-flow" aria-label="Архитектурная схема">
      {nodes.map((n, i) => (
        <div key={i}>
          <span>{n}</span>
          {i < nodes.length - 1 && <b aria-hidden="true">→</b>}
        </div>
      ))}
    </figure>
  );
}
function TextList({ items }: { items: string[] }) {
  return (
    <ul className="sd-bullets">
      {items.map((s, i) => (
        <li key={i}>{s}</li>
      ))}
    </ul>
  );
}
export function Notebook({
  id,
  label = "Рабочий конспект",
}: {
  id: string;
  label?: string;
}) {
  const existing = useLiveQuery(() => sdDb.records.get(id), [id]);
  const [draft, setDraft] = useState<string | null>(null),
    [status, setStatus] = useState("");
  return (
    <section className="panel sd-stack">
      <label htmlFor={"note-" + id}>{label}</label>
      <textarea
        id={"note-" + id}
        value={draft ?? existing?.value ?? ""}
        onChange={(e) => {
          setDraft(e.target.value);
          setStatus("");
        }}
        rows={5}
      />
      <button
        className="button secondary"
        onClick={async () => {
          try {
            await saveSDRecord(id, draft ?? existing?.value ?? "");
            setStatus("Сохранено на устройстве");
          } catch {
            setStatus(
              "Не удалось сохранить: проверьте доступ к локальному хранилищу.",
            );
          }
        }}
      >
        Сохранить запись
      </button>
      <span role="status">{status}</span>
    </section>
  );
}
function Dashboard() {
  const progress = useLiveQuery(() => sdDb.progress.toArray()) ?? [];
  const passed = c.lessons.filter(
    (l) => progress.find((p) => p.id === l.id)?.passed,
  ).length;
  const next =
    c.lessons.find((l) => !progress.find((p) => p.id === l.id)?.passed) ??
    c.lessons[0];
  const [mode, setMode] = useState<"mobile" | "desktop">("mobile");
  return (
    <>
      <PageTitle
        title={c.title}
        description="От первого Python-модуля до обоснованного дизайна распределённой системы."
      />
      <section className="panel sd-stack">
        <div className="sd-inline">
          <span>
            {passed} из {c.lessons.length} проверок знаний
          </span>
          <Link className="text-button" to={base + "/progress"}>
            Мой прогресс
          </Link>
        </div>
        <Meter value={passed} max={c.lessons.length} />
        <div className="segmented">
          <button
            className={mode === "mobile" ? "active" : ""}
            aria-pressed={mode === "mobile"}
            onClick={() => setMode("mobile")}
          >
            На телефоне · 5–20 мин
          </button>
          <button
            className={mode === "desktop" ? "active" : ""}
            aria-pressed={mode === "desktop"}
            onClick={() => setMode("desktop")}
          >
            За компьютером · 30–90 мин
          </button>
        </div>
        <p>
          {mode === "mobile"
            ? "Прочитайте один раздел, ответьте на вопрос или повторите карточки. Длинный урок можно разбить на несколько сессий."
            : "Напишите код, выполните локальную лабораторию и сохраните фактические результаты. Среда не запускается автоматически."}
        </p>
        <Link
          className="button primary"
          to={mode === "mobile" ? `${base}/lesson/${next.id}` : base + "/labs"}
        >
          {mode === "mobile"
            ? "Продолжить: " + next.title
            : "Открыть реальные лаборатории"}
          <ArrowRight size={18} />
        </Link>
      </section>
      <div className="sd-link-grid">
        {[
          ["roadmap", "Программа и дерево навыков"],
          ["trainers", "14 интерактивных тренажёров"],
          ["cases", "12 архитектурных кейсов"],
          ["project", "Сквозной проект Pricewatch"],
          ["assessment", "Итоговая аттестация"],
          ["backup", "Резервная копия курса"],
        ].map(([path, label]) => (
          <Link className="panel" key={path} to={`${base}/${path}`}>
            {label}
            <ArrowRight size={18} />
          </Link>
        ))}
      </div>
      <section className="panel sd-stack">
        <h2>Как устроено обучение</h2>
        <p>
          Плановая нагрузка: 40% архитектура, 30% программирование/backend, 20%
          инфраструктура, 10% CS. Внутри модулей — 30% теории и 70%
          самостоятельной практики; это оценка времени, а не измеренный
          результат учащегося.
        </p>
        <p>
          Материалы — первая авторская редакция. Независимая техническая
          рецензия ещё не завершена. Тесты знаний, браузерные модели и
          фактические локальные лаборатории учитываются отдельно.
        </p>
        <p>
          Начните с CS, затем Python, API и данных. В поздних модулях вернитесь
          к работающему проекту и пересмотрите решения на основании измерений.
        </p>
      </section>
    </>
  );
}
function Roadmap() {
  const progress = useLiveQuery(() => sdDb.progress.toArray()) ?? [];
  const [search, setSearch] = useState("");
  return (
    <>
      <PageTitle
        title="Программа System Design"
        description="Последовательный маршрут из десяти модулей. Предыдущий модуль даёт основу следующему; материалы доступны для повторения."
      />
      <label className="sd-search">
        Поиск по программе
        <input
          aria-label="Поиск System Design"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Например: транзакции, Raft, Python"
        />
      </label>
      {c.modules.map((m) => {
        const lessons = c.lessons.filter(
          (l) =>
            l.module === m.id &&
            (l.title + " " + l.topics.join(" "))
              .toLowerCase()
              .includes(search.toLowerCase()),
        );
        if (!lessons.length) return null;
        const done = lessons.filter(
          (l) => progress.find((p) => p.id === l.id)?.passed,
        ).length;
        return (
          <section className="panel sd-module" key={m.id}>
            <header>
              <span className="row-code">{String(m.id).padStart(2, "0")}</span>
              <div>
                <h2>{m.title}</h2>
                <p className="muted">{m.outcome}</p>
              </div>
            </header>
            <Meter value={done} max={lessons.length} />
            <div className="lesson-list">
              {lessons.map((l) => (
                <Row
                  key={l.id}
                  to={`${base}/lesson/${l.id}`}
                  code={<BookOpen size={18} />}
                  title={l.title}
                  description={l.topics.join(" · ")}
                  end={
                    progress.find((p) => p.id === l.id)?.passed
                      ? "Тест пройден"
                      : "Изучить"
                  }
                />
              ))}
            </div>
            <Link
              className="text-button"
              to={`${base}/lab/${c.labs.find((l) => l.module === m.id)!.id}`}
            >
              Лаборатория модуля
            </Link>
          </section>
        );
      })}
    </>
  );
}
export function Question({
  lesson,
  index,
  scope,
}: {
  lesson: SDLesson;
  index: number;
  scope?: string;
}) {
  const id = scope ?? lesson.id,
    q = lesson.questions[index];
  const progress = useLiveQuery(() => sdDb.progress.get(id), [id]);
  const [selected, setSelected] = useState<number | null>(null),
    [result, setResult] = useState<boolean | null>(null),
    [error, setError] = useState("");
  return (
    <section className="panel sd-question sd-stack">
      <h3>{q.prompt}</h3>
      {progress?.answers[String(index)] !== undefined && (
        <span className="status verified">Верный ответ сохранён</span>
      )}
      <div className="answer-options">
        {q.options.map((o, i) => (
          <button
            key={o}
            aria-pressed={selected === i}
            onClick={() => {
              setSelected(i);
              setResult(null);
            }}
          >
            {o}
          </button>
        ))}
      </div>
      <button
        className="button primary"
        disabled={selected === null}
        onClick={async () => {
          try {
            setResult(
              await answerSD(
                id,
                index,
                selected!,
                q.answer,
                lesson.questions.length,
              ),
            );
            setError("");
          } catch {
            setError(
              "Ответ не сохранён. Проверьте локальное хранилище и повторите.",
            );
          }
        }}
      >
        Проверить ответ
      </button>
      {result !== null && (
        <div role="status" className="sd-feedback">
          <strong>{result ? "Верно." : "Попробуйте ещё раз."}</strong>
          <p>{q.explanation}</p>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
function Lesson() {
  const { id } = useParams(),
    l = c.lessons.find((x) => x.id === id);
  const p = useLiveQuery(() => sdDb.progress.get(id ?? ""), [id]);
  const [status, setStatus] = useState("");
  if (!l)
    return (
      <Empty>
        Урок не найден.{" "}
        <Link to={base + "/roadmap"}>Вернуться к программе</Link>
      </Empty>
    );
  const idx = c.lessons.indexOf(l),
    previous = c.lessons[idx - 1],
    next = c.lessons[idx + 1];
  const neighbors = {
    previous: previous
      ? { to: `${base}/lesson/${previous.id}`, title: previous.title }
      : undefined,
    next: next
      ? { to: `${base}/lesson/${next.id}`, title: next.title }
      : undefined,
  };
  return (
    <>
      <Back to={base + "/roadmap"}>К программе System Design</Back>
      <LessonNavigation label="Другие уроки — начало" {...neighbors} />
      <PageTitle
        title={l.title}
        description={`Модуль ${l.module} · ${c.modules.find((m) => m.id === l.module)?.title}`}
      />
      <p className="sd-editorial">
        Первая авторская редакция · {l.topics.join(" · ")}
      </p>
      <section className="panel sd-stack">
        <h2>Простыми словами</h2>
        <p>{l.plain}</p>
        <Diagram nodes={l.diagram} />
      </section>
      {l.sections.map((s) => (
        <section className="panel sd-stack sd-theory" key={s.title}>
          <h2>{s.title}</h2>
          <p>{s.text}</p>
        </section>
      ))}
      <section className="panel sd-stack">
        <h2>Пример и разбор решения</h2>
        <pre>
          <code>{l.code}</code>
        </pre>
        <p>{l.decision}</p>
        <h3>Компромиссы</h3>
        <TextList items={l.tradeoffs} />
        <h3>Типичные ошибки</h3>
        <TextList items={l.mistakes} />
        <a
          className="text-button"
          href={l.reference}
          target="_blank"
          rel="noreferrer"
        >
          Документация для углубления
        </a>
      </section>
      <section className="panel sd-stack">
        <h2>Самостоятельная практика</h2>
        <p>{l.assignment}</p>
        <h3>Критерии освоения</h3>
        <TextList items={l.criteria} />
        <Link
          className="button secondary"
          to={`${base}/lab/${c.labs.find((x) => x.module === l.module)!.id}`}
        >
          Лаборатория модуля
        </Link>
        <p className="muted">
          Решение пишется и запускается на вашем компьютере. Браузерный тест
          ниже проверяет знания и не подтверждает выполнение лаборатории.
        </p>
      </section>
      <h2 className="sd-section-title">Проверка понимания</h2>
      {l.questions.map((_, i) => (
        <Question key={l.id + ":" + i} lesson={l} index={i} />
      ))}
      <section className="panel sd-stack">
        <h2>Собеседование</h2>
        <p>{l.interview.question}</p>
        <details>
          <summary>Показать ориентир ответа</summary>
          <p>{l.interview.answer}</p>
        </details>
        <button
          className="button secondary"
          onClick={async () => {
            await sdDb.transaction("rw", sdDb.progress, async () => {
              const current = await sdDb.progress.get(l.id);
              await sdDb.progress.put(
                current
                  ? { ...current, read: true, updatedAt: Date.now() }
                  : {
                      id: l.id,
                      read: true,
                      answers: {},
                      passed: false,
                      updatedAt: Date.now(),
                    },
              );
            });
            setStatus(
              "Изучение отмечено; результат теста учитывается отдельно.",
            );
          }}
        >
          Отметить прочитанным
        </button>
        <p role="status">
          {status || (p?.read ? "Материал отмечен прочитанным" : "")}
        </p>
      </section>
      <Notebook key={l.id} id={"note:" + l.id} />
      <LessonNavigation label="Другие уроки — конец" {...neighbors} />
    </>
  );
}
function Labs() {
  return (
    <>
      <PageTitle
        title="Локальные лаборатории"
        description="Три уровня: по инструкции, самостоятельно, проектирование с нуля. На телефоне доступны условия; код и инфраструктура выполняются на компьютере."
      />
      <WorkspaceDownload />
      <div className="panel sd-stack">
        <p>
          Комплект содержит локальный compose, проверяющие Python-скрипты и
          контракт задания. Он не содержит готового приложения. Решения ниже
          скрыты до раскрытия. Для алгоритмического этапа runner формирует
          настоящий отчёт unittest; остальные критерии проверяются указанными
          командами и вашим кодом.
        </p>
      </div>
      <div className="panel">
        {c.labs.map((l) => (
          <Row
            key={l.id}
            to={`${base}/lab/${l.id}`}
            code={l.module}
            title={l.title}
            description={l.goal}
          />
        ))}
      </div>
    </>
  );
}
function Lab() {
  const { id } = useParams(),
    l = c.labs.find((x) => x.id === id);
  const [level, setLevel] = useState("guided");
  if (!l) return <Empty>Лаборатория не найдена</Empty>;
  return (
    <>
      <Back to={base + "/labs"}>К лабораториям</Back>
      <PageTitle title={l.title} description={l.goal} />
      <section className="panel sd-stack">
        <h2>Среда</h2>
        <TextList items={l.requirements} />
        <Diagram nodes={l.diagram} />
        <WorkspaceDownload label="Скачать комплект" />
        <label>
          Уровень практики
          <select
            aria-label="Уровень практики"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
          >
            <option value="guided">1. По инструкции</option>
            <option value="independent">2. Самостоятельно</option>
            <option value="design">3. С нуля</option>
          </select>
        </label>
        <p>
          {level === "guided"
            ? l.guided
            : level === "independent"
              ? l.independent
              : l.design}
        </p>
      </section>
      {level === "guided" &&
        l.steps.map((s, i) => (
          <section className="panel sd-stack" key={i}>
            <h2>
              {i + 1}. {s.title}
            </h2>
            <p>{s.text}</p>
            <pre>
              <code>{s.command}</code>
            </pre>
          </section>
        ))}
      <section className="panel sd-stack">
        <h2>Проверка результата</h2>
        <TextList items={l.tests} />
        <h3>Диагностика</h3>
        <TextList items={l.troubleshooting} />
        <h3>Дополнительная задача</h3>
        <p>{l.extra}</p>
        <details>
          <summary>Запросить разбор решения</summary>
          <p>{l.solution}</p>
        </details>
        <details>
          <summary>Очистка созданных ресурсов</summary>
          <p>
            Проверьте context и проект перед действием. Команды не выполняются
            сайтом. Сначала сохраните нужные результаты.
          </p>
          <pre>
            <code>{l.cleanup}</code>
          </pre>
        </details>
      </section>
      <Notebook
        key={l.id}
        id={"lab:" + l.id}
        label="Фактические результаты: команды, вывод, ограничения и ссылка на commit"
      />
    </>
  );
}
function Cases() {
  const { id } = useParams(),
    item = c.cases.find((x) => x.id === id);
  if (!item)
    return (
      <>
        <PageTitle
          title="Архитектурные кейсы"
          description="Выбирайте систему и защищайте решения через требования, измерения и компромиссы."
        />
        <div className="panel">
          {c.cases.map((x, i) => (
            <Row
              key={x.id}
              to={`${base}/cases/${x.id}`}
              code={i + 1}
              title={x.title}
              description={x.requirements.join(" · ")}
            />
          ))}
        </div>
      </>
    );
  return (
    <>
      <Back to={base + "/cases"}>К кейсам</Back>
      <PageTitle title={item.title} />
      <section className="panel sd-stack">
        <TextList items={item.requirements} />
        <Diagram nodes={item.diagram} />
      </section>
      {(
        [
          ["Нагрузка и хранение", item.load],
          ["Модель данных", item.data],
          ["Контракт API", item.api],
          ["Архитектурные решения", item.decisions],
          ["Безопасность", item.security],
          ["Стоимость", item.cost],
          ["Отказоустойчивость", item.resilience],
          ["Компромиссы", item.tradeoff],
          ["Задание", item.task],
        ] as const
      ).map(([title, text]) => (
        <section className="panel sd-stack" key={title}>
          <h2>{title}</h2>
          <p>{text}</p>
        </section>
      ))}
      <Notebook
        key={item.id}
        id={"case:" + item.id}
        label="Ваш дизайн и альтернативы"
      />
    </>
  );
}
function Project() {
  const records = useLiveQuery(() => sdDb.records.toArray()) ?? [];
  return (
    <>
      <PageTitle
        title="Pricewatch: сквозной проект"
        description="От монолита к распределённой системе по измеримой необходимости. Итог — собственный воспроизводимый GitHub-проект, а не автоматически созданный сертификат."
      />
      <section className="panel sd-stack">
        <p>
          Один репозиторий развивается через 16 этапов. Для каждой стадии
          сохраните артефакт, commit и фактическую проверку. Поле evidence
          означает вашу запись и не является независимой валидацией.
        </p>
        <Meter
          value={
            c.project.filter((s) =>
              records.some(
                (r) => r.id === "project:" + s.id && r.value.trim().length > 0,
              ),
            ).length
          }
          max={16}
        />
      </section>
      {c.project.map((s) => (
        <section className="panel sd-stack" key={s.id}>
          <h2>
            {s.id}. {s.title}
          </h2>
          <p>{s.task}</p>
          <p>
            <strong>Артефакт:</strong> {s.deliverable}
          </p>
          <p>
            <strong>Приёмка:</strong> {s.acceptance}
          </p>
          <details>
            <summary>Возврат и остановка</summary>
            <p>{s.rollback}</p>
          </details>
          <Notebook id={"project:" + s.id} label={"Результат этапа " + s.id} />
        </section>
      ))}
    </>
  );
}
function ProgressPage() {
  const p = useLiveQuery(() => sdDb.progress.toArray()) ?? [],
    r = useLiveQuery(() => sdDb.records.toArray()) ?? [];
  return (
    <>
      <PageTitle
        title="Прогресс и дерево навыков"
        description="Чтение, проверка знаний и записи о практике показываются отдельно."
      />
      <div className="panel">
        {c.modules.map((m) => {
          const lessons = c.lessons.filter((l) => l.module === m.id),
            done = lessons.filter(
              (l) => p.find((x) => x.id === l.id)?.passed,
            ).length,
            read = lessons.filter(
              (l) => p.find((x) => x.id === l.id)?.read,
            ).length,
            lab = c.labs.find((l) => l.module === m.id)!;
          return (
            <section key={m.id} className="sd-skill">
              <h2>
                {m.id}. {m.title}
              </h2>
              <p>{m.outcome}</p>
              <Meter value={done} max={lessons.length} />
              <p>
                Прочитано {read}/{lessons.length} · тесты {done}/
                {lessons.length} · лаборатория:{" "}
                {r.find((x) => x.id === "lab:" + lab.id && x.value.trim())
                  ? "есть собственная запись результата"
                  : "результат не записан"}
              </p>
              <Link className="text-button" to={base + "/lab/" + lab.id}>
                Проверить практику
              </Link>
            </section>
          );
        })}
      </div>
      <p className="muted">
        Независимая проверка лабораторий и защищённая сертификация не
        заявляются. Собственные отчёты можно экспортировать для review.
      </p>
    </>
  );
}
function Glossary() {
  const [q, setQ] = useState("");
  return (
    <>
      <PageTitle title="Словарь System Design" />
      <input
        aria-label="Поиск термина"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Термин или определение"
      />
      <dl className="panel sd-glossary">
        {c.glossary
          .filter((t) =>
            (t.term + " " + t.definition)
              .toLowerCase()
              .includes(q.toLowerCase()),
          )
          .map((t) => (
            <div key={t.term}>
              <dt>{t.term}</dt>
              <dd>{t.definition}</dd>
            </div>
          ))}
      </dl>
    </>
  );
}
function Cards() {
  const reviews = useLiveQuery(() => sdDb.reviews.toArray()) ?? [];
  const [show, setShow] = useState(false);
  const cards = c.lessons.flatMap((l) =>
    l.questions.map((q, i) => ({ id: l.id + ":" + i, q })),
  );
  const due = cards.filter(
      (x) => (reviews.find((r) => r.id === x.id)?.due ?? 0) <= Date.now(),
    ),
    card = due[0];
  return (
    <>
      <PageTitle
        title="Карточки System Design"
        description="Вопросы курса и интервальное повторение хранятся отдельно от DevOps."
      />
      <p>К повторению: {due.length}</p>
      {card ? (
        <section className="panel sd-stack flashcard">
          <h2>{card.q.prompt}</h2>
          {show ? (
            <>
              <p>{card.q.options[card.q.answer]}</p>
              <p>{card.q.explanation}</p>
              <div className="sd-inline">
                {[false, true].map((remember) => (
                  <button
                    key={String(remember)}
                    className="button secondary"
                    onClick={async () => {
                      const old = reviews.find((r) => r.id === card.id),
                        interval = remember
                          ? Math.max(1, (old?.interval ?? 0) * 2)
                          : 0;
                      await sdDb.reviews.put({
                        id: card.id,
                        interval,
                        due:
                          Date.now() + (remember ? interval * 86400000 : 60000),
                      });
                      setShow(false);
                    }}
                  >
                    {remember ? "Помню" : "Повторить через минуту"}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <button className="button primary" onClick={() => setShow(true)}>
              Показать ответ
            </button>
          )}
        </section>
      ) : (
        <Empty>
          На сегодня повторений нет. Вернитесь позже или продолжите уроки.
        </Empty>
      )}
    </>
  );
}
function Interview() {
  return (
    <>
      <PageTitle
        title="Подготовка к собеседованию"
        description="Сначала сформулируйте ответ, затем сравните с ориентиром. Симулятор интервью помогает провести отдельную архитектурную сессию."
      />
      <Link className="button secondary" to={base + "/trainers/interview"}>
        Начать архитектурную сессию
      </Link>
      {c.lessons.map((l) => (
        <details key={l.id} className="panel sd-stack">
          <summary>{l.interview.question}</summary>
          <p>{l.interview.answer}</p>
          <Link className="text-button" to={base + "/lesson/" + l.id}>
            Разобрать в уроке
          </Link>
        </details>
      ))}
    </>
  );
}
function Assessment() {
  const samples = c.modules.map((m) =>
    c.lessons.find((l) => l.module === m.id)!,
  );
  const p = useLiveQuery(() => sdDb.progress.toArray()) ?? [];
  const passed = samples.reduce(
    (n, l) =>
      n +
      Object.keys(p.find((x) => x.id === "exam:" + l.id)?.answers ?? {}).length,
    0,
  );
  return (
    <>
      <PageTitle
        title="Итоговая аттестация"
        description="Проверка знаний плюс независимая защита собственного проекта. Эти результаты имеют разные границы доказательства."
      />
      <section className="panel sd-stack">
        <h2>Знания: {passed} / 20 верных ответов</h2>
        <Meter value={passed} max={20} />
        <p>
          {passed === 20
            ? "Проверка знаний пройдена. Практическая защита учитывается отдельно."
            : "Ответьте на два вопроса каждого модуля. Объяснение появляется после ответа, повтор разрешён."}
        </p>
      </section>
      {samples.map((l) => (
        <div key={l.id}>
          <h2 className="sd-section-title">Модуль {l.module}</h2>
          {l.questions.map((_, i) => (
            <Question key={i} lesson={l} index={i} scope={"exam:" + l.id} />
          ))}
        </div>
      ))}
      <section className="panel sd-stack">
        <h2>Защита проекта</h2>
        <TextList
          items={projectRubric.map(
            (x) =>
              x + ": приложите артефакт, фактическую проверку и ограничения.",
          )}
        />
        <p>
          Попросите reviewer воспроизвести запуск и один сценарий отказа.
          Укажите его замечания и исправления; самозапись не превращается в
          независимый сертификат.
        </p>
        <Link className="button secondary" to={base + "/project"}>
          Собрать портфолио
        </Link>
      </section>
      <Notebook
        id="assessment:review"
        label="Протокол review и неподтверждённые пункты"
      />
    </>
  );
}
function Backup() {
  const [status, setStatus] = useState("");
  return (
    <>
      <PageTitle
        title="Резервная копия System Design"
        description="Экспорт включает только этот курс. Старые JSON-копии DevOps импортируются в настройках DevOps."
      />
      <section className="panel sd-stack">
        <button
          className="button primary"
          onClick={async () => {
            download(
              "system-design-progress.json",
              JSON.stringify(await exportSD(), null, 2),
            );
            setStatus("Копия скачана");
          }}
        >
          Экспортировать прогресс System Design
        </button>
        <label>
          Восстановление копии
          <input
            type="file"
            accept="application/json,.json"
            onChange={async (e) => {
              try {
                const file = e.target.files?.[0];
                if (!file) return;
                if (file.size > 5_000_000) throw new Error("Файл больше 5 MB");
                const input: unknown = JSON.parse(await file.text());
                if (
                  !window.confirm(
                    "Заменить только прогресс System Design данными этой копии?",
                  )
                )
                  return;
                await importSD(input);
                setStatus("Прогресс System Design восстановлен");
              } catch (error) {
                setStatus(
                  error instanceof z.ZodError
                    ? "Неверный формат курса. Копии DevOps здесь не принимаются."
                    : error instanceof Error
                      ? error.message
                      : "Ошибка чтения файла",
                );
              }
            }}
          />
        </label>
        <p role="status">{status}</p>
        <p>
          Прогресс хранится на этом устройстве. Для переноса между iPhone и Mac
          экспортируйте файл. Очистка данных браузера удаляет локальное
          хранилище, поэтому сохраняйте копию отдельно.
        </p>
      </section>
    </>
  );
}
function TrainerList() {
  return (
    <>
      <PageTitle
        title="Интерактивные тренажёры"
        description="Изменяйте параметры и наблюдайте модель. Это учебные эксперименты; они не запускают настоящую инфраструктуру."
      />
      <div className="panel">
        {(Object.entries(simulatorNames) as [SimulatorId, string][]).map(
          ([id, name], i) => (
            <Row
              key={id}
              code={i + 1}
              title={name}
              to={`${base}/trainers/${id}`}
            />
          ),
        )}
      </div>
    </>
  );
}
export function SystemCourse() {
  const location = useLocation();
  return (
    <div className="sd-course">
      <Routes>
        <Route index element={<Dashboard />} />
        <Route path="roadmap" element={<Roadmap />} />
        <Route path="lesson/:id" element={<Lesson key={location.pathname} />} />
        <Route path="labs" element={<Labs />} />
        <Route path="lab/:id" element={<Lab key={location.pathname} />} />
        <Route path="cases" element={<Cases />} />
        <Route path="cases/:id" element={<Cases />} />
        <Route path="project" element={<Project />} />
        <Route path="progress" element={<ProgressPage />} />
        <Route path="glossary" element={<Glossary />} />
        <Route path="cards" element={<Cards />} />
        <Route path="interview" element={<Interview />} />
        <Route path="assessment" element={<Assessment />} />
        <Route path="backup" element={<Backup />} />
        <Route path="trainers" element={<TrainerList />} />
        <Route
          path="trainers/:id"
          element={<Simulators key={location.pathname} />}
        />
        <Route
          path="*"
          element={
            <Empty>
              Раздел не найден. <Link to={base}>На главную курса</Link>
            </Empty>
          }
        />
      </Routes>
    </div>
  );
}
