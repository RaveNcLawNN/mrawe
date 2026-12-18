// @ts-check
// The live Workspace (Exercise 7): a WebSocket endpoint at ws://localhost:3000/ws, next to the REST API.
// This file handles each connection's lifecycle and messages; WorkspaceSession keeps who is connected and what is
// bookmarked.

import { WebSocketServer } from "ws";
import { WorkspaceSession } from "./workspaceSession.js";

/** @import { Server } from "node:http" */
/** @import { WebSocket } from "ws" */
/** @import { ClientMessage } from "../src/workspaceProtocol.ts" */

// one shared Workspace for every tab
const session = new WorkspaceSession();

// Uses the HTTP server that also answers /api: a WebSocket starts as an HTTP request to /ws with
// "Upgrade: websocket", and after the "101 Switching Protocols" answer the same connection stays open.
/** @param {Server} httpServer */
export function startWorkspaceSocket(httpServer) {
  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });

  wss.on("connection", (socket) => {
    const name = session.join(socket);
    console.log(`[ws] open: ${name}, ${session.names().length} online`);
    session.send(socket, { type: "welcome", name });
    session.broadcast({ type: "presence-updated", names: session.names() });

    socket.on("message", (data) => {
      console.log(`[ws] message from ${name}: ${data}`);
      handleMessage(socket, String(data));
    });

    // also when the tab is closed (code 1001) or the connection broke (1006)
    socket.on("close", (code) => {
      session.leave(socket);
      console.log(`[ws] close: ${name} (code ${code}), ${session.names().length} online`);
      session.broadcast({ type: "presence-updated", names: session.names() });
    });

    socket.on("error", (error) => {
      console.error(`[ws] error: ${name}`, error);
    });
  });
}

/**
 * @param {WebSocket} socket the connection that sent it
 * @param {string} text the message as it arrived
 */
function handleMessage(socket, text) {
  // only a claim: JSON.parse returns whatever was sent; checking the shape is Demo 9
  /** @type {ClientMessage} */
  let message;
  try {
    message = JSON.parse(text);
  } catch {
    console.warn(`[ws] ignored, not JSON: ${text}`);
    return;
  }

  // "?.": JSON.parse("null") gives null, which has no .type
  switch (message?.type) {
    case "request-state":
      session.send(socket, { type: "workspace-state", bookmarks: session.bookmarks() });
      break;
    default:
      // toggle-bookmark: Demo 6
      console.warn(`[ws] ignored, not handled: ${text}`);
  }
}
