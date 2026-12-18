# Architecture

## Two pages: the React app and the previous vanilla app

| Page           | Entry point           | Code                                                                                                            |
| -------------- | --------------------- | --------------------------------------------------------------------------------------------------------------- |
| `index.html`   | `src/react/main.tsx`  | **the app** (React, all five views): everything in `src/react/`                                                 |
| `vanilla.html` | `src/vanilla/main.ts` | the previous vanilla TypeScript app, kept for comparison: everything in `src/vanilla/` (legacy, see its README) |

```
src/
├── react/          the app (index.html)
├── vanilla/        the previous vanilla app (vanilla.html) – legacy, nothing in react/ imports it
├── types.ts        ┐
├── validate.ts     │ shared by both: no UI, no app state
├── storage.ts      │ (domain types, JSON validation, localStorage read/write helpers,
├── utils/          ┘  fetchJson.ts, format.ts)
└── workspaceProtocol.ts   the live Workspace's message types: shared by the React app and server/ (only types)
```

Checked by following the imports from each entry point: `src/react/main.tsx` reaches only `src/react/`, the five
shared modules and `workspaceProtocol.ts`; `src/vanilla/main.ts` reaches only `src/vanilla/` and the same five.

## Folder structure of the React version: by feature

```
src/react/
├── main.tsx               entry point: mounts <App /> into #root
├── app/                   the shell: App (case data, loading/error, routes, tab title), AppLayout, NavBar,
│                          NotFoundPage
├── api/                   API access: caseApi.ts (fetchCaseData, fetchTimeline, the CaseData type),
│                          workspaceSocket.ts (openWorkspaceSocket: the live Workspace's WebSocket)
├── data/                  hooks: useApi, useCaseData, useTimeline; the bookmarks (BookmarksContext);
│                          the live session (WorkspaceSessionContext: status, names online)
├── components/            UI pieces used by more than one feature: Badge, FilterSelect, LoadingMessage,
│                          ErrorMessage, EmptyMessage
├── dev/                   npm run dev only: DevNetworkPanel and its switches for the dev backend
├── dashboard/             DashboardPage + CaseSummary, HowToCard, StatCard, ReviewProgress, Panel,
│                          RecentEvidenceList, RecentTimelineList
├── people-locations/      PeoplePage, PersonDetailPage, PersonCard, LocationCard, BulletList
├── timeline/              TimelinePage, TimelineEventCard, TimelineFilters
├── evidence/              EvidencePage, EvidenceToolbar, EvidenceCard, EvidenceDetail
└── workspace/             WorkspacePage, HypothesisForm, LiveSessionPanel
```

One folder per feature (= one view of the app), plus `app/` for what surrounds all views, `components/` for UI pieces
several features use, `api/` and `data/` for loading data (see the layers below), and `dev/` for development tools
that are not in the build. All five views are in React now.

## Rule: shared or feature-local?

1. **A component starts in the folder of the feature that needs it.**
2. **It moves to `components/` only when a second feature actually uses it**, and only if it knows nothing about either
   feature (generic props like `text`, `title`, `items`, `children`).
3. **Feature folders may import from `components/`, `data/` and `src/` (types, utils), but not from each other and not
   from `api/`.** Only `app/` imports the feature pages, to route to them.

Examples:

- `Badge` is in `components/`: used by the dashboard (`CaseSummary`, `RecentEvidenceList`) and the timeline
  (`TimelineEventCard`), and it only knows `text` and `variant`.
- `PersonCard` is in `people-locations/`: only the People page uses it, and it is built around a `Person`.
- `StatCard` stays in `dashboard/` although it is generic: nothing else uses it yet. It moves when a second feature
  does.

## Rule: render, event handler or effect?

1. **Render only calculates.** The body of a component turns props, state and context into JSX. Values derived from
   them (`filterAndSortEvidence(...)`, the Dashboard counts) belong here. It changes nothing outside the component, so
   React may call it twice, or again at any time, with the same result.
2. **A change the user caused goes into the event handler**: set state, save to `localStorage` (`toggleBookmark`,
   `saveNote`, `updateEvidence`).
3. **Work that is needed because the component is on screen goes into an effect** (`useEffect`): loading the data,
   timers, listeners on `window`, the document title.

Test: "Would it matter if React called this function twice?" If yes, it does not belong in render.

The `useState(readStoredNotes)` initializers read `localStorage` during the first render. That is a read, done once,
and a second call gives the same value; a write would not be allowed there.

## Rule: API access, hooks, components

Loading data is split into three layers. Each one only calls the one below it.

| Layer                         | Where                                              | Knows                                                                                                                                                                     | Does not know                  |
| ----------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| **UI** (components)           | `app/`, `components/`, the feature folders         | how each state looks (`LoadingMessage`, `ErrorMessage`, `EmptyMessage`), what "empty" means for its data, where "Try again" / "Reload" go                                 | `fetch`, URLs, cancellation    |
| **Application logic** (hooks) | `data/`: `useApi`, `useCaseData`, `useTimeline`    | which request to start and when (mount, `reload()`), the `LoadState` (loading / error / success), aborting the request that is no longer needed                           | URLs, the shape of the answers |
| **API access**                | `api/caseApi.ts`: `fetchCaseData`, `fetchTimeline` | the URLs (`/api/<name>` + dev switches in development, `data/<name>.json` in the build), the shape of the answers (checked with `validate.ts`), the order of the requests | React, state, what is shown    |

```
TimelinePage ── useTimeline(people) ── useApi(load) ── fetchTimeline(people, signal) ── fetchJson ── fetch
   (UI)               (hooks: state, effect, abort)          (API: URL, validation)
```

The whole path of one timeline event, from the JSON file to the screen: `docs/data-flow.md`. How the states look and why:
`docs/adr/0002-loading-error-empty-states.md`.

Enforced by ESLint (`eslint.config.js`): `fetch()`, `fetchJson` and `WebSocket` only in `api/`; components may not
import from `api/` (they import the `CaseData` type from `data/useCaseData.ts`).

The live Workspace (Exercise 7) uses the same layers for its WebSocket: `api/workspaceSocket.ts` opens it and turns
JSON into messages, `data/WorkspaceSessionContext.tsx` keeps the connection in an effect and the server's answers in
state, `workspace/LiveSessionPanel.tsx` shows them. How it works and why: `docs/live-workspace.md`.

If the backend's URLs or the format of its answers changed, only `api/caseApi.ts` would change (plus `validate.ts` and
`types.ts` for a new shape). Hooks and components stay the same as long as `CaseData` and `TimelineEvent` do.

Is it worth it for five read-only GET requests? Against it: three files to follow one request instead of one effect in
the page, and for a single fetch in a single component it would be overkill. Here it pays off: the same logic is used
in three places (App, Dashboard, Timeline), the part that is easy to get wrong (aborting and ignoring stale answers,
see `useApi`) exists once, and only one place has to know that development and the build use different URLs.

## Routing (React Router, hash URLs)

`main.tsx` wraps `App` in `<HashRouter>`; `App` declares the routes with `<Routes>`/`<Route>`.

| URL (`index.html#…`)      | Page                                                                        |
| ------------------------- | --------------------------------------------------------------------------- |
| `#/`                      | Dashboard                                                                   |
| `#/team`                  | redirects to `#/team/people`                                                |
| `#/team/people`           | People & Locations, People tab                                              |
| `#/team/people/:personId` | one person, e.g. `#/team/people/nova-byte`; unknown id → "Person not found" |
| `#/team/locations`        | People & Locations, Locations tab                                           |
| `#/timeline`              | Timeline                                                                    |
| `#/evidence`              | Evidence Catalogue                                                          |
| `#/workspace`             | Investigator Workspace                                                      |
| `#people`, `#dashboard`   | old vanilla links: redirect to `#/team/people` and `#/`                     |
| anything else             | "Page not found"                                                            |

Why `HashRouter` and not `BrowserRouter`: with real paths (`/team/people`) the server must answer every unknown path
with the app's HTML. GitHub Pages cannot do that for a project site, and the dev server runs with `appType: "mpa"`
(no SPA fallback, see `vite.config.js`). Hash URLs need no server support and are still real, bookmarkable addresses.
