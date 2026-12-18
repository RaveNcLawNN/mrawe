// @ts-check
// The shared Workspace (Exercise 7): who is connected, and which evidence is bookmarked.
// In memory only: when the server restarts, everybody gets a new name and the bookmarks are empty again.
// It is the only code that knows all connections: a message handler calls broadcast() instead of looping over
// sockets itself.

/** @import { WebSocket } from "ws" */
/** @import { ServerMessage } from "../src/workspaceProtocol.ts" */

export class WorkspaceSession {
  // "#": private, only the session's own methods can read or change these

  // open connection → its display name
  /** @type {Map<WebSocket, string>} */
  #members = new Map();

  // the shared bookmark ids; a Set, because an id is either in it or not
  /** @type {Set<string>} */
  #bookmarks = new Set();

  // adds a connection under a random name that nobody in the session has; returns the name
  /** @param {WebSocket} socket */
  join(socket) {
    let name;
    do {
      name = `Investigator-${100 + Math.floor(Math.random() * 900)}`;
    } while (this.names().includes(name));
    this.#members.set(socket, name);
    return name;
  }

  /** @param {WebSocket} socket */
  leave(socket) {
    this.#members.delete(socket);
  }

  names() {
    return [...this.#members.values()];
  }

  bookmarks() {
    return [...this.#bookmarks];
  }

  // to one connection
  /**
   * @param {WebSocket} socket
   * @param {ServerMessage} message
   */
  send(socket, message) {
    socket.send(JSON.stringify(message));
  }

  // to every connection in the session
  /** @param {ServerMessage} message */
  broadcast(message) {
    for (const socket of this.#members.keys()) {
      this.send(socket, message);
    }
  }
}
