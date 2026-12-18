import { useWorkspaceSession, type ConnectionStatus } from "../data/WorkspaceSessionContext.tsx";

const STATUS_TEXT: Record<ConnectionStatus, string> = {
  connecting: "Connecting…",
  live: "Live",
  disconnected: "Disconnected",
};

// The live Workspace (Exercise 7): the connection's status, this tab's name and who else is connected.
export function LiveSessionPanel() {
  const { status, myName, onlineNames, sharedBookmarks } = useWorkspaceSession();

  return (
    <div className="live-session">
      <div className="live-session-header">
        <h3>Live session</h3>
        {/* role="status": screen readers announce a change */}
        <span role="status" className={"live-status live-status-" + status}>
          {STATUS_TEXT[status]}
        </span>
      </div>

      {status === "live" ? (
        <>
          {myName && (
            <p>
              You are <strong>{myName}</strong>.
            </p>
          )}
          <p>
            Online now ({onlineNames.length}):{" "}
            {onlineNames.map((name) => (
              <span key={name} className="tag-chip">
                {name === myName ? `${name} (you)` : name}
              </span>
            ))}
          </p>
          <p className="hint-text">
            Shared bookmarks on the server: {sharedBookmarks.length === 0 ? "none yet" : sharedBookmarks.join(", ")}
          </p>
        </>
      ) : (
        <p className="hint-text">
          {status === "connecting"
            ? "Connecting to the live session…"
            : "Not connected to the live session. Reload the page to try again."}
        </p>
      )}
    </div>
  );
}
