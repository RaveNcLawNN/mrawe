# Project ReMotion – Investigation Portal

Investigate the failure of an AI-assisted rehabilitation robot.

## About

Project ReMotion is a browser-based investigation platform built around a fictional incident.
During a pre-demonstration calibration test, the AI-assisted rehabilitation robot **ReMotion**
loaded the wrong calibration profile and triggered its emergency stop. This application lets an
investigator review the evidence, people, locations, and timeline surrounding the incident, and
build up a working hypothesis about what happened.

This repository contains an existing vanilla-JavaScript (no frameworks used) investigation application. The system is
functional but has accumulated technical debt and inconsistent implementation decisions. Your task
during the course will be to analyse, maintain, refactor, migrate, and extend it.

## Running the application

The project is built and served with [Vite](https://vite.dev/). You need Node.js
`^20.19.0 || >=22.12.0` (see `engines` in `package.json`).

```bash
npm ci        # install the exact dependency versions from package-lock.json
npm run dev   # start the Vite dev server with hot module replacement
```

Then open `http://localhost:5173`. Type errors are reported in the terminal and as an overlay in
the browser while the dev server runs.

For a production build:

```bash
npm run build     # type-check, then bundle + minify into dist/ (fails on type errors)
npm run preview   # serve dist/ locally on http://localhost:4173
```

Checks:

```bash
npm run typecheck      # tsc, no output files
npm run lint           # ESLint (lint:fix applies safe fixes)
npm run format:check   # Prettier (format rewrites files)
```

Opening `index.html` directly from the filesystem (`file://`) does not work: the app loads its case
data with `fetch()` and is made of ES modules, and both need HTTP. A plain static file server on the
project root no longer works either, because the runtime files live in `public/` (see below).

### Dev backend (development only)

A small Express server in `server/server.js` serves the case files read-only. It is **only for local
development**: it is not built, not deployed, and the GitHub Pages deploy still uses the static files in
`public/data/`.

```bash
npm run server   # http://localhost:3000, in a second terminal next to npm run dev
```

With `npm run dev` the app loads all case data from this backend (the Vite dev server passes `/api/...` on
to port 3000), so **start both**; without the backend the app shows its "could not be loaded" message.
`npm run build` / `npm run preview` and GitHub Pages use the static files instead.

| Endpoint             | Returns the same data as     |
| -------------------- | ---------------------------- |
| `GET /api/case`      | `public/data/case.json`      |
| `GET /api/evidence`  | `public/data/evidence.json`  |
| `GET /api/people`    | `public/data/people.json`    |
| `GET /api/locations` | `public/data/locations.json` |
| `GET /api/timeline`  | `public/data/timeline.json`  |

To test slow, failing or empty answers, add to any endpoint:

- `?delay=2000`: answers after 2 seconds
- `?fail=1`: answers with HTTP 500 instead of the data
- `?empty=1`: answers with an empty list `[]` (all endpoints except `/api/case`, which is a single object)

Example: `http://localhost:3000/api/evidence?delay=2000&fail=1`.

The app sets these switches for its own requests from the **Dev backend** panel in the bottom right corner (only with
`npm run dev`, not in the build): a delay for all requests, and "Fail" / "Empty" per resource. They apply to the next
request, are kept in `sessionStorage` (so they survive F5) and are cleared with "Reset" or by closing the tab.

#### Live Workspace (WebSocket)

The same server also runs the **live Workspace**: a WebSocket at `ws://localhost:3000/ws` (the Vite dev server passes
`/ws` on, like `/api`). Every open tab gets a display name and sees who else is connected and the shared bookmarks, in
the **Live session** box of the Workspace. Open `http://localhost:5173/#/workspace` in two tabs to try it. The shared
state is kept in the server's memory only: restarting the server resets it. Without the backend (GitHub Pages) the box
says "Disconnected". Details: `docs/live-workspace.md`.

### Project layout

- `index.html`: the app, loads `src/react/main.tsx` (React; code in `src/react/`, see `docs/ARCHITECTURE.md`)
- `vanilla.html`: the previous vanilla version, loads `src/vanilla/main.ts`, kept for comparison only
- `src/react/`: the React app; data is loaded in three layers: `api/` (requests), `data/` (hooks), components
- `src/vanilla/`: the previous vanilla app (legacy, not used by the React app)
- `src/types.ts`, `src/validate.ts`, `src/storage.ts`, `src/utils/`: shared by both (data model, runtime checks of
  the JSON files, localStorage helpers, formatting)
- `src/workspaceProtocol.ts`: the live Workspace's message types, shared by the React app and the server
- `server/`: the dev-only backend (see above)
- `tsconfig.json`: TypeScript settings (type-checking only, Vite does the compiling); `server/tsconfig.json` for the
  live Workspace's server code
- `styles.css`, `assets/logo/`: processed by Vite
- `public/data/*.json`, `public/assets/people/*.png`: copied as-is and served from the site root,
  because they are loaded by URL at runtime

## Features

- **Dashboard** — case summary and key statistics calculated from the loaded case data.
- **Evidence catalogue** — search, filter (by type, person, location, status, relevance), sort,
  bookmark, and open detailed evidence records.
- **People & Locations** — profile cards for the investigation team and the six key locations.
- **Timeline** — chronological view of case events with filtering and links to related evidence.
- **Investigator workspace** — bookmarked evidence, personal notes, and a hypothesis draft form.
  Workspace data is saved to your browser's local storage and will still be there when you reload
  the page. With the dev backend, a live session shows who else has the portal open.

## Browser requirements

A recent version of any evergreen desktop browser (Chrome, Firefox, Edge, Safari). JavaScript must
be enabled. The layout targets common desktop and tablet widths.

## Project status

This is an existing brownfield application, not a fresh scaffold. It works for everyday use, but
you should expect to find rough edges, inconsistent patterns, and a handful of bugs as you work
with it — that discovery process is part of the course.
