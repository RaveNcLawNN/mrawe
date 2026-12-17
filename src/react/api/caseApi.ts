// API access: the only code that knows the backend's URLs and the shape of its answers.
// No React and no state: each function fetches, checks the JSON (validate.ts) and returns domain objects, or throws.
// Loading states, retries and cancellation are the hooks' job (src/react/data/), showing them the components'.

import type { CaseFile, CaseLocation, Evidence, Person, TimelineEvent } from "../../types.ts";
import { parseCaseFile, parseEvidence, parseLocations, parsePeople, parseTimeline } from "../../validate.ts";
import { fetchJson } from "../../utils/fetchJson.ts";
import { devQueryFor, type ResourceName } from "../dev/devNetwork.ts";

// what every view needs; loaded once by App
export interface CaseData {
  caseFile: CaseFile;
  evidence: Evidence[];
  people: Person[];
  locations: CaseLocation[];
}

// dev: from the backend (npm run server), e.g. "/api/evidence", plus the dev panel's switches ("?delay=2000");
// the GitHub Pages build has no backend, so the static file, e.g. "data/evidence.json"
function dataUrl(name: ResourceName): string {
  return import.meta.env.DEV ? `/api/${name}${devQueryFor(name)}` : `data/${name}.json`;
}

// GET case, people, locations, evidence; people first: evidence resolves its person references against them.
// signal: aborting it cancels the request that is running, and the ones after it are not started.
export async function fetchCaseData(signal?: AbortSignal): Promise<CaseData> {
  const caseFile = parseCaseFile(await fetchJson(dataUrl("case"), signal));
  const people = parsePeople(await fetchJson(dataUrl("people"), signal));
  const locations = parseLocations(await fetchJson(dataUrl("locations"), signal));
  const evidence = parseEvidence(await fetchJson(dataUrl("evidence"), signal), people);
  return { caseFile, evidence, people, locations };
}

// GET timeline. Not part of CaseData: only the Timeline and the Dashboard show it, and each loads it itself,
// so a slow or failing timeline does not hold up the other views.
// people: to resolve the events' person references.
export async function fetchTimeline(people: readonly Person[], signal?: AbortSignal): Promise<TimelineEvent[]> {
  return parseTimeline(await fetchJson(dataUrl("timeline"), signal), people);
}
