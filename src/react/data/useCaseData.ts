import { fetchCaseData } from "../api/caseApi.ts";
import { useApi } from "./useApi.ts";

// the type components get the data as; they import it from here, not from the API layer
export type { CaseData } from "../api/caseApi.ts";

// The case data every view needs (case, people, locations, evidence), loaded once by App.
// fetchCaseData is a module function, so it is the same on every render and loads only once.
export function useCaseData() {
  return useApi(fetchCaseData);
}
