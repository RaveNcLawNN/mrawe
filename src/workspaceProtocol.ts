// The messages of the live Workspace (Exercise 7): what the browser and the server send each other over the
// WebSocket, as JSON. Shared by both sides: the React app imports these types, the server
// (server/workspaceSocket.js) names them in JSDoc, and `npm run typecheck` checks both against this one file.
//
// Every message has a "type"; the type decides which other fields it has (a discriminated union).
// After `if (message.type === "welcome")` TypeScript knows that `message.name` exists.

// browser → server
export type ClientMessage =
  // add the id to the shared bookmarks, or remove it if it is there
  | { type: "toggle-bookmark"; evidenceId: string }
  // "send me the current state", answered with workspace-state
  | { type: "request-state" };

// server → browser
export type ServerMessage =
  // only to the new connection: the display name the server gave it
  | { type: "welcome"; name: string }
  // only to the one that sent request-state: the current shared state
  | { type: "workspace-state"; bookmarks: string[] }
  // to everybody: the bookmarks have changed (the whole new set, not the change)
  | { type: "bookmarks-updated"; bookmarks: string[] }
  // to everybody: someone joined or left; the names of all open connections
  | { type: "presence-updated"; names: string[] };
