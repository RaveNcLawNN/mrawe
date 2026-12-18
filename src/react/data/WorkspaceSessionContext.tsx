import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { openWorkspaceSocket } from "../api/workspaceSocket.ts";

export type ConnectionStatus = "connecting" | "live" | "disconnected";

interface WorkspaceSessionValue {
  status: ConnectionStatus;
  // this tab's display name, given by the server ("welcome"); null until it arrives
  myName: string | null;
  // everybody connected, this tab included ("presence-updated")
  onlineNames: string[];
  // the shared bookmarks as the server last sent them ("workspace-state", "bookmarks-updated")
  sharedBookmarks: string[];
}

// null = used outside of <WorkspaceSessionProvider>
const WorkspaceSessionContext = createContext<WorkspaceSessionValue | null>(null);

// The live Workspace (Exercise 7): one WebSocket per tab, open as long as the app is, so switching views does not
// reconnect (and give the tab a new name). Everything here comes from the server; nothing is decided locally.
export function WorkspaceSessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const [myName, setMyName] = useState<string | null>(null);
  const [onlineNames, setOnlineNames] = useState<string[]>([]);
  const [sharedBookmarks, setSharedBookmarks] = useState<string[]>([]);

  // a connection is needed because the app is on screen: an effect, closed in the cleanup
  useEffect(() => {
    const controller = new AbortController();
    const socket = openWorkspaceSocket(
      {
        onOpen: () => {
          setStatus("live");
          // the first message: ask for the current state, the server answers with "workspace-state"
          socket.send({ type: "request-state" });
        },
        onMessage: (message) => {
          // after `case "welcome"` TypeScript knows that the message has a name
          switch (message.type) {
            case "welcome":
              setMyName(message.name);
              break;
            case "presence-updated":
              setOnlineNames(message.names);
              break;
            case "workspace-state":
            case "bookmarks-updated":
              setSharedBookmarks(message.bookmarks);
              break;
          }
        },
        onClose: () => setStatus("disconnected"),
      },
      controller.signal,
    );
    // when the app unmounts (in development also StrictMode's test unmount)
    return () => controller.abort();
  }, []);

  // React 19: no .Provider needed
  return (
    <WorkspaceSessionContext value={{ status, myName, onlineNames, sharedBookmarks }}>
      {children}
    </WorkspaceSessionContext>
  );
}

export function useWorkspaceSession(): WorkspaceSessionValue {
  const value = useContext(WorkspaceSessionContext);
  if (value === null) {
    throw new Error("useWorkspaceSession() must be used inside <WorkspaceSessionProvider>");
  }
  return value;
}
