import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";

import { logger } from "./logger";

/**
 * Per-problem view counter. Privacy-conscious by design:
 *   - We only persist `{ id -> { date -> count } }` to disk. No IPs, no UAs,
 *     no user identifiers ever leave memory.
 *   - To dedupe by day we keep an in-memory Set of opaque hashes derived from
 *     `(remoteAddr + userAgent + today)`. The set is rotated/cleared whenever
 *     the day rolls over, so nothing about any visitor lives past 24h.
 *   - Per-day counts let the client draw a小 sparkline showing access trend
 *     over the last N days, while still revealing nothing about who visited.
 */

const PERSIST_PATH = path.resolve(
  process.cwd(),
  "data",
  "bank-views.json",
);

// id -> (YYYY-MM-DD -> count)
const daily: Map<string, Map<string, number>> = new Map();

let dedupeDay = todayKey();
let dedupeSet: Set<string> = new Set();

function todayKey(): string {
  // YYYY-MM-DD in UTC; good enough for "去重按天"
  return new Date().toISOString().slice(0, 10);
}

function load(): void {
  try {
    if (!fs.existsSync(PERSIST_PATH)) return;
    const raw = fs.readFileSync(PERSIST_PATH, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return;
    for (const [id, val] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof val === "number" && Number.isFinite(val) && val >= 0) {
        // Legacy format: only a total was stored. Bucket it under a synthetic
        // "legacy" date so the total is preserved but doesn't pollute the
        // recent timeseries window.
        const m = new Map<string, number>();
        m.set("legacy", Math.floor(val));
        daily.set(id, m);
      } else if (val && typeof val === "object") {
        const m = new Map<string, number>();
        for (const [date, n] of Object.entries(val as Record<string, unknown>)) {
          if (typeof n === "number" && Number.isFinite(n) && n >= 0) {
            m.set(date, Math.floor(n));
          }
        }
        if (m.size > 0) daily.set(id, m);
      }
    }
    logger.info({ count: daily.size, path: PERSIST_PATH }, "loaded bank views");
  } catch (err) {
    logger.warn({ err }, "failed to load bank views");
  }
}

function writeNow(): void {
  try {
    fs.mkdirSync(path.dirname(PERSIST_PATH), { recursive: true });
    const obj: Record<string, Record<string, number>> = {};
    for (const [id, m] of daily.entries()) {
      const inner: Record<string, number> = {};
      for (const [date, n] of m.entries()) inner[date] = n;
      obj[id] = inner;
    }
    const tmp = `${PERSIST_PATH}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(obj), "utf8");
    fs.renameSync(tmp, PERSIST_PATH);
  } catch (err) {
    logger.warn({ err }, "failed to persist bank views");
  }
}

let persistTimer: NodeJS.Timeout | null = null;
const DEBOUNCE_MS = 500;
function persist(): void {
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    persistTimer = null;
    writeNow();
  }, DEBOUNCE_MS);
}
process.on("beforeExit", () => {
  if (persistTimer) {
    clearTimeout(persistTimer);
    persistTimer = null;
    writeNow();
  }
});

load();

function rotateDayIfNeeded(): void {
  const t = todayKey();
  if (t !== dedupeDay) {
    dedupeDay = t;
    dedupeSet = new Set();
  }
}

function totalFor(m: Map<string, number> | undefined): number {
  if (!m) return 0;
  let s = 0;
  for (const n of m.values()) s += n;
  return s;
}

/**
 * Record a view for `id`. Returns the updated total view count.
 * If `dedupeFingerprint` matches a visitor already counted today, the count
 * is not incremented but the current total is still returned.
 */
export function recordView(
  id: string,
  dedupeFingerprint: string,
): number {
  rotateDayIfNeeded();
  const key = `${id}|${crypto
    .createHash("sha256")
    .update(`${dedupeDay}|${dedupeFingerprint}`)
    .digest("hex")
    .slice(0, 16)}`;
  if (!dedupeSet.has(key)) {
    dedupeSet.add(key);
    let m = daily.get(id);
    if (!m) {
      m = new Map();
      daily.set(id, m);
    }
    m.set(dedupeDay, (m.get(dedupeDay) ?? 0) + 1);
    persist();
  }
  return totalFor(daily.get(id));
}

export function getViews(id: string): number {
  return totalFor(daily.get(id));
}

/**
 * Return per-day view counts for `id` over the last `days` days, ending today
 * (UTC). Days with no views are filled with 0 so the client can render a
 * fixed-width sparkline without gap handling.
 */
export function getTimeseries(
  id: string,
  days: number,
): { date: string; count: number }[] {
  rotateDayIfNeeded();
  const n = Math.max(1, Math.min(60, Math.floor(days)));
  const m = daily.get(id);
  const result: { date: string; count: number }[] = [];
  const today = new Date(`${todayKey()}T00:00:00Z`);
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(d.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    result.push({ date: key, count: m?.get(key) ?? 0 });
  }
  return result;
}
