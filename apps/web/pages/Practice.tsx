import { useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import {
  ArrowRight,
  Check,
  ChevronRight,
  Circle,
  Download,
  ExternalLink,
  Lightbulb,
  Monitor,
  Play,
  RotateCcw,
  ShieldCheck,
  Square,
  Terminal,
  Upload,
} from "lucide-react";
import { labs, practiceLabs, incidents } from "../data";
import { db, download } from "../storage";
import { reportSchema, type Report } from "../../../packages/shared/schema";
import { Back, Empty, PageTitle, Row } from "../ui";
import { agentRequest, connect, disconnect, isLocal, useAgent } from "../agent";
import { simulate } from "../learning";
import { NoteEditor } from "./Library";
export function LabListPage({ incident = false }: { incident?: boolean }) {
  const reports = useLiveQuery(() => db.reports.toArray()) ?? [];
  const items = incident ? incidents : practiceLabs;
  return (
    <>
      <PageTitle
        title={incident ? "Учебные инциденты" : "Настоящая практика"}
        description={
          incident
            ? "Симптом → гипотеза → диагностика → восстановление. Только в изолированном окружении."
            : "Рабочие задачи NorthStack. Настоящий Ubuntu и проверка результата."
        }
        action={
          <Link className="button secondary" to="/environment">
            <Monitor size={18} />
            Настроить окружение
          </Link>
        }
      />
      <div className="practice-intro">
        <div>
          <Terminal size={24} />
          <h2>
            {incident
              ? "Спокойно разберитесь в причине"
              : "Сначала понять. Затем сделать."}
          </h2>
          <p>
            {incident
              ? "Пять файловых моделей неисправностей: права, ссылка релиза, healthcheck, backup и журнал. Полноценные аварии сервисов — следующий этап."
              : "15 лабораторий по Linux. Каждая запускается отдельно, с ограниченными ресурсами. Прогресс теории и реальные результаты хранятся отдельно."}
          </p>
        </div>
        <Link className="text-button" to="/terminal">
          Попробовать симулятор
          <ArrowRight size={17} />
        </Link>
      </div>
      <div className="panel lab-list">
        {items.map((l) => {
          const passed = reports.some(
            (r) =>
              r.labId === l.id && r.checks.every((c) => c.status === "passed"),
          );
          return (
            <Row
              key={l.id}
              to={`/lab/${l.id}`}
              code={passed ? <Check size={19} /> : <Terminal size={19} />}
              title={l.title}
              description={`${l.id} · ${l.type} · ${l.priority}`}
              end={passed ? "Проверено" : `${l.minutes} мин`}
            />
          );
        })}
      </div>
    </>
  );
}
export function EnvironmentPage() {
  const [value, setValue] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const target = useAgent();
  async function handleConnect() {
    setBusy(true);
    try {
      const data = (await connect(value)) as {
        docker?: boolean;
        architecture?: string;
      };
      setValue("");
      setMessage(
        data.docker
          ? `Docker доступен. Архитектура: ${data.architecture ?? "не определена"}.`
          : "Агент доступен, Docker пока не отвечает. Запустите Docker на выбранном хосте.",
      );
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Агент недоступен.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageTitle
        title="Учебное окружение"
        description="Ваш Mac, учебная Ubuntu и безопасная связь с академией."
      />
      <div className="environment-grid">
        <section className="panel">
          <div className="section-heading">
            <h2>Локальный агент</h2>
            <span className={`status-tag ${target ? "success" : ""}`}>
              {target ? "Подключён" : "Не подключён"}
            </span>
          </div>
          <p>
            Запустите из папки проекта. Токен появится в терминале и действует
            до остановки агента.
          </p>
          <pre>
            <code>make setup{`\n`}make agent</code>
          </pre>
          <p className="muted">
            Интерфейс: <code>make dev</code> → http://127.0.0.1:5173. Агент:
            127.0.0.1:8765.
          </p>
          {!isLocal() ? (
            <div className="notice">
              Это опубликованная версия. Используйте локальный интерфейс для
              соединения с агентом. Здесь можно импортировать результаты
              проверок.
            </div>
          ) : (
            <>
              <label htmlFor="agent-token">Токен из локального терминала</label>
              <input
                id="agent-token"
                type="password"
                autoComplete="off"
                placeholder="Вставьте токен агента"
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
              <div className="button-row">
                <button
                  className="button primary"
                  disabled={!value || busy}
                  onClick={() => void handleConnect()}
                >
                  Подключить агент
                  <ArrowRight size={17} />
                </button>
                {target && (
                  <button className="button secondary" onClick={disconnect}>
                    Отключить
                  </button>
                )}
              </div>
            </>
          )}
          <p role="status" className="small">
            {message}
          </p>
          {target && (
            <p className="small muted">
              Цель: {target}. Токен хранится только в памяти этой вкладки.
            </p>
          )}
        </section>
        <section className="panel">
          <h2>Ubuntu в UTM</h2>
          <ol className="setup-steps">
            <li>
              Создайте Linux VM с Ubuntu Server ARM64. Начните с 4 CPU, 8 GB RAM
              и 40 GB диска.
            </li>
            <li>
              Во время установки включите OpenSSH Server. Через консоль UTM
              узнайте адрес: <code>hostname -I</code>.
            </li>
            <li>
              На Mac настройте SSH alias <code>academy-vm</code> и проверьте
              fingerprint сервера через консоль VM.
            </li>
            <li>
              В VM установите Docker по официальной инструкции, затем проверьте{" "}
              <code>docker info</code>.
            </li>
            <li>
              Запустите агент на Mac:{" "}
              <code>ACADEMY_SSH_TARGET=academy-vm make agent</code>.
            </li>
          </ol>
          <p className="small muted">
            Агент использует только заранее настроенный SSH alias, не получает
            приватный ключ через браузер. Лаборатории запускаются в контейнерах
            внутри VM.
          </p>
          <a
            className="text-button"
            href="https://docs.docker.com/engine/install/ubuntu/"
            target="_blank"
            rel="noreferrer"
          >
            Установка Docker на Ubuntu
            <ExternalLink size={16} />
          </a>
        </section>
      </div>
      <div className="notice with-icon">
        <ShieldCheck size={20} />
        <p>
          Агент слушает localhost и принимает только фиксированные операции.
          Учебные контейнеры не имеют доступа к файлам Mac. Сброс и очистка
          затрагивают только выбранную лабораторию.
        </p>
      </div>
      <Link className="button primary" to="/practice">
        Выбрать лабораторию
        <ChevronRight size={18} />
      </Link>
    </>
  );
}
export function LabPage() {
  const { id } = useParams();
  const lab = labs.find((l) => l.id === id);
  const target = useAgent();
  const reports = useLiveQuery(
    () =>
      db.reports
        .where("labId")
        .equals(id ?? "")
        .sortBy("at"),
    [id],
  );
  const hintRecord = useLiveQuery(() => db.notes.get(`hints-${id}`), [id]);
  const [hints, setHints] = useState(0);
  const hintCount = Math.max(hints, Number(hintRecord?.text) || 0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [started, setStarted] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  if (!lab) return <Empty>Лаборатория не найдена.</Empty>;
  const report = reports?.at(-1);
  async function saveReport(input: unknown) {
    const parsed = reportSchema.parse(input);
    if (
      parsed.labId !== lab!.id ||
      parsed.checks.length !== lab!.criteria.length ||
      parsed.checks.some((c, i) => c.name !== lab!.criteria[i])
    )
      throw new Error("Отчёт не соответствует критериям этой лаборатории.");
    const storedHints = await db.notes.get(`hints-${lab!.id}`);
    const final: Report = {
      ...parsed,
      assisted:
        parsed.assisted ||
        Math.max(hintCount, Number(storedHints?.text) || 0) >= 5,
    };
    await db.reports.put(final);
    setMessage("Отчёт проверки сохранён на устройстве.");
  }
  async function operation(action: string) {
    if (
      ["reset", "cleanup", "stop"].includes(action) &&
      !window.confirm(
        `${action === "reset" ? "Сбросить" : action === "stop" ? "Остановить" : "Удалить"} окружение ${lab!.id}? Временные файлы лаборатории будут потеряны. Пользовательские файлы не затрагиваются.`,
      )
    )
      return;
    setBusy(true);
    setMessage("Выполняем операцию…");
    try {
      const result = await agentRequest(`/labs/${lab!.id}/${action}`, "POST", {
        confirm: ["reset", "cleanup", "stop"].includes(action),
        assisted: hintCount >= 5,
      });
      if (action === "check") await saveReport(result);
      else {
        setStarted(action === "start" || action === "reset");
        setMessage(
          action === "start" || action === "reset"
            ? "Учебный контейнер готов. Откройте внешний терминал."
            : "Операция выполнена.",
        );
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Операция не выполнена.");
    } finally {
      setBusy(false);
    }
  }
  async function importReport(selected: File | undefined) {
    if (!selected) return;
    try {
      if (selected.size > 1000000) throw new Error("Отчёт слишком большой.");
      await saveReport(JSON.parse(await selected.text()));
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "Не удалось импортировать отчёт.",
      );
    }
  }
  async function reveal() {
    const next = Math.min(5, hintCount + 1);
    try {
      await db.notes.put({
        id: `hints-${id}`,
        text: String(next),
        updatedAt: Date.now(),
      });
      setHints(next);
    } catch {
      setMessage("Не удалось сохранить использование подсказки.");
    }
  }
  const name = `devops-academy-${lab.id.toLowerCase()}`;
  return (
    <>
      <Back to={lab.type === "Incident" ? "/incidents" : "/practice"}>
        К списку задач
      </Back>
      <div className="lesson-meta">
        <span>{lab.id} · NorthStack Technologies</span>
        <span>
          {lab.type} · {lab.priority} · {lab.minutes} мин
        </span>
      </div>
      <PageTitle title={lab.title} />
      <div className="lab-layout">
        <div>
          <section className="panel task-brief">
            <h2>🏢 [РЕАЛЬНАЯ РАБОТА]</h2>
            <p>{lab.context}</p>
            <h3>💻 [ПРАКТИКА]</h3>
            <p>{lab.task}</p>
            <h3>Предварительные знания</h3>
            <Link className="text-button" to={`/lesson/${lab.prerequisite}`}>
              Освежить тему перед практикой
              <ArrowRight size={16} />
            </Link>
            <h3>Acceptance Criteria</h3>
            <ul className="criteria-list">
              {lab.criteria.map((c) => (
                <li key={c}>
                  <Circle size={15} />
                  {c}
                </li>
              ))}
            </ul>
            <h3>Definition of Done</h3>
            <p>
              Состояние проверено агентом. Критерии Passed. Наблюдения и команды
              сохранены в отчёте. Самостоятельность отмечена честно.
            </p>
            <h3>🔐 [БЕЗОПАСНОСТЬ]</h3>
            <p>
              Только выделенный контейнер. /workspace — tmpfs 64 MiB. Root
              filesystem read-only, лимиты: 1 CPU, 256 MiB RAM, 64 PID.
              Остановка теряет временные данные.
            </p>
            <h3>📦 [GITHUB]</h3>
            <p>
              Сохраните собственные наблюдения в <code>{lab.artifact}</code>. Не
              добавляйте секреты.
            </p>
          </section>
          <section className="terminal-instructions">
            <div className="terminal-title">
              <span>
                <Terminal size={17} />
                Внешний терминал
              </span>
              <span>
                {started ? "Контейнер запущен" : "Реальное окружение"}
              </span>
            </div>
            <pre>
              <code>
                {target.startsWith("ssh:")
                  ? `ssh ${target.slice(4)} -t docker exec -it ${name} /bin/bash`
                  : `docker exec -it ${name} /bin/bash`}
              </code>
            </pre>
            <p>
              Введите команду в терминале компьютера. Браузер не выполняет
              произвольные shell-команды.
            </p>
          </section>
          <section className="panel">
            <NoteEditor
              id={lab.id}
              label={
                lab.type === "Incident"
                  ? "Timeline → Root Cause → Recovery → Preventive Actions"
                  : "📝 [КОНСПЕКТ] Наблюдения и результат"
              }
            />
          </section>
        </div>
        <aside className="lab-aside">
          <section className="panel">
            <h2>Управление лабораторией</h2>
            <p className="muted small">
              {target ? `Агент: ${target}` : "Агент пока не подключён"}
            </p>
            <button
              className="button secondary full"
              disabled={!target || busy}
              onClick={() => void operation("start")}
            >
              <Play size={16} />
              Запустить
            </button>
            <button
              className="button primary full"
              disabled={!target || busy}
              onClick={() => void operation("check")}
            >
              <Check size={17} />
              Check Solution
            </button>
            <div className="lab-controls">
              <button
                className="text-button"
                disabled={!target || busy}
                onClick={() => void operation("stop")}
              >
                <Square size={14} />
                Стоп
              </button>
              <button
                className="text-button"
                disabled={!target || busy}
                onClick={() => void operation("reset")}
              >
                <RotateCcw size={14} />
                Сброс
              </button>
            </div>
            <button
              className="text-button"
              disabled={!target || busy}
              onClick={() => void operation("cleanup")}
            >
              Очистить контейнер
            </button>
            {!target && (
              <Link className="text-button" to="/environment">
                Подключить агент
                <ChevronRight size={15} />
              </Link>
            )}
            <hr />
            <input
              className="sr-only"
              type="file"
              accept="application/json,.json"
              ref={file}
              onChange={(e) => {
                void importReport(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <button
              className="button secondary full"
              onClick={() => file.current?.click()}
            >
              <Upload size={16} />
              Импорт отчёта JSON
            </button>
            <p className="small muted">
              Для PWA на телефоне. Локальный отчёт не является независимым
              сертификатом.
            </p>
            <p role="status" className="operation-message">
              {message}
            </p>
          </section>
          <section className="panel">
            <div className="section-heading">
              <h2>✅ [ПРОВЕРКА]</h2>
              {report && (
                <button
                  className="icon-button"
                  aria-label="Скачать отчёт"
                  onClick={() =>
                    download(`${lab.id}.json`, JSON.stringify(report, null, 2))
                  }
                >
                  <Download size={17} />
                </button>
              )}
            </div>
            {report ? (
              <>
                <p className="small muted">
                  {new Date(report.at).toLocaleString("ru-RU")}
                </p>
                {report.checks.map((c, i) => (
                  <div className="check-result" key={i}>
                    <span
                      className={`status-tag ${c.status === "passed" ? "success" : c.status === "failed" ? "danger" : ""}`}
                    >
                      {c.status === "passed"
                        ? "Passed"
                        : c.status === "failed"
                          ? "Failed"
                          : "Not checked"}
                    </span>
                    <p>{c.name}</p>
                    <small>
                      Ожидалось: <code>{c.expected}</code>
                    </small>
                    <small>
                      Получено: <code>{c.observed || "(нет вывода)"}</code>
                    </small>
                    {c.status !== "passed" && (
                      <p className="small muted">{c.diagnostic}</p>
                    )}
                  </div>
                ))}
                {report.assisted && (
                  <p className="small muted">
                    С помощью полного решения. Самостоятельный навык не
                    подтверждён.
                  </p>
                )}
              </>
            ) : (
              <p className="muted">
                Not checked. Запустите проверку фактического состояния или
                импортируйте отчёт.
              </p>
            )}
          </section>
          <section className="panel hints">
            <div className="section-heading">
              <h2>
                <Lightbulb size={18} />
                Подсказки
              </h2>
              <span className="muted">{hintCount} / 5</span>
            </div>
            {lab.hints.slice(0, hintCount).map((h, i) => (
              <div className="hint" key={i}>
                <strong>Уровень {i + 1}</strong>
                {i === 4 ? (
                  <pre>
                    <code>{h}</code>
                  </pre>
                ) : (
                  <p>{h}</p>
                )}
              </div>
            ))}
            {hintCount < 5 && (
              <button
                className="button secondary full"
                onClick={() => void reveal()}
              >
                {hintCount === 4
                  ? "Открыть полное решение"
                  : "Открыть подсказку"}
              </button>
            )}
            <p className="small muted">
              Полное решение отмечает задачу как выполненную с помощью. Для
              самостоятельности потребуется аналогичная новая задача.
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}
export function TerminalPage() {
  const [input, setInput] = useState("");
  const [history, setHistory] = useState([
    { command: "help", output: simulate("help") },
  ]);
  return (
    <>
      <PageTitle
        title="Симулятор команд"
        description="Безопасная текстовая модель для первых шагов. Не настоящий Linux."
      />
      <div className="notice">
        Команды не выполняются на устройстве и не подтверждают лабораторную
        работу. Поддерживается ограниченный учебный словарь.
      </div>
      <section className="sim-terminal">
        <div className="terminal-title">
          <span>
            <Terminal size={17} />
            Учебная симуляция
          </span>
          <span>Изолированная модель</span>
        </div>
        <div
          className="terminal-history"
          role="log"
          aria-label="История симулятора"
        >
          {history.map((h, i) => (
            <div key={i}>
              <pre>
                <span className="terminal-prompt">student@academy:~$ </span>
                {h.command}
              </pre>
              <pre>{h.output}</pre>
            </div>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!input.trim()) return;
            if (input.trim() === "clear") setHistory([]);
            else
              setHistory([
                ...history.slice(-39),
                { command: input, output: simulate(input) },
              ]);
            setInput("");
          }}
        >
          <label htmlFor="terminal-command">$</label>
          <input
            id="terminal-command"
            aria-label="Команда симулятора"
            autoComplete="off"
            spellCheck={false}
            placeholder="Введите pwd или help"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button
            type="submit"
            className="icon-button"
            aria-label="Выполнить в симуляторе"
          >
            <ArrowRight size={20} />
          </button>
        </form>
      </section>
      <Link className="text-button" to="/practice">
        Перейти к настоящей практике
        <ArrowRight size={17} />
      </Link>
    </>
  );
}
