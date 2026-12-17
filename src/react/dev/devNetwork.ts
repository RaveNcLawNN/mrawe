// Dev-only switches for the dev backend: slow down, break or empty its answers from inside the app.
// They are sent with each request as ?delay=, ?fail=1, ?empty=1 (see server/server.js).
// Kept in sessionStorage, so they also apply after a reload (F5) and are gone when the tab is closed.

export type ResourceName = "case" | "people" | "locations" | "evidence" | "timeline";

export const RESOURCE_NAMES: readonly ResourceName[] = ["case", "people", "locations", "evidence", "timeline"];

export interface DevNetworkSettings {
  // added to every request, 0 = none
  delayMs: number;
  // these answer with HTTP 500
  fail: ResourceName[];
  // these answer with [] (not "case": it is a single object)
  empty: ResourceName[];
}

export const NO_DEV_SETTINGS: DevNetworkSettings = { delayMs: 0, fail: [], empty: [] };

const STORAGE_KEY = "remotion_dev_network";

function isResourceName(value: unknown): value is ResourceName {
  return RESOURCE_NAMES.some((name) => name === value);
}

export function readDevNetworkSettings(): DevNetworkSettings {
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null");
    if (parsed === null || typeof parsed !== "object") return NO_DEV_SETTINGS;
    const fields = parsed as Record<string, unknown>;
    return {
      delayMs: typeof fields.delayMs === "number" && fields.delayMs > 0 ? fields.delayMs : 0,
      fail: Array.isArray(fields.fail) ? fields.fail.filter(isResourceName) : [],
      empty: Array.isArray(fields.empty) ? fields.empty.filter(isResourceName) : [],
    };
  } catch {
    return NO_DEV_SETTINGS;
  }
}

export function writeDevNetworkSettings(settings: DevNetworkSettings): void {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

// e.g. "?delay=2000&fail=1" for the request of one resource, "" if no switch is on
export function devQueryFor(name: ResourceName): string {
  const settings = readDevNetworkSettings();
  const params = new URLSearchParams();
  if (settings.delayMs > 0) params.set("delay", String(settings.delayMs));
  if (settings.fail.includes(name)) params.set("fail", "1");
  if (settings.empty.includes(name)) params.set("empty", "1");
  const query = params.toString();
  return query === "" ? "" : "?" + query;
}
