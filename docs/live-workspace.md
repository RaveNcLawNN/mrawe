# Live Workspace: WebSockets (Exercise 7)

Several browser tabs share one Workspace session over a WebSocket: each tab gets a display name, sees who else is
connected, and gets the shared bookmark set from the server. Done so far: Demos 1–5 (connection, names and presence,
message protocol, server state). Changing the shared bookmarks from the UI follows in Demo 6; until then the server's
set stays empty.

## Trying it out

```bash
npm run server   # REST API and WebSocket on port 3000
npm run dev      # the app on port 5173; passes /api and /ws on to port 3000
```

Open `http://localhost:5173/#/workspace` in two tabs. The **Live session** box shows the status, the tab's own name
and everyone online. The browser console logs every step with `[ws] …` (only with `npm run dev`), the server terminal
too.

## Files

| File                                         | Side    | What it does                                                                                     |
| -------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------ |
| `src/workspaceProtocol.ts`                   | both    | the message types (`ClientMessage`, `ServerMessage`): only types, no code                        |
| `server/workspaceSocket.js`                  | server  | the endpoint `/ws`: one connection's lifecycle (open, message, close, error), handling messages  |
| `server/workspaceSession.js`                 | server  | `WorkspaceSession`: the connections with their names, the bookmark set, `send()` / `broadcast()` |
| `server/tsconfig.json`                       | server  | type-checks the two files above against the protocol (`npm run typecheck`)                       |
| `vite.config.js`                             | dev     | proxy `/ws` → `ws://localhost:3000`, like `/api`                                                 |
| `src/react/api/workspaceSocket.ts`           | browser | API layer: opens the WebSocket, JSON ↔ message objects, the `[ws]` console log                   |
| `src/react/data/WorkspaceSessionContext.tsx` | browser | the connection in an effect; status, own name, names online, shared bookmarks as React state     |
| `src/react/workspace/LiveSessionPanel.tsx`   | browser | shows them in the Workspace                                                                      |

Same layers as for the REST data (`docs/ARCHITECTURE.md`): only `api/` may use `WebSocket` (ESLint), components get
the session from `useWorkspaceSession()`.

## What happens when a tab connects

```mermaid
sequenceDiagram
  participant B as Browser (new tab)
  participant S as Server (WorkspaceSession)
  participant O as other tabs
  B->>S: GET /ws, Upgrade: websocket
  S-->>B: 101 Switching Protocols
  Note over B: "open": status Live
  B->>S: request-state
  S->>B: welcome { name: "Investigator-274" }
  S->>B: presence-updated { names: [..., "Investigator-274"] }
  S->>O: presence-updated { names: [..., "Investigator-274"] }
  S-->>B: workspace-state { bookmarks: [...] }
  Note over B,S: open until one side closes it
  B--xS: tab closed (close code 1001)
  S->>O: presence-updated { names without it }
```

In development every page load first opens and closes one extra connection (server log: `open` and `close … (code
1000)` right after each other): React's StrictMode mounts the provider, unmounts it and mounts it again, to show that
the effect's cleanup works. The cleanup closes the first connection.

---

## Demo 1: HTTP request-response vs. WebSocket

|                                          | Exercise 6: `fetch("/api/timeline")`                                             | Exercise 7: `new WebSocket("ws://…/ws")`                                                                     |
| ---------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Who can send                             | only the browser asks; the server can only answer                                | both sides, at any time, once the connection is open                                                         |
| How long the connection lives            | one request and its response; then the exchange is over                          | from the handshake until one side closes it or the network breaks: here, as long as the app is open          |
| How the client learns of a server change | not at all, until it asks again ("Reload", a new page load)                      | the server sends a message the moment it happens (`presence-updated` when a tab joins or leaves)             |
| What a message is                        | method + URL, answered with a status code + JSON body                            | a JSON object with a `type` (`src/workspaceProtocol.ts`); no URLs, no status codes                           |
| When it fails                            | that one request fails (HTTP status or network error); asking again is the retry | the connection closes (`close`, code 1006); everything sent while it is closed is missed until it reconnects |

**Why would polling be less suitable for live bookmarks?** Polling trades delay against load: a change shows up only
at the next poll, up to one interval late, and a short interval means every open tab sends a full HTTP request every
few seconds, almost always to hear "nothing changed". Bookmarks change rarely but should appear at once: exactly the
case a server push is for.

**Why does the app still need REST for the case data?** The case data is read-only and loaded once: a request with a
response is the right shape for it. REST gives it HTTP status codes, caching, the existing loading / error / empty
states, and a build that runs on GitHub Pages from static files without any server. The WebSocket carries only what
changes while the app is open (presence, shared bookmarks).

**When is polling reasonable anyway?** When changes are rare and a delay is fine (e.g. checking every few minutes
whether the case status changed), when there are few clients, or when the hosting cannot keep connections open
(static hosting, some serverless platforms and proxies). It reuses the existing REST endpoint and HTTP caching.

**When are Server-Sent Events a better fit?** When only the server sends: notifications, a live feed, the progress of a
long job. SSE is plain HTTP, and `EventSource` reconnects by itself and can resume with `Last-Event-ID`. The browser's
own changes would then go over normal `POST` requests. Bookmarks are sent in both directions, so one WebSocket fits
better.

## Demo 2: Minimal WebSocket lifecycle

The client connects, sends one message (`request-state`) and gets one answer (`workspace-state`); the status in the
Workspace changes from **Connecting…** to **Live**, or to **Disconnected**. Browser console of one tab:

```text
[ws] open
[ws] send {type: request-state}
[ws] message {"type":"welcome","name":"Investigator-274"}
[ws] message {"type":"presence-updated","names":["Investigator-274"]}
[ws] message {"type":"workspace-state","bookmarks":[]}
```

To see `close` and `error`: stop `npm run server` (`[ws] close 1006 (not clean)`, status **Disconnected**), or reload
while it is stopped (`[ws] error`, then `[ws] close 1006`). Reconnecting automatically is Demo 8; for now reload.

**Why does a WebSocket begin with an HTTP handshake?** So that it can use the same port and the same infrastructure as
the web (proxies, the Vite dev server here) and the server can decide like for any request (path, `Origin`, cookies)
whether to accept. The browser sends `GET /ws` with `Upgrade: websocket`; the server answers
`101 Switching Protocols`, and from then on the same TCP connection carries WebSocket messages. That is why
`/api` and `/ws` share port 3000.

**Open, closed, failed attempt in the browser?** Open: `open` has fired, `readyState` is `OPEN`, `send()` works.
Closed: a connection existed and `close` fired (with a code). Failed attempt: there never was an `open`; the browser
fires `error`, then `close` with 1006. `error` carries no reason (no HTTP status), on purpose, so a page cannot probe
other servers with it.

**Deliberate close vs. network failure?** By the close code: a deliberate `close(1000)` sends a close frame (1000,
`wasClean: true`; a closed tab sends 1001). If the server stops or the network breaks, no close frame arrives: 1006,
`wasClean: false`. Both show up in the logs (server: `close: … (code 1001)`). The app also knows when it closes
itself: the cleanup removes the handlers first (`AbortController`), so every `close` the handlers see is one the app
did not ask for. A connection that just goes silent (laptop asleep) may not report anything for a long time: that
needs a heartbeat (Demo 8).

## Demo 3: Client identity and presence

The server gives each connection a random name (`Investigator-` and a number from 100 to 999, unique in the session),
sends it in `welcome`, and sends the new list of names to everybody in `presence-updated` whenever a connection
opens or closes. The panel marks the tab's own name with "(you)". Test: two tabs, then close one.

**Where does the authoritative list live?** On the server, in `WorkspaceSession`'s `#members` (a `Map` from
connection to name). The browsers only show the copy they got last.

**What happens when a connection closes?** The server's `close` handler removes the entry (`session.leave`) and sends
the shorter list to everybody left. That also happens for an unclean close (1006).

**How can a crash or power loss make presence wrong?** Without a close frame the server only notices when TCP does:
when a write fails or the operating system gives up, which can take minutes. Until then the name stays in the list.
A crashed tab is usually noticed quickly (the browser or the operating system closes the TCP connection); a laptop
that loses power or network is not. A heartbeat (ping every few seconds, drop the connection without an answer) fixes that.

**What would be needed to show which evidence someone is viewing?** A new client message, e.g.
`{ type: "viewing"; evidenceId: string | null }`, sent when the evidence detail opens or closes; the server keeps it
per connection next to the name; `presence-updated` sends `{ name, viewingEvidenceId }[]` instead of plain names.

## Demo 4: Small typed message protocol

`src/workspaceProtocol.ts` holds the two unions exactly as the exercise gives them. The browser imports them
(`import type`); the server is plain JavaScript and names them in JSDoc (`/** @import … */`, `@param {ServerMessage}`).
`server/tsconfig.json` checks the server against them, and `npm run typecheck` runs both checks.

**Why is a `type` discriminator better than one object with many optional fields?** Each message has exactly its
fields, and they are required: no combinations that make no sense (`name` and `bookmarks`, or neither). After
`switch (message.type)` TypeScript knows which fields exist, and a misspelled type is an error. All messages are in
one place.

**How are the types shared, and what does that prevent?** One file, used by both sides; it contains only types, so
nothing of it runs: Vite strips it from the bundle, Node never loads it. It prevents the two sides drifting apart:
at runtime a message with a wrong `type` or field name does not fail, it is silently ignored. Tried out: the server
sending `"welcom"` makes `npm run typecheck` fail.

**How would a note update be added?** As new variants next to the existing ones, e.g.
`{ type: "update-note"; evidenceId: string; text: string }` from the browser and
`{ type: "note-updated"; evidenceId: string; text: string }` from the server. The bookmark messages stay as they are,
and a client that does not know the new type yet simply ignores it.

**Where does runtime validation belong?** Where untrusted input arrives: on the server, right after `JSON.parse` in
`handleMessage`, before the `switch` (Demo 9). TypeScript types do not exist at runtime, and anyone can send anything
to `/ws`. In the browser it would belong in the API layer (`api/workspaceSocket.ts`), like `validate.ts` for the
REST data.

## Demo 5: In-memory shared server state

`WorkspaceSession` (`server/workspaceSession.js`) holds the state of the one shared Workspace: a `Set` of bookmark ids
and the `Map` of connections. Both are private (`#`): the only way to reach all connections is `broadcast()`, so no
message handler loops over sockets itself. A new tab gets the state right after joining: its first message is
`request-state`, answered with `workspace-state` from the `Set`. The panel shows it ("Shared bookmarks on the
server"). Restarting the server empties it.

**Why should the server be the source of truth?** Every browser has its own local state (the "Bookmarked Evidence"
list is still per browser, from `localStorage`). If each tab trusted its own copy, two tabs would disagree with no
way to say which is right. The server receives every change in one order, so there is exactly one current state, and
a new tab can only get it from there.

**What is lost on a restart, and why is that acceptable?** The bookmark set, all names and the presence list. Fine
here: the backend is a development server, the exercise asks for memory only, and nothing else is lost (the case data
is in the JSON files, personal notes and bookmarks in each browser's `localStorage`).

**What would change for two isolated sessions?** A `WorkspaceSession` per session instead of the one in
`workspaceSocket.js`, e.g. a `Map` from session id to session. The client says which one it joins
(`/ws?session=…`), the connection handler picks that session. Because broadcasting is a method of the session, a
message cannot reach the other session's tabs.

**Why a database or session store in production?** So the state survives restarts and deployments, and because a
production app runs several server processes: each would have its own `Set`, and tabs connected to different
processes would see different bookmarks. A shared store (a database, Redis with publish/subscribe for the
broadcasts) gives them one state.
