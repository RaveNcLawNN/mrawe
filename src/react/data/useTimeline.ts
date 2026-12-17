import { useCallback } from "react";
import type { Person } from "../../types.ts";
import { fetchTimeline } from "../api/caseApi.ts";
import { useApi } from "./useApi.ts";

// The timeline, loaded by the component that shows it (Timeline view, Dashboard).
// people: to resolve the events' person references (from the case data App loaded).
export function useTimeline(people: readonly Person[]) {
  // a new function only when `people` changes, so a re-render does not start a new request
  const load = useCallback((signal: AbortSignal) => fetchTimeline(people, signal), [people]);
  return useApi(load);
}
