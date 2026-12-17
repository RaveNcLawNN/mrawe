import { loadCaseData } from "./loadCaseData.ts";
import { useApi } from "./useApi.ts";

// The case data every view needs (case, people, locations, evidence), loaded once by App.
// loadCaseData is a module function, so it is the same on every render and loads only once.
export function useCaseData() {
  return useApi(loadCaseData);
}
