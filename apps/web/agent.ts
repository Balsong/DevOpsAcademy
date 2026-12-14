import { useSyncExternalStore } from "react";
let token = "";
let target = "";
const listeners = new Set<() => void>();
export const isLocal = () =>
  ["127.0.0.1", "localhost"].includes(window.location.hostname) &&
  window.location.protocol === "http:";
export function useAgent() {
  return useSyncExternalStore(
    (callback) => {
      listeners.add(callback);
      return () => {
        listeners.delete(callback);
      };
    },
    () => target,
  );
}
export function disconnect() {
  token = "";
  target = "";
  listeners.forEach((l) => l());
}
export async function agentRequest(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<unknown> {
  if (!isLocal())
    throw new Error(
      "В опубликованной PWA импортируйте JSON-отчёт. Прямое подключение доступно из локального интерфейса.",
    );
  if (!token)
    throw new Error(
      "Сначала подключите локальный агент в разделе «Окружение».",
    );
  const response = await fetch(`http://127.0.0.1:8765${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
    cache: "no-store",
  });
  const data: unknown = await response.json();
  if (!response.ok)
    throw new Error(
      typeof data === "object" && data !== null && "detail" in data
        ? String(data.detail)
        : "Операция агента не выполнена.",
    );
  return data;
}
export async function connect(value: string) {
  token = value.trim();
  try {
    const result = await agentRequest("/health");
    if (
      typeof result !== "object" ||
      result === null ||
      !("target" in result) ||
      typeof result.target !== "string"
    )
      throw new Error("Неожиданный ответ агента.");
    target = result.target;
    listeners.forEach((l) => l());
    return result;
  } catch (e) {
    disconnect();
    throw e;
  }
}
