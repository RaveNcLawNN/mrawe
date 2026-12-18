// Dev-only backend (Exercises 6 and 7): serves the case files read-only under /api, and the live Workspace
// (WebSocket) under /ws.
// Not deployed: GitHub Pages still serves the static files in public/data.
import express from "express";
import { startWorkspaceSocket } from "./workspaceSocket.js";

const PORT = 3000;
const DATA_FOLDER = import.meta.dirname + "/../public/data";

const app = express();

// For testing loading, error and empty states, on every endpoint:
//   ?delay=2000  waits 2 seconds before answering
//   ?fail=1      answers with HTTP 500 instead of the data
//   ?empty=1     answers with an empty list (list endpoints only, see sendList)
app.use(async (req, res, next) => {
  const delay = Number(req.query.delay ?? 0);
  if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
  if (req.query.fail) {
    res.status(500).json({ error: "Simulated server error" });
    return;
  }
  next();
});

// sends the unchanged JSON file, or [] for ?empty=1: a successful answer that contains nothing
function sendList(fileName) {
  return (req, res) => {
    if (req.query.empty) {
      res.json([]);
      return;
    }
    res.sendFile(fileName, { root: DATA_FOLDER });
  };
}

// one GET endpoint per resource; case.json is one object, not a list, so it has no empty answer
app.get("/api/case", (req, res) => res.sendFile("case.json", { root: DATA_FOLDER }));
app.get("/api/evidence", sendList("evidence.json"));
app.get("/api/people", sendList("people.json"));
app.get("/api/locations", sendList("locations.json"));
app.get("/api/timeline", sendList("timeline.json"));

const httpServer = app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}/api/evidence`);
  console.log(`Live Workspace at ws://localhost:${PORT}/ws`);
});

// Exercise 7: the live Workspace's WebSocket, on the same server and port as the API
startWorkspaceSocket(httpServer);
