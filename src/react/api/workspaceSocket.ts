// API access for the live Workspace (Exercise 7): the only code that opens the WebSocket, knows its URL and turns
// its JSON into ServerMessage objects. No React and no state: what a message means is decided in
// src/react/data/WorkspaceSessionContext.tsx.

import type { ClientMessage, ServerMessage } from "../../workspaceProtocol.ts";

// The page's own host, e.g. ws://localhost:5173/ws: the Vite dev server passes /ws on to the backend
// (vite.config.js), like /api. Without a backend (GitHub Pages) the connection fails: "Disconnected".
function socketUrl(): string {
  const protocol = location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${location.host}/ws`;
}

export interface WorkspaceSocketHandlers {
  onOpen: () => void;
  onMessage: (message: ServerMessage) => void;
  // the server or the network closed it, or it never opened
  onClose: () => void;
}

export interface WorkspaceSocket {
  send: (message: ClientMessage) => void;
}

// Opens the connection. Aborting `signal` closes it and removes the handlers first, so a connection that is no
// longer needed cannot change any state (like an aborted fetch in useApi).
export function openWorkspaceSocket(handlers: WorkspaceSocketHandlers, signal: AbortSignal): WorkspaceSocket {
  const socket = new WebSocket(socketUrl());

  socket.addEventListener(
    "open",
    () => {
      log("open");
      handlers.onOpen();
    },
    { signal },
  );
  socket.addEventListener(
    "message",
    (event) => {
      log("message", event.data);
      // trusted as it is: the server is ours (the server does not trust the browser, see server/workspaceSocket.js)
      handlers.onMessage(JSON.parse(String(event.data)) as ServerMessage);
    },
    { signal },
  );
  socket.addEventListener(
    "close",
    (event) => {
      // 1000: closed on purpose; 1006: no close handshake, e.g. the server stopped or the network broke
      log("close", event.code, event.wasClean ? "(clean)" : "(not clean)");
      handlers.onClose();
    },
    { signal },
  );
  // the browser gives no details (on purpose, for security); a "close" always follows
  socket.addEventListener("error", () => log("error"), { signal });

  signal.addEventListener("abort", () => {
    log("closed by the app");
    // Still connecting (in development StrictMode closes the first connection right away): closing in the middle
    // of the handshake makes the browser and the Vite proxy report errors, so it is closed once it is open.
    if (socket.readyState === WebSocket.CONNECTING) {
      socket.addEventListener("open", () => socket.close(1000));
    } else {
      socket.close(1000);
    }
  });

  return {
    send(message) {
      log("send", message);
      socket.send(JSON.stringify(message));
    },
  };
}

// the connection's lifecycle in the browser console (Demo 2), only with npm run dev
function log(...details: unknown[]) {
  if (import.meta.env.DEV) {
    // eslint-disable-next-line no-console -- deliberate: open / message / close / error while testing
    console.info("[ws]", ...details);
  }
}
