import raw from "../../../content/system-design/catalog.json" with { type: "json" };
import { sdCatalogSchema } from "./schema";
export const systemCourse = sdCatalogSchema.parse(raw);
export const sdBase = "/system-design";
export const simulatorNames = {
  architecture: "Конструктор архитектуры",
  requests: "Движение сетевого запроса",
  balance: "Балансировка нагрузки",
  replication: "Репликация и шардирование",
  cache: "Кеширование",
  failure: "Отказ компонентов",
  rps: "Калькулятор RPS",
  storage: "Калькулятор хранения",
  queue: "Очереди сообщений",
  algorithms: "Визуализация алгоритмов",
  sql: "Тренажёр SQL",
  coding: "Тренажёр программирования",
  interview: "Архитектурное собеседование",
  bottleneck: "Поиск узких мест",
} as const;
export type SimulatorId = keyof typeof simulatorNames;
