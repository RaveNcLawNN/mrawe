# Data flow: one timeline event, from the file to the screen

Followed end to end: the timeline event **T15** ("The public demonstration is cancelled"), on the Timeline view
(`#/timeline`), with `npm run dev` and the dev backend (`npm run server`). The other case data takes the same path,
except that `App` loads it once through `useCaseData()` instead of a page through `useTimeline()`.

## The path (who calls whom)

```mermaid
flowchart TD
  file["<b>public/data/timeline.json</b><br/>15 events, T15 is the last one"]
  server["<b>server/server.js</b> (port 3000)<br/>GET /api/timeline → sendList('timeline.json')<br/>?delay / ?fail / ?empty for testing"]
  proxy["<b>Vite dev server</b> (port 5173)<br/>proxy: /api/… → localhost:3000<br/>(same origin for the browser, so no CORS)"]
  api["<b>api/caseApi.ts</b> · API access<br/>fetchTimeline(people, signal)<br/>URL → fetchJson (HTTP status) → parseTimeline (shape)"]
  hook["<b>data/useTimeline.ts → data/useApi.ts</b> · hooks<br/>effect starts the request, cleanup aborts it<br/>LoadState: loading / error / success"]
  page["<b>timeline/TimelinePage.tsx</b> · UI<br/>one branch per state: LoadingMessage / ErrorMessage /<br/>EmptyMessage / sorted, filtered list"]
  screen["<b>Screen</b><br/>TimelineEventCard for T15:<br/>'The public demonstration is cancelled'"]

  file -- "read from disk" --> server
  server -- "200, JSON array" --> proxy
  proxy -- "200, JSON array" --> api
  api -- "TimelineEvent[]" --> hook
  hook -- "{ status: 'success', data }" --> page
  page -- "JSX" --> screen
```

In the build (GitHub Pages) there is no backend and no proxy: `fetchTimeline` asks for `data/timeline.json`, a static
file. Everything from the API layer down to the screen is the same.

## In time order (what happens when the Timeline opens)

```mermaid
sequenceDiagram
  participant P as TimelinePage
  participant H as useTimeline / useApi
  participant A as fetchTimeline (caseApi.ts)
  participant S as Vite proxy → server.js
  P->>H: render 1: useTimeline(people)
  H-->>P: { status: "loading" }
  Note over P: spinner on screen
  Note over H: after the render: the effect runs
  H->>A: load(controller.signal)
  A->>S: GET /api/timeline
  S-->>A: 200 + timeline.json
  A->>A: parseTimeline: check every field, person names → ids
  A-->>H: TimelineEvent[] (15)
  H->>H: setFinished(success): a state change
  H-->>P: render 2: { status: "success", data }
  Note over P: list on screen, T15 among the cards
```

Leaving the page or pressing "Reload" before the answer is there runs the effect's cleanup: `controller.abort()` cancels the
request, and the old answer can no longer set the state (Demo 7).

## Each step, and what would break if it silently stopped

| #   | Step                   | Where                                        | If it silently stopped happening                                                                                                                                                       | How you would notice                                                                                                                 |
| --- | ---------------------- | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | The file               | `public/data/timeline.json`                  | Deleted: the endpoint answers 404, the view shows its error. Emptied to `[]`: the view shows "No timeline events have been recorded", which looks like a real empty case.              | Error state and "Request failed … HTTP 404" in the console. The empty case only by comparing with the file.                          |
| 2   | The backend            | `server/server.js`                           | Not running: the proxy answers 502 for every `/api` request. Because `App` loads the case data first, the whole app shows "The case file could not be loaded".                         | Error state with "Try again"; the console says "HTTP 502", the Vite terminal "http proxy error".                                     |
| 3   | The proxy              | `vite.config.js` (`server.proxy`)            | Without it, Vite itself answers `/api/timeline` with 404 (no SPA fallback, `appType: "mpa"`). Pointing the app at `localhost:3000` directly instead would be blocked by CORS.          | Error state; 404 or a CORS error in the Network tab.                                                                                 |
| 4   | The API layer's checks | `api/caseApi.ts`, `fetchJson`, `validate.ts` | Without the `res.ok` check, a 500 answer's body `{ "error": … }` would go on as if it were data. Without `parseTimeline`, a changed format would reach the components and break there. | With the checks: an error state that names the file and field. Without them: a `TypeError` deep in a component, or wrong data shown. |
| 5   | The effect's cleanup   | `data/useApi.ts` (`return () => abort()`)    | Every request would still set the state when it ends: with a slow network an older answer can overwrite a newer one (the races of Demo 7).                                             | Only under delay: the list flips back to an older result. In the Network tab, superseded requests are no longer "canceled".          |
| 6   | Setting the outcome    | `data/useApi.ts` (`setFinished`)             | The component would never be told: it stays "loading" forever, the vanilla app's stuck spinner.                                                                                        | A spinner that never ends, although the Network tab shows a finished 200.                                                            |
| 7   | Rendering each state   | `timeline/TimelinePage.tsx`                  | A missing branch cannot slip through silently: `data` only exists on `{ status: "success" }`, so using it without checking the status is a type error.                                 | `tsc` / the Vite overlay, before it runs.                                                                                            |

## What the network forced us to add (Exercises 3 to 6)

Reading static files, the data was "just there" a few ms after start; with a server it is sometimes slow, sometimes
fails, sometimes empty. That made the following necessary:

- **A state per request** (`LoadState`) instead of "data or null", and a look for each state (spinner, error with
  "Try again", empty state), so "slow", "failed" and "nothing there" do not all look like a blank page.
- **Retry** (`reload()`), because a failure is now something that can pass.
- **Cancellation** (`AbortController` in the effect's cleanup), because a request can now outlive the reason it was
  made for.
- **One place for URLs** (`api/caseApi.ts`), because development and the build now read from different places.

All of it was needed in principle before: `fetch("data/…json")` was a network request too, and it could fail (the
vanilla app's stuck spinner was exactly that path), take long on a slow connection, or answer late. With local files
those cases were just too rare and too fast to see.
