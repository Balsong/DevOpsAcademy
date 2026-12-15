export function capacity(
  daily: number,
  peak: number,
  readFraction: number,
  latencyMs: number,
) {
  const avg = daily / 86400,
    p = avg * peak;
  return {
    average: avg,
    peak: p,
    reads: p * readFraction,
    writes: p - p * readFraction,
    inflight: (p * latencyMs) / 1000,
  };
}
export function storageSize(
  daily: number,
  bytes: number,
  days: number,
  indexRatio: number,
  copies: number,
  backupCopies: number,
) {
  const raw = daily * bytes * days,
    live = raw * (1 + indexRatio) * copies,
    backup = raw * (1 + indexRatio) * backupCopies;
  return { raw, live, backup, total: live + backup };
}
export function distribute(
  requests: number,
  nodes: number,
  mode: "round-robin" | "least-load",
  failed: number = -1,
) {
  const loads = Array(nodes).fill(0) as number[],
    available = loads.map((_, i) => i).filter((i) => i !== failed);
  if (!available.length) return loads;
  for (let i = 0; i < requests; i++) {
    const index =
      mode === "round-robin"
        ? available[i % available.length]
        : available.reduce(
            (best, j) => (loads[j] < loads[best] ? j : best),
            available[0],
          );
    loads[index] += 1 + (i % 5);
  }
  return loads;
}
export function cacheRun(keys: number[], size: number, ttl: number) {
  const cache = new Map<number, number>();
  let hits = 0;
  const trace: { key: number; hit: boolean; keys: number[] }[] = [];
  keys.forEach((key, t) => {
    for (const [k, expiry] of cache) if (expiry <= t) cache.delete(k);
    const hit = cache.has(key);
    if (hit) hits++;
    cache.delete(key);
    cache.set(key, t + ttl);
    while (cache.size > size) cache.delete(cache.keys().next().value!);
    trace.push({ key, hit, keys: [...cache.keys()] });
  });
  return { hits, misses: keys.length - hits, trace };
}
export function queueStep(
  queued: number,
  arrivals: number,
  workers: number,
  rate: number,
  limit: number,
) {
  const offered = queued + arrivals,
    accepted = Math.min(offered, limit),
    dropped = Math.max(0, offered - limit),
    processed = Math.min(accepted, workers * rate);
  return { queued: accepted - processed, processed, dropped };
}
export function hashKey(key: string, nodes: number) {
  return [...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 0) % nodes;
}
export function binarySteps(values: number[], target: number) {
  let lo = 0,
    hi = values.length - 1;
  const steps: { lo: number; hi: number; mid: number; found: boolean }[] = [];
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2),
      found = values[mid] === target;
    steps.push({ lo, hi, mid, found });
    if (found) break;
    if (values[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return steps;
}
export const projectRubric = [
  "Требования и расчёты",
  "Корректность и инварианты",
  "API и данные",
  "Отказы и восстановление",
  "Безопасность",
  "Измерение и стоимость",
];
