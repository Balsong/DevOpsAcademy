import { useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowRight, Check, ChevronDown, FileText } from "lucide-react";
import { sourceRoadmap } from "../data";
import { db } from "../storage";
import { Empty, Meter, PageTitle } from "../ui";
import { ModulesRoadmap } from "./Learn";

export function RoadmapPage() {
  const [view, setView] = useState<"source" | "modules">("source");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<
    "all" | "overview" | "planned" | "lesson"
  >("all");
  const [message, setMessage] = useState("");
  const progress = useLiveQuery(() => db.progress.toArray()) ?? [];
  const known = new Set(
    progress
      .filter((p) => p.id.startsWith("topic:") && p.completed)
      .map((p) => p.id.slice(6)),
  );
  const all = sourceRoadmap.areas.flatMap((a) =>
    a.groups.flatMap((g) => g.topics),
  );
  const matches = (topic: (typeof all)[number], areaTitle: string) =>
    (topic.title + " " + areaTitle)
      .toLocaleLowerCase()
      .includes(query.toLocaleLowerCase()) &&
    (filter === "all" || topic.status === filter);
  async function toggle(id: string) {
    try {
      await db.transaction("rw", db.progress, async () => {
        const current = await db.progress.get(`topic:${id}`);
        await db.progress.put({
          id: `topic:${id}`,
          completed: !current?.completed,
          step: 0,
          updatedAt: Date.now(),
        });
      });
      setMessage(
        "Отметка знакомства сохранена. Практический уровень не изменён.",
      );
    } catch {
      setMessage("Не удалось сохранить отметку.");
    }
  }
  return (
    <>
      <PageTitle
        title="Карта развития"
        description="Ваша DevOps Map — основа полного маршрута обучения."
      />
      <div
        className="map-view-tabs segmented"
        role="group"
        aria-label="Вид карты"
      >
        <button
          className={view === "source" ? "active" : ""}
          aria-pressed={view === "source"}
          onClick={() => setView("source")}
        >
          По DevOps Map
        </button>
        <button
          className={view === "modules" ? "active" : ""}
          aria-pressed={view === "modules"}
          onClick={() => setView("modules")}
        >
          Модули академии
        </button>
      </div>
      {view === "modules" ? (
        <ModulesRoadmap />
      ) : (
        <>
          <section className="map-source-summary">
            <div>
              <FileText size={22} />
              <div>
                <h2>{all.length} тем из вашей карты</h2>
                <p>
                  {sourceRoadmap.source} · {sourceRoadmap.areas.length}{" "}
                  направлений
                </p>
              </div>
            </div>
            <p>
              Порядок сохранён: Git → Linux → сети → Docker → CI/CD → Ansible →
              Kubernetes. В дополнительных ветках — базы, мониторинг, логи,
              облака, очереди, Terraform, GitOps и Vault.
            </p>
            <div className="map-progress">
              <Meter value={known.size} max={all.length} />
              <span>
                Знакомо: {known.size} / {all.length}. Это личная отметка,
                отдельно от проверенной практики.
              </span>
            </div>
          </section>
          <div className="toolbar map-toolbar">
            <input
              aria-label="Поиск по DevOps Map"
              placeholder="Найти тему: OOM, Jenkins, Kafka…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <label>
              <span className="sr-only">Готовность материала</span>
              <select
                aria-label="Готовность материала"
                value={filter}
                onChange={(e) => setFilter(e.target.value as typeof filter)}
              >
                <option value="all">Все темы</option>
                <option value="lesson">Есть развёрнутый урок</option>
                <option value="overview">Есть вводный обзор</option>
                <option value="planned">Подробный материал в плане</option>
              </select>
            </label>
          </div>
          <p className="map-legend">
            <span className="status-tag success">Урок</span> Тема разобрана в
            авторском материале с заданием и самопроверкой. Рецензия новых
            материалов продолжается. P0 / P1 — приоритет академии.
          </p>
          <div className="source-map-list">
            {sourceRoadmap.areas.map((area) => {
              const groups = area.groups
                .map((g) => ({
                  ...g,
                  topics: g.topics.filter((t) => matches(t, area.title)),
                }))
                .filter((g) => g.topics.length);
              if (!groups.length) return null;
              const topics = area.groups.flatMap((g) => g.topics);
              const count = topics.filter((t) => known.has(t.id)).length;
              return (
                <details
                  className="map-area"
                  key={`${area.id}-${query}-${filter}`}
                  open={Boolean(query) || filter !== "all" || area.id === "git"}
                >
                  <summary>
                    <span className="roadmap-number">{area.order}</span>
                    <div>
                      <h2>{area.title}</h2>
                      <p>
                        {topics.length} тем · знакомо {count}
                      </p>
                    </div>
                    <ChevronDown size={18} />
                  </summary>
                  <div className="map-area-body">
                    {groups.map((group) => (
                      <section className="map-group" key={group.title}>
                        <h3>{group.title}</h3>
                        <div>
                          {group.topics.map((topic) => (
                            <div
                              className={`map-topic ${known.has(topic.id) ? "is-known" : ""}`}
                              key={topic.id}
                            >
                              <button
                                className="topic-checkbox"
                                aria-label={`Знакомо: ${topic.title}`}
                                aria-pressed={known.has(topic.id)}
                                onClick={() => void toggle(topic.id)}
                              >
                                {known.has(topic.id) && <Check size={14} />}
                              </button>
                              <span className="topic-title">{topic.title}</span>
                              <span className="topic-priority">
                                {topic.priority}
                              </span>
                              {topic.lessonId ? (
                                <Link
                                  className="topic-lesson"
                                  to={`/lesson/${topic.lessonId}`}
                                >
                                  {topic.status === "lesson" ? "Урок" : "Обзор"}
                                  <ArrowRight size={13} />
                                </Link>
                              ) : (
                                <span className="topic-planned">В плане</span>
                              )}
                            </div>
                          ))}
                        </div>
                      </section>
                    ))}
                  </div>
                </details>
              );
            })}
          </div>
          {!all.some((t) =>
            sourceRoadmap.areas.some(
              (a) =>
                a.groups.some((g) => g.topics.includes(t)) &&
                matches(t, a.title),
            ),
          ) && <Empty>По запросу ничего не найдено.</Empty>}
          <p role="status" className="small muted">
            {message}
          </p>
          <p className="small muted source-note">
            {sourceRoadmap.note} Исходный PDF остаётся в assets и не входит в
            публичную сборку.
          </p>
        </>
      )}
    </>
  );
}
