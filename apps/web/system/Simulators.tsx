import { WorkspaceDownload } from "./WorkspaceDownload";
import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { z } from "zod";
import { Back, PageTitle } from "../ui";
import { download } from "../storage";
import {
  sdBase as base,
  simulatorNames,
  systemCourse as c,
  type SimulatorId,
} from "./data";
import {
  capacity,
  storageSize,
  distribute,
  cacheRun,
  queueStep,
  hashKey,
  binarySteps,
  projectRubric,
} from "./models";
import { sdDb, saveSDRecord } from "./storage";
function NumberField({
  label,
  value,
  onChange,
  min = 0,
  max = 1000000000,
  step = 1,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <label className="sd-field">
      {label}
      <input
        type="number"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (Number.isFinite(n)) onChange(Math.max(min, Math.min(max, n)));
        }}
      />
    </label>
  );
}
function Result({ children }: { children: React.ReactNode }) {
  return (
    <div className="sd-result" role="status">
      {children}
    </div>
  );
}
const graphSchema = z
  .object({
    nodes: z
      .array(
        z.object({
          id: z.string(),
          label: z.string().max(40),
          x: z.number().min(0).max(700),
          y: z.number().min(0).max(380),
        }),
      )
      .max(30),
    edges: z.array(z.object({ from: z.string(), to: z.string() })).max(80),
  })
  .refine(
    (g) =>
      new Set(g.nodes.map((n) => n.id)).size === g.nodes.length &&
      g.edges.every(
        (e) =>
          g.nodes.some((n) => n.id === e.from) &&
          g.nodes.some((n) => n.id === e.to) &&
          e.from !== e.to,
      ),
  );
type Graph = z.infer<typeof graphSchema>;
const initialGraph: Graph = {
  nodes: [
    { id: "client", label: "Клиент", x: 30, y: 100 },
    { id: "api", label: "API", x: 260, y: 100 },
    { id: "db", label: "PostgreSQL", x: 500, y: 100 },
  ],
  edges: [
    { from: "client", to: "api" },
    { from: "api", to: "db" },
  ],
};
function Architecture() {
  const [g, setG] = useState<Graph>(initialGraph),
    [from, setFrom] = useState("client"),
    [to, setTo] = useState("api"),
    [status, setStatus] = useState("");
  const stored = useLiveQuery(() => sdDb.records.get("trainer:architecture"));
  function add(
    label: string,
    x = 30 + (g.nodes.length % 3) * 230,
    y = 40 + Math.floor(g.nodes.length / 3) * 85,
  ) {
    if (g.nodes.length >= 30) return;
    setG({
      ...g,
      nodes: [
        ...g.nodes,
        {
          id: crypto.randomUUID(),
          label,
          x: Math.min(700, x),
          y: Math.min(380, y),
        },
      ],
    });
  }
  return (
    <>
      <p>
        Перетащите компонент на схему. На телефоне используйте «Добавить» и
        координаты; связи создаются выбором двух узлов.
      </p>
      <div className="sd-inline">
        {[
          "API",
          "Redis",
          "Broker",
          "Worker",
          "Load balancer",
          "Object storage",
        ].map((label) => (
          <button
            draggable
            onDragStart={(e) => e.dataTransfer.setData("text/plain", label)}
            className="button secondary"
            key={label}
            onClick={() => add(label)}
          >
            Добавить {label}
          </button>
        ))}
      </div>
      <svg
        className="sd-canvas"
        viewBox="0 0 840 450"
        role="img"
        aria-label="Редактируемая архитектурная схема"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const rect = e.currentTarget.getBoundingClientRect(),
            x = Math.max(
              0,
              Math.min(700, ((e.clientX - rect.left) * 840) / rect.width - 55),
            ),
            y = Math.max(
              0,
              Math.min(380, ((e.clientY - rect.top) * 450) / rect.height - 25),
            );
          const label = e.dataTransfer.getData("text/plain");
          if (label.startsWith("node:"))
            setG({
              ...g,
              nodes: g.nodes.map((n) =>
                n.id === label.slice(5) ? { ...n, x, y } : n,
              ),
            });
          else if (label && g.nodes.length < 30) add(label.slice(0, 40), x, y);
        }}
      >
        <defs>
          <marker
            id="sd-arrow"
            markerWidth="10"
            markerHeight="8"
            refX="8"
            refY="4"
            orient="auto"
          >
            <path d="M0 0 L8 4 L0 8" fill="currentColor" />
          </marker>
        </defs>
        {g.edges.map((e, i) => {
          const a = g.nodes.find((n) => n.id === e.from)!,
            b = g.nodes.find((n) => n.id === e.to)!;
          return (
            <line
              key={i}
              x1={a.x + 60}
              y1={a.y + 25}
              x2={b.x + 60}
              y2={b.y + 25}
              stroke="currentColor"
              strokeWidth="2"
              markerEnd="url(#sd-arrow)"
            />
          );
        })}
        {g.nodes.map((n) => (
          <g key={n.id}>
            <rect x={n.x} y={n.y} width="120" height="50" rx="8" />
            <text x={n.x + 60} y={n.y + 29} textAnchor="middle">
              {n.label}
            </text>
          </g>
        ))}
      </svg>
      <div className="sd-controls">
        <label>
          Откуда
          <select
            aria-label="Откуда"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          >
            {g.nodes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Куда
          <select
            aria-label="Куда"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          >
            {g.nodes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.label}
              </option>
            ))}
          </select>
        </label>
        <button
          className="button secondary"
          disabled={
            from === to ||
            !g.nodes.some((n) => n.id === from) ||
            !g.nodes.some((n) => n.id === to) ||
            g.edges.some((e) => e.from === from && e.to === to)
          }
          onClick={() => setG({ ...g, edges: [...g.edges, { from, to }] })}
        >
          Добавить связь
        </button>
      </div>
      <details>
        <summary>Положение, удаление и связи</summary>
        {g.nodes.map((n) => (
          <div className="sd-controls" key={n.id}>
            <span
              draggable
              onDragStart={(e) =>
                e.dataTransfer.setData("text/plain", "node:" + n.id)
              }
            >
              {n.label}
            </span>
            <NumberField
              label={"X " + n.label + " " + n.id.slice(0, 5)}
              value={n.x}
              max={700}
              onChange={(x) =>
                setG({
                  ...g,
                  nodes: g.nodes.map((a) => (a.id === n.id ? { ...a, x } : a)),
                })
              }
            />
            <NumberField
              label={"Y " + n.label + " " + n.id.slice(0, 5)}
              value={n.y}
              max={380}
              onChange={(y) =>
                setG({
                  ...g,
                  nodes: g.nodes.map((a) => (a.id === n.id ? { ...a, y } : a)),
                })
              }
            />
            <button
              className="text-button"
              onClick={() =>
                setG({
                  nodes: g.nodes.filter((a) => a.id !== n.id),
                  edges: g.edges.filter(
                    (e) => e.from !== n.id && e.to !== n.id,
                  ),
                })
              }
            >
              Удалить {n.label}
            </button>
          </div>
        ))}
        {g.edges.map((_, i) => (
          <button
            className="button secondary"
            key={i}
            onClick={() =>
              setG({ ...g, edges: g.edges.filter((_, j) => j !== i) })
            }
          >
            Удалить связь {i + 1}
          </button>
        ))}
      </details>
      <div className="sd-inline">
        <button
          className="button primary"
          onClick={async () => {
            await saveSDRecord("trainer:architecture", JSON.stringify(g));
            setStatus("Схема сохранена");
          }}
        >
          Сохранить схему
        </button>
        <button
          className="button secondary"
          disabled={!stored}
          onClick={() => {
            try {
              setG(graphSchema.parse(JSON.parse(stored!.value)));
              setStatus("Схема загружена");
            } catch {
              setStatus("Неверный формат сохранённой схемы");
            }
          }}
        >
          Загрузить сохранённую
        </button>
        <button
          className="button secondary"
          onClick={() =>
            download("architecture.json", JSON.stringify(g, null, 2))
          }
        >
          Экспорт JSON
        </button>
        <label className="button secondary">
          Импорт JSON
          <input
            type="file"
            accept=".json"
            onChange={async (e) => {
              try {
                const f = e.target.files?.[0];
                if (!f) return;
                if (f.size > 100000) throw Error();
                setG(graphSchema.parse(JSON.parse(await f.text())));
                setStatus("Схема импортирована");
              } catch {
                setStatus("Неверный файл схемы");
              }
            }}
          />
        </label>
      </div>
      <Result>
        {status ||
          `${g.nodes.length} компонентов, ${g.edges.length} связей. Стрелка обозначает выбранную зависимость; требования и протокол запишите в конспект.`}
      </Result>
    </>
  );
}
function Requests() {
  const stages = [
    "DNS",
    "TCP / QUIC",
    "TLS",
    "Gateway",
    "API",
    "База данных",
    "Ответ",
  ];
  const [step, setStep] = useState(0),
    [failed, setFailed] = useState(-1),
    [delay, setDelay] = useState(15);
  const blocked = failed >= 0 && step >= failed;
  return (
    <>
      <p>
        Упрощённая последовательная модель: кеши и multiplexing могут менять
        реальный путь. Задержка каждого достигнутого этапа задаётся ниже.
      </p>
      <div className="sd-controls">
        <NumberField
          label="Задержка этапа, ms"
          value={delay}
          max={2000}
          onChange={setDelay}
        />
        <label>
          Отказ
          <select
            aria-label="Отказ этапа"
            value={failed}
            onChange={(e) => {
              setFailed(+e.target.value);
              setStep(0);
            }}
          >
            <option value={-1}>Нет</option>
            {stages.map((s, i) => (
              <option key={s} value={i}>
                {s}
              </option>
            ))}
          </select>
        </label>
      </div>
      <ol className="sd-request-path">
        {stages.map((s, i) => (
          <li
            className={i === step ? "is-current" : i < step ? "is-done" : ""}
            key={s}
          >
            {s}
            {i === step ? " ← запрос здесь" : ""}
          </li>
        ))}
      </ol>
      <button
        className="button primary"
        disabled={blocked || step === 6}
        onClick={() => setStep(step + 1)}
      >
        Следующий этап
      </button>
      <button className="button secondary" onClick={() => setStep(0)}>
        Новый запрос
      </button>
      <Result>
        {blocked
          ? `Остановка на ${stages[failed]}. Не считаем запрос успешным.`
          : step === 6
            ? "Ответ получен."
            : "Запрос выполняется."}{" "}
        Модельная задержка: {(step + 1) * delay} ms.
      </Result>
    </>
  );
}
function Balance() {
  const [nodes, setNodes] = useState(3),
    [requests, setRequests] = useState(24),
    [mode, setMode] = useState<"round-robin" | "least-load">("round-robin"),
    [failed, setFailed] = useState(-1);
  const loads = distribute(requests, nodes, mode, failed);
  return (
    <>
      <p>
        Каждый запрос имеет стоимость 1–5 условных единиц. Round-robin
        распределяет по очереди, least-load выбирает текущую минимальную
        накопленную работу. Это статическая модель без времени завершения.
      </p>
      <div className="sd-controls">
        <NumberField
          label="Реплики"
          value={nodes}
          min={1}
          max={8}
          onChange={(n) => {
            setNodes(n);
            setFailed(-1);
          }}
        />
        <NumberField
          label="Запросы"
          value={requests}
          max={200}
          onChange={setRequests}
        />
        <label>
          Алгоритм
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as typeof mode)}
          >
            <option value="round-robin">Round-robin</option>
            <option value="least-load">Least-load</option>
          </select>
        </label>
        <label>
          Отключить узел
          <select value={failed} onChange={(e) => setFailed(+e.target.value)}>
            <option value={-1}>Нет</option>
            {loads.map((_, i) => (
              <option key={i} value={i}>
                Узел {i + 1}
              </option>
            ))}
          </select>
        </label>
      </div>
      {loads.map((v, i) => (
        <div className="sd-bar" key={i}>
          <span>
            Узел {i + 1}: {i === failed ? "отказ" : v + " ед."}
          </span>
          <meter min={0} max={Math.max(...loads, 1)} value={v} />
        </div>
      ))}
      <Result>
        {nodes === 1 && failed === 0
          ? "Нет доступных узлов. Запросы не обслужены."
          : `Нагрузка распределена между ${nodes - (failed >= 0 ? 1 : 0)} доступными узлами.`}
      </Result>
    </>
  );
}
function Replication() {
  const [version, setVersion] = useState(0),
    [replica, setReplica] = useState(0),
    [clock, setClock] = useState(0),
    [pending, setPending] = useState<{ version: number; at: number }[]>([]),
    [lag, setLag] = useState(2),
    [shards, setShards] = useState(3),
    [key, setKey] = useState("product-17");
  return (
    <>
      <div className="sd-controls">
        <NumberField
          label="Lag, тактов"
          value={lag}
          max={10}
          onChange={setLag}
        />
        <NumberField
          label="Шарды"
          value={shards}
          min={1}
          max={8}
          onChange={setShards}
        />
        <label>
          Ключ
          <input value={key} onChange={(e) => setKey(e.target.value)} />
        </label>
      </div>
      <button
        className="button primary"
        onClick={() => {
          const v = version + 1;
          setVersion(v);
          if (lag === 0) setReplica(v);
          else setPending([...pending, { version: v, at: clock + lag }]);
        }}
      >
        Записать новую версию
      </button>
      <button
        className="button secondary"
        onClick={() => {
          const t = clock + 1;
          setClock(t);
          setReplica(
            Math.max(
              replica,
              ...pending.filter((p) => p.at <= t).map((p) => p.version),
            ),
          );
          setPending(pending.filter((p) => p.at > t));
        }}
      >
        Такт репликации
      </button>
      <Result>
        Такт {clock}. Primary v{version}, replica v{replica}.{" "}
        {version !== replica
          ? "Чтение replica устарело."
          : "Копия догнала primary."}{" "}
        Ключ «{key}» → шард {hashKey(key, shards) + 1}.
      </Result>
      <p>
        Уменьшение lag относится к новым записям. Реплика копирует данные, шард
        хранит часть ключей. Измените число шардов и наблюдайте перенос ключа;
        modulo hash здесь намеренно прост и не моделирует consistent hashing.
      </p>
    </>
  );
}
function Cache() {
  const [keys, setKeys] = useState("1,2,1,3,1,2,4,1"),
    [size, setSize] = useState(2),
    [ttl, setTtl] = useState(5);
  const parsed = keys.split(",").map((s) => Number(s.trim())),
    valid = parsed.length <= 200 && parsed.every(Number.isFinite);
  const r = cacheRun(valid ? parsed : [], size, ttl);
  return (
    <>
      <div className="sd-controls">
        <label>
          Ключи по порядку
          <input
            aria-label="Ключи кеша"
            value={keys}
            onChange={(e) => setKeys(e.target.value)}
          />
        </label>
        <NumberField
          label="Ёмкость LRU"
          min={1}
          max={20}
          value={size}
          onChange={setSize}
        />
        <NumberField
          label="TTL, запросов"
          min={1}
          max={100}
          value={ttl}
          onChange={setTtl}
        />
      </div>
      <Result>
        {valid
          ? `Hit ${r.hits}, miss ${r.misses}, hit ratio ${Math.round((100 * r.hits) / parsed.length)}%.`
          : "Введите до 200 числовых ключей через запятую."}
      </Result>
      <div className="sd-table-wrap">
        <table>
          <thead>
            <tr>
              <th>Ключ</th>
              <th>Результат</th>
              <th>LRU → MRU после шага</th>
            </tr>
          </thead>
          <tbody>
            {r.trace.map((s, i) => (
              <tr key={i}>
                <td>{s.key}</td>
                <td>{s.hit ? "hit" : "miss"}</td>
                <td>{s.keys.join(", ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        TTL в учебных тактах запроса, при hit срок обновляется. Промах загружает
        значение из условного источника истины. Размер объекта, сеть и stampede
        эта модель не учитывает.
      </p>
    </>
  );
}
function Failure() {
  const [api, setApi] = useState([true, true, true]),
    [db, setDb] = useState(true),
    [cache, setCache] = useState(true),
    [load, setLoad] = useState(180);
  const max = db
    ? Math.min(api.filter(Boolean).length * 100, cache ? 300 : 80)
    : 0;
  return (
    <>
      <p>
        API: 100 RPS на реплику. Условный предел БД: 300 RPS с кешем или 80 без
        него. БД — единственная authoritative копия в этой модели.
      </p>
      <div className="sd-inline">
        {api.map((up, i) => (
          <button
            className="button secondary"
            aria-pressed={up}
            key={i}
            onClick={() => setApi(api.map((v, j) => (j === i ? !v : v)))}
          >
            API {i + 1}: {up ? "работает" : "отказ"}
          </button>
        ))}
        <button className="button secondary" onClick={() => setDb(!db)}>
          БД: {db ? "работает" : "отказ"}
        </button>
        <button className="button secondary" onClick={() => setCache(!cache)}>
          Кеш: {cache ? "работает" : "отказ"}
        </button>
      </div>
      <NumberField
        label="Входной RPS"
        value={load}
        max={1000}
        onChange={setLoad}
      />
      <Result>
        Полезная ёмкость {max} RPS. Обслужено {Math.min(load, max)}, отклонено{" "}
        {Math.max(0, load - max)} RPS.{" "}
        {!db
          ? "SPOF: добавление API не помогает."
          : load > max
            ? "Система перегружена."
            : "Нагрузка укладывается в модель."}
      </Result>
    </>
  );
}
function RPS() {
  const [daily, setDaily] = useState(8640000),
    [peak, setPeak] = useState(4),
    [read, setRead] = useState(90),
    [latency, setLatency] = useState(200);
  const r = capacity(daily, peak, read / 100, latency);
  return (
    <>
      <div className="sd-controls">
        <NumberField
          label="Запросов в сутки"
          value={daily}
          onChange={setDaily}
        />
        <NumberField
          label="Пиковый множитель"
          value={peak}
          min={1}
          max={1000}
          onChange={setPeak}
        />
        <NumberField
          label="Доля чтений, %"
          value={read}
          max={100}
          onChange={setRead}
        />
        <NumberField
          label="Средняя latency, ms"
          value={latency}
          max={60000}
          onChange={setLatency}
        />
      </div>
      <Result>
        Средний RPS: {r.average.toFixed(2)}. Пик: {r.peak.toFixed(2)}. Чтения:{" "}
        {r.reads.toFixed(2)}, записи: {r.writes.toFixed(2)}. Оценка inflight
        L=λW: {r.inflight.toFixed(2)}.
      </Result>
      <p>
        В сутки 86400 секунд. Закон Литтла применяется к устойчивой системе и
        согласованным средним; percentile нельзя подставлять вместо среднего без
        объяснения.
      </p>
    </>
  );
}
function Storage() {
  const [daily, setDaily] = useState(100000),
    [bytes, setBytes] = useState(500),
    [days, setDays] = useState(365),
    [index, setIndex] = useState(30),
    [copies, setCopies] = useState(3),
    [backups, setBackups] = useState(1);
  const r = storageSize(daily, bytes, days, index / 100, copies, backups);
  return (
    <>
      <div className="sd-controls">
        <NumberField
          label="Записей в сутки"
          value={daily}
          onChange={setDaily}
        />
        <NumberField
          label="Байт на запись"
          value={bytes}
          min={1}
          onChange={setBytes}
        />
        <NumberField
          label="Retention, дней"
          value={days}
          min={1}
          max={36500}
          onChange={setDays}
        />
        <NumberField
          label="Надбавка индексов, %"
          value={index}
          max={500}
          onChange={setIndex}
        />
        <NumberField
          label="Рабочих копий"
          value={copies}
          min={1}
          max={10}
          onChange={setCopies}
        />
        <NumberField
          label="Полных backup копий"
          value={backups}
          max={30}
          onChange={setBackups}
        />
      </div>
      <Result>
        Raw: {(r.raw / 1e9).toFixed(2)} GB. Рабочие копии:{" "}
        {(r.live / 1e9).toFixed(2)} GB. Backup: {(r.backup / 1e9).toFixed(2)}{" "}
        GB. Всего {(r.total / 1e9).toFixed(2)} GB /{" "}
        {(r.total / 2 ** 30).toFixed(2)} GiB.
      </Result>
      <p>
        Модель без сжатия, WAL и временного места миграций. Backup считается
        отдельными полными копиями; incremental retention требует другой модели.
        Добавьте эксплуатационный запас по требованиям.
      </p>
    </>
  );
}
function Queue() {
  const [arrivals, setArrivals] = useState(12),
    [workers, setWorkers] = useState(2),
    [rate, setRate] = useState(4),
    [limit, setLimit] = useState(100),
    [state, setState] = useState({
      queued: 0,
      processed: 0,
      dropped: 0,
      tick: 0,
    });
  return (
    <>
      <div className="sd-controls">
        <NumberField
          label="Приходит за такт"
          value={arrivals}
          max={1000}
          onChange={setArrivals}
        />
        <NumberField
          label="Workers"
          value={workers}
          max={30}
          onChange={setWorkers}
        />
        <NumberField
          label="Скорость worker за такт"
          value={rate}
          max={100}
          onChange={setRate}
        />
        <NumberField
          label="Лимит очереди"
          value={limit}
          min={1}
          max={10000}
          onChange={setLimit}
        />
      </div>
      <button
        className="button primary"
        onClick={() => {
          const n = queueStep(state.queued, arrivals, workers, rate, limit);
          setState({
            queued: n.queued,
            processed: state.processed + n.processed,
            dropped: state.dropped + n.dropped,
            tick: state.tick + 1,
          });
        }}
      >
        Следующий такт
      </button>
      <button
        className="button secondary"
        onClick={() =>
          setState({ queued: 0, processed: 0, dropped: 0, tick: 0 })
        }
      >
        Сброс модели
      </button>
      <Result>
        Такт {state.tick}: очередь {state.queued}, обработано {state.processed},
        отклонено {state.dropped}.{" "}
        {arrivals > workers * rate
          ? "Вход превышает обработку."
          : "Обработка успевает за входом."}
      </Result>
      <p>
        Сначала приходит новая работа до лимита, затем workers обрабатывают
        batch. Это дискретная модель без случайных задержек, повторов и сетевых
        гарантий брокера.
      </p>
    </>
  );
}
function Algorithms() {
  const values = [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29],
    [target, setTarget] = useState(17),
    [step, setStep] = useState(0),
    [mode, setMode] = useState("binary");
  const binary = binarySteps(values, target),
    trace =
      mode === "binary"
        ? binary
        : values
            .slice(
              0,
              values.includes(target)
                ? values.indexOf(target) + 1
                : values.length,
            )
            .map((v, i) => ({
              lo: 0,
              hi: values.length - 1,
              mid: i,
              found: v === target,
            })),
    s = trace[Math.min(step, trace.length - 1)];
  return (
    <>
      <div className="sd-controls">
        <NumberField
          label="Искомое значение"
          value={target}
          max={30}
          onChange={(v) => {
            setTarget(v);
            setStep(0);
          }}
        />
        <label>
          Алгоритм
          <select
            value={mode}
            onChange={(e) => {
              setMode(e.target.value);
              setStep(0);
            }}
          >
            <option value="binary">Бинарный поиск</option>
            <option value="linear">Линейный поиск</option>
          </select>
        </label>
      </div>
      <div className="sd-array">
        {values.map((v, i) => (
          <span
            className={
              i === s.mid ? "active" : i < s.lo || i > s.hi ? "excluded" : ""
            }
            key={v}
          >
            {v}
          </span>
        ))}
      </div>
      <button
        className="button primary"
        disabled={step >= trace.length - 1}
        onClick={() => setStep(step + 1)}
      >
        Шаг алгоритма
      </button>
      <button className="button secondary" onClick={() => setStep(0)}>
        Сначала
      </button>
      <Result>
        Сравнение {Math.min(step + 1, trace.length)} из {trace.length}; индекс{" "}
        {s.mid}.{" "}
        {s.found
          ? "Найдено."
          : step >= trace.length - 1
            ? "Значение отсутствует."
            : "Продолжайте поиск."}
      </Result>
      <p>
        Бинарный поиск требует отсортированного набора и сужает интервал;
        линейный не требует сортировки. Стоимость предварительной сортировки не
        включена.
      </p>
    </>
  );
}
function SQL() {
  const [query, setQuery] = useState(
      "SELECT product, MIN(price) AS min_price FROM offers GROUP BY product ORDER BY product;",
    ),
    [output, setOutput] = useState(""),
    [busy, setBusy] = useState(false),
    [epoch, setEpoch] = useState(0);
  const worker = useRef<Worker | null>(null),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const w = new Worker(new URL("./sql.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.current = w;
    w.onmessage = (e) => {
      if (timer.current) clearTimeout(timer.current);
      setOutput(e.data.error ?? JSON.stringify(e.data.result, null, 2));
      setBusy(false);
    };
    w.onerror = () => {
      setOutput(
        "Не удалось запустить SQLite. Перезагрузите тренажёр; для офлайн сначала дождитесь кеширования приложения.",
      );
      setBusy(false);
    };
    return () => {
      w.terminate();
      if (timer.current) clearTimeout(timer.current);
    };
  }, [epoch]);
  return (
    <>
      <p>
        Настоящий SQLite в отдельном Web Worker. Таблица offers(id, source,
        product, price) содержит 5 учебных записей. Это не PostgreSQL: типы,
        concurrency и планы в нём проверяются отдельно локально.
      </p>
      <label>
        Ваш SQL
        <textarea
          aria-label="SQL запрос"
          rows={6}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="sd-inline">
        <button
          className="button primary"
          disabled={busy || !query.trim()}
          onClick={() => {
            setBusy(true);
            setOutput("Выполняется...");
            worker.current?.postMessage(query);
            timer.current = setTimeout(() => {
              worker.current?.terminate();
              setOutput(
                "Лимит 3 секунды. Worker остановлен; база будет создана заново.",
              );
              setBusy(false);
              setEpoch((e) => e + 1);
            }, 3000);
          }}
        >
          Выполнить SQL
        </button>
        <button
          className="button secondary"
          onClick={() => {
            setEpoch((e) => e + 1);
            setOutput("Учебная БД сброшена");
            setBusy(false);
          }}
        >
          Создать БД заново
        </button>
      </div>
      <pre role="log">
        {output ||
          "Задание: найдите минимальную цену каждого товара. Затем добавьте WHERE, JOIN с собственной таблицей и индекс."}
      </pre>
    </>
  );
}
const reportSchema = z
  .object({
    course: z.literal("system-design"),
    exercise: z.literal("first-duplicate"),
    passed: z.boolean(),
    total: z.number().int().min(1),
    failures: z.number().int().nonnegative(),
    code_sha256: z.string().regex(/^[a-f0-9]{64}$/),
    at: z.string(),
  })
  .refine((r) => r.failures <= r.total && r.passed === (r.failures === 0));
function Coding() {
  const stored = useLiveQuery(() => sdDb.records.get("trainer:python-code"));
  const savedReport = useLiveQuery(() =>
    sdDb.records.get("trainer:python-report"),
  );
  const [draft, setDraft] = useState<string | null>(null),
    [status, setStatus] = useState("");
  const code =
    draft ??
    stored?.value ??
    'def first_duplicate(values):\n    """Верните первый повтор по порядку обнаружения либо None."""\n    # Напишите свою реализацию\n    return None\n';
  return (
    <>
      <p>
        Основной язык курса — Python. Реальный Python выполняется локально:
        браузер сохраняет код и принимает фактический отчёт runner. Сайт не
        выдаёт проверку текста за запуск Python.
      </p>
      <label>
        Решение solution.py
        <textarea
          aria-label="Python решение"
          spellCheck={false}
          rows={12}
          value={code}
          onChange={(e) => setDraft(e.target.value)}
        />
      </label>
      <div className="sd-inline">
        <button
          className="button primary"
          onClick={async () => {
            await saveSDRecord("trainer:python-code", code);
            download("solution.py", code, "text/x-python");
            setStatus("Код сохранён и скачан");
          }}
        >
          Сохранить и скачать Python
        </button>
        <WorkspaceDownload label="Скачать настоящий runner" />
      </div>
      <pre>
        <code>
          python3 check_solution.py{`\n`}# В одной папке с вашим solution.py.
          {`\n`}# Создаёт report.json и возвращает exit code тестов.
        </code>
      </pre>
      <p>
        Тесты проверяют пустой вход, отсутствие повторов, ранний повтор, ноль и
        отрицательные значения. Выполнение локальное; импортированный JSON
        остаётся собственным отчётом и может быть изменён, поэтому не является
        защищённой аттестацией.
      </p>
      <label>
        Импорт report.json
        <input
          type="file"
          accept=".json"
          onChange={async (e) => {
            try {
              const file = e.target.files?.[0];
              if (!file) return;
              if (file.size > 100000) throw Error("Слишком большой отчёт");
              const report = reportSchema.parse(JSON.parse(await file.text()));
              const digest = await crypto.subtle.digest(
                "SHA-256",
                new TextEncoder().encode(code),
              );
              const currentHash = [...new Uint8Array(digest)]
                .map((n) => n.toString(16).padStart(2, "0"))
                .join("");
              if (currentHash !== report.code_sha256)
                throw Error(
                  "Отчёт относится к другому коду. Скачайте текущее решение, выполните runner и импортируйте новый отчёт.",
                );
              await saveSDRecord(
                "trainer:python-report",
                JSON.stringify(report),
              );
              setStatus(
                `${report.passed ? "Локальные тесты пройдены" : "Есть ошибки"}: ${report.total - report.failures}/${report.total}. SHA-256 кода: ${report.code_sha256.slice(0, 12)}. Отчёт не проверен независимым reviewer.`,
              );
            } catch (error) {
              setStatus(
                error instanceof Error && !(error instanceof z.ZodError)
                  ? error.message
                  : "Неверный формат отчёта. Используйте check_solution.py из комплекта.",
              );
            }
          }}
        />
      </label>
      <Result>
        {status ||
          (savedReport
            ? "Сохранён локальный отчёт. Проверяйте соответствие коду и границы доказательства; он доступен в экспорте курса."
            : "Локальный отчёт ещё не импортирован.")}
      </Result>
    </>
  );
}
function Interview() {
  const [id, setId] = useState(c.cases[0].id),
    [remaining, setRemaining] = useState(20 * 60),
    [running, setRunning] = useState(false),
    [draftAnswer, setAnswer] = useState<string | null>(null),
    [checks, setChecks] = useState<string[]>([]);
  const item = c.cases.find((x) => x.id === id)!;
  const previous = useLiveQuery(
    () => sdDb.records.get("interview:" + id),
    [id],
  );
  const answer = draftAnswer ?? previous?.value ?? "";
  useEffect(() => {
    if (!running || remaining === 0) return;
    const t = setInterval(() => setRemaining((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [running, remaining]);
  return (
    <>
      <label>
        Кейс
        <select
          value={id}
          onChange={(e) => {
            setId(e.target.value);
            setAnswer(null);
            setChecks([]);
            setRemaining(1200);
            setRunning(false);
          }}
        >
          {c.cases.map((x) => (
            <option key={x.id} value={x.id}>
              {x.title}
            </option>
          ))}
        </select>
      </label>
      <p>
        {item.requirements.join(". ")}. Уточните требования, оцените нагрузку и
        защитите один компромисс. Не смотрите образец до своей попытки.
      </p>
      <div className="sd-inline">
        <button className="button primary" onClick={() => setRunning(!running)}>
          {running ? "Пауза" : "Начать / продолжить"}
        </button>
        <span>
          Осталось {Math.floor(remaining / 60)}:
          {String(remaining % 60).padStart(2, "0")}
        </span>
      </div>
      <label>
        Ваш дизайн
        <textarea
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          rows={8}
        />
      </label>
      <button
        className="button secondary"
        onClick={async () => {
          await saveSDRecord("interview:" + id, answer);
          setRunning(false);
        }}
      >
        Сохранить ответ и остановить таймер
      </button>
      <h3>Самопроверка по рубрике</h3>
      {projectRubric.map((x) => (
        <label key={x} className="sd-checkbox">
          <input
            type="checkbox"
            checked={checks.includes(x)}
            onChange={() =>
              setChecks(
                checks.includes(x)
                  ? checks.filter((y) => y !== x)
                  : [...checks, x],
              )
            }
          />
          {x}
        </label>
      ))}
      <Result>
        Разобрано пунктов: {checks.length}/{projectRubric.length}. Это
        самопроверка структуры, не экспертная оценка архитектуры.
      </Result>
      <details>
        <summary>Запросить ориентир</summary>
        <p>{item.decisions}</p>
        <p>{item.tradeoff}</p>
      </details>
    </>
  );
}
function Bottleneck() {
  const [api, setApi] = useState(100),
    [replicas, setReplicas] = useState(2),
    [db, setDb] = useState(120),
    [workers, setWorkers] = useState(160),
    [input, setInput] = useState(180);
  const capacities = [api * replicas, db, workers],
    min = Math.min(...capacities),
    names = ["API", "База данных", "Workers"];
  return (
    <>
      <div className="sd-controls">
        <NumberField
          label="RPS одной API"
          value={api}
          min={1}
          max={1000}
          onChange={setApi}
        />
        <NumberField
          label="Количество API"
          value={replicas}
          min={1}
          max={10}
          onChange={setReplicas}
        />
        <NumberField
          label="Ёмкость БД, RPS"
          value={db}
          min={1}
          max={5000}
          onChange={setDb}
        />
        <NumberField
          label="Ёмкость workers, RPS"
          value={workers}
          min={1}
          max={5000}
          onChange={setWorkers}
        />
        <NumberField
          label="Входной поток, RPS"
          value={input}
          max={5000}
          onChange={setInput}
        />
      </div>
      {capacities.map((v, i) => (
        <div className="sd-bar" key={i}>
          <span>
            {names[i]}: {v} RPS
          </span>
          <meter value={v} max={Math.max(...capacities)} />
        </div>
      ))}
      <Result>
        Узкое место: {names[capacities.indexOf(min)]}. Полезный throughput ≤{" "}
        {Math.min(input, min)} RPS. Избыток {Math.max(0, input - min)} RPS.
      </Result>
      <p>
        Модель последовательного обязательного пути без очередей и зависимости
        latency от насыщения. Увеличьте API вдвое и проверьте, почему это не
        меняет лимит базы. В реальности bottleneck подтверждают профилем и
        метриками.
      </p>
    </>
  );
}
export function Simulators() {
  const { id } = useParams();
  const components: Record<SimulatorId, React.ComponentType> = {
    architecture: Architecture,
    requests: Requests,
    balance: Balance,
    replication: Replication,
    cache: Cache,
    failure: Failure,
    rps: RPS,
    storage: Storage,
    queue: Queue,
    algorithms: Algorithms,
    sql: SQL,
    coding: Coding,
    interview: Interview,
    bottleneck: Bottleneck,
  };
  const Component =
    id && id in components ? components[id as SimulatorId] : undefined;
  return (
    <>
      <Back to={base + "/trainers"}>К тренажёрам</Back>
      <PageTitle
        title={simulatorNames[id as SimulatorId] ?? "Тренажёр не найден"}
      />
      {Component && (
        <section className="panel sd-stack">
          <Component />
        </section>
      )}
    </>
  );
}
