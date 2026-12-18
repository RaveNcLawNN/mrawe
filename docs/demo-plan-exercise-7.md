# Exercise 7 – Demo-Plan für Demos 1–5

Sprechvorlage für die Präsentation: was du klickst, was man sieht, was du sagst, und die Antworten auf die Fragen.
Die schriftliche (englische) Fassung mit Vergleichstabelle und denselben Antworten: `docs/live-workspace.md`.

## Überblick

| Demo                         | Dauer  | Was man sieht                                               | Code (Commit)                          |
| ---------------------------- | ------ | ----------------------------------------------------------- | -------------------------------------- |
| 1 HTTP vs. WebSocket         | 3 min  | Network-Tab: `fetch` (eine Antwort) vs. `ws` (bleibt offen) | Doku `a861dba`                         |
| 2 Lifecycle                  | 5 min  | `[ws]`-Log, 101-Handshake, Status Live → Disconnected       | Server `0eaa39e`, Client `621f631`     |
| 3 Identität & Presence       | 3 min  | zwei Fenster, dritter Tab kommt und geht live               | `0eaa39e` (Session), `621f631` (Panel) |
| 4 Typisiertes Protokoll      | 4 min  | `workspaceProtocol.ts`, Tippfehler → Typecheck schlägt fehl | `d647db3`                              |
| 5 Zustand im Server-Speicher | 3 min  | `WorkspaceSession`, lokale vs. Server-Bookmarks, Neustart   | `0eaa39e`                              |
| Abschluss, Fragen            | 2+ min |                                                             |                                        |

Zusammen etwa 20 Minuten. Wenn es knapp wird: in Demo 1 nur die Tabelle zeigen, in Demo 4 den Bonus weglassen.

## Vorbereitung (10 Minuten vorher)

1. In VS Code: `git status` muss sauber sein, `git log --oneline -6` zeigt die vier Exercise-7-Commits.
2. **Terminal 1:** `npm run server`. Erwartet:
   ```text
   Backend running at http://localhost:3000/api/evidence
   Live Workspace at ws://localhost:3000/ws
   ```
3. **Terminal 2:** `npm run dev` (Port 5173).
4. **Terminal 3:** frei lassen, für `npm run typecheck` in Demo 4.
5. **Fenster A** (normales Edge-Fenster): `http://localhost:5173/#/workspace`, DevTools mit F12 öffnen, Tab
   **Console**, Filter `[ws]`, im Zahnrad **Preserve log** einschalten (so bleibt das Log über F5 hinweg sichtbar).
6. **Fenster B** (InPrivate-Fenster, Strg+Umschalt+N): dieselbe URL. Warum privat: es hat einen eigenen
   `localStorage`. Damit sieht man in Demo 5 den Unterschied zwischen lokalen und gemeinsamen Bookmarks.
7. Die beiden Fenster nebeneinander (Win+← / Win+→).
8. In VS Code diese Dateien in dieser Reihenfolge als Tabs öffnen:
   `docs/live-workspace.md`, `src/react/api/workspaceSocket.ts`, `src/react/data/WorkspaceSessionContext.tsx`,
   `server/workspaceSocket.js`, `server/workspaceSession.js`, `src/workspaceProtocol.ts`.
9. Terminal 1 kurz vor dem Start leeren (`cls`) und Server neu starten, damit das Log übersichtlich ist. Danach in
   beiden Fenstern F5.

Kontrolle: beide Fenster zeigen in der Box **Live session** einen grünen Punkt **Live**, je einen eigenen Namen
und unter „Online now (2)“ beide Namen.

---

## Demo 1: HTTP request-response vs. WebSocket

**Ziel:** zeigen, dass `fetch()` eine abgeschlossene Frage-Antwort ist und eine WebSocket-Verbindung offen bleibt, und
dass der Server darüber von sich aus senden kann.

**Schritte**

1. VS Code: `docs/live-workspace.md`, Markdown-Vorschau (Strg+Umschalt+V), Abschnitt „Demo 1“, die Tabelle zeigen.
2. Fenster A: DevTools → **Network**, Filter **Fetch/XHR**. In der App auf **Timeline**, dann den Button **Reload**.
   Es erscheint genau ein Eintrag `timeline`, Status 200, fertig.
   _Sagen:_ „Der Browser fragt, der Server antwortet, fertig. Ändert sich danach etwas am Server, erfahre ich es erst,
   wenn ich wieder frage.“
3. Filter auf **Socket** (in älteren Versionen heißt er **WS**), dann F5. Es erscheinen zwei Einträge `ws`: der erste
   ist der Testlauf von React StrictMode (gleich wieder zu), beim zweiten steht unter Time **Pending**: die Verbindung
   ist noch offen. Den zweiten anklicken → Tab **Messages**.
4. In Fenster B F5 drücken. In Fenster A erscheinen in **Messages** sofort neue ↓ `presence-updated`, ohne dass Fenster
   A etwas gesendet hat: meist vier (B geht, der StrictMode-Testlauf kommt und geht, B kommt wieder).
   _Sagen:_ „Das ist der Unterschied: Der Server schickt von sich aus, sobald sich etwas ändert.“

**Fragen und Antworten**

- **Warum ist Polling für Live-Bookmarks schlechter als ein WebSocket?**
  Polling heißt: alle paar Sekunden fragen, ob sich etwas geändert hat. Dann muss man zwischen Verzögerung und Last
  wählen. Eine Änderung kommt erst beim nächsten Poll an, also bis zu ein Intervall zu spät. Ein kurzes Intervall
  heißt: jeder offene Tab schickt alle paar Sekunden eine komplette HTTP-Anfrage, und fast immer lautet die Antwort
  „nichts Neues“. Bookmarks ändern sich selten, sollen aber sofort sichtbar sein. Genau dafür ist Push da.
- **Warum braucht die App trotz WebSocket weiter REST für die Falldaten?**
  Die Falldaten werden nur gelesen und einmal geladen. Dafür passt Frage-Antwort genau. REST bringt Statuscodes,
  HTTP-Caching und unsere Lade-, Fehler- und Leer-Zustände mit. Außerdem läuft der Build auf GitHub Pages aus
  statischen Dateien, ganz ohne Server. Über den WebSocket läuft nur, was sich ändert, während die App offen ist:
  Presence und gemeinsame Bookmarks.
- **Wann ist Polling trotzdem vernünftig?**
  Wenn sich selten etwas ändert und eine Verzögerung egal ist, zum Beispiel alle paar Minuten den Fallstatus prüfen.
  Außerdem bei wenigen Clients oder wenn das Hosting keine dauerhaften Verbindungen erlaubt: statisches Hosting,
  manche Serverless-Plattformen und Proxys. Polling nutzt den vorhandenen REST-Endpunkt und HTTP-Caching mit.
- **Wann sind Server-Sent Events besser als WebSockets?**
  Wenn nur der Server sendet: Benachrichtigungen, ein Live-Feed, der Fortschritt eines langen Jobs. SSE ist normales
  HTTP, und `EventSource` verbindet sich von selbst neu, mit `Last-Event-ID` sogar dort, wo es aufgehört hat.
  Änderungen vom Browser liefen dann über normale POST-Requests. Bei Bookmarks wird in beide Richtungen gesendet, daher
  passt ein WebSocket besser.

---

## Demo 2: Minimaler WebSocket-Lifecycle

**Ziel:** Verbindung aufbauen, eine Nachricht senden, eine Antwort bekommen, Status anzeigen; `open`, `message`,
`close` und `error` im Log zeigen.

**Schritte**

1. Fenster A, **Console** (Filter `[ws]`), F5. Die Zeilen vorlesen:
   ```text
   [ws] closed by the app                                   ← React StrictMode (siehe unten)
   [ws] open
   [ws] send {type: 'request-state'}                        ← die eine Nachricht
   [ws] message {"type":"welcome","name":"Investigator-…"}
   [ws] message {"type":"presence-updated","names":[…]}
   [ws] message {"type":"workspace-state","bookmarks":[]}   ← die eine Antwort
   ```
   _Sagen:_ „Nach `open` schickt der Client `request-state` und bekommt `workspace-state` zurück. `welcome` und
   `presence-updated` schickt der Server von sich aus.“
   _Zu StrictMode:_ „Im Dev-Modus mountet React jeden Effekt zweimal, um zu prüfen, ob das Aufräumen funktioniert.
   Die erste Verbindung wird deshalb gleich wieder geschlossen.“
2. **Network** → Filter **Socket** → den offenen `ws`-Eintrag → **Headers**: Request-Header `Upgrade: websocket` und
   `Sec-WebSocket-Key`, Antwort **101 Switching Protocols**. Damit ist die Handshake-Frage beantwortet (siehe unten).
3. **Terminal 1** zeigen:
   ```text
   [ws] open: Investigator-…, 1 online
   [ws] close: Investigator-… (code 1000), …    ← StrictMode-Testlauf
   [ws] open: Investigator-…, …
   [ws] message from Investigator-…: {"type":"request-state"}
   ```
4. Code zeigen:
   - `src/react/api/workspaceSocket.ts`: die vier `addEventListener` (open, message, close, error), alle mit
     `{ signal }`. Ein `abort()` entfernt sie auf einmal und schließt den Socket. Das ist dasselbe Muster wie bei
     `fetch` in `useApi`.
   - `src/react/data/WorkspaceSessionContext.tsx`: im `useEffect` setzt `onOpen` den Status auf `live` und sendet
     `request-state`, `onClose` setzt `disconnected`, der Cleanup ruft `controller.abort()` auf.
   - `server/workspaceSocket.js`: der `connection`-Handler mit `message`, `close` (inklusive Code) und `error`.
5. **close vorführen:** in Terminal 1 **Strg+C**. Fenster A und B springen auf rot **Disconnected**. Konsole:
   `[ws] close 1006 (not clean)`, ohne `error`: eine offene Verbindung, die abbricht, ist „geschlossen“, nicht
   „fehlgeschlagen“. Im Vite-Terminal erscheint rot `ws proxy error`. Das ist erwartet, der Server ist ja weg.
6. **error vorführen:** in Fenster A F5, während der Server noch aus ist. Die ganze App zeigt „The case file could not
   be loaded.“ (die REST-Daten fehlen, so ist das seit Exercise 6). Konsole: `[ws] error`, dann
   `[ws] close 1006 (not clean)`, und **kein** `open`. Das ist ein fehlgeschlagener Verbindungsversuch.
7. Terminal 1: `npm run server`, dann in **beiden** Fenstern **F5**. Wichtig: nicht „Try again“ drücken. Das lädt nur
   die Falldaten neu, die WebSocket-Verbindung kommt erst mit F5. Automatisch neu verbinden ist Demo 8.

**Fragen und Antworten**

- **Warum beginnt ein WebSocket mit einem HTTP-Handshake?**
  Damit er denselben Port und dieselbe Infrastruktur wie das Web nutzen kann: Proxys, Load Balancer, hier den Vite-Dev-
  Server. Außerdem kann der Server wie bei jeder Anfrage entscheiden, ob er annimmt (Pfad, `Origin`, Cookies). Der
  Browser schickt `GET /ws` mit `Upgrade: websocket`, der Server antwortet `101 Switching Protocols`. Ab dann trägt
  dieselbe TCP-Verbindung WebSocket-Nachrichten. Deshalb teilen sich `/api` und `/ws` den Port 3000.
- **Was ist der Unterschied zwischen offener Verbindung, geschlossener Verbindung und fehlgeschlagenem Versuch?**
  Offen: `open` ist gekommen, `readyState` ist `OPEN`, `send()` funktioniert. Geschlossen: es gab eine Verbindung, dann
  kam `close` mit einem Code (Schritt 5). Fehlgeschlagen: es gab nie ein `open`, sondern `error` und danach `close` mit
  1006 (Schritt 6). `error` enthält absichtlich keinen Grund, keinen HTTP-Status. Sonst könnte eine Webseite damit
  fremde Server und Ports abtasten.
- **Wie unterscheidet man ein gewolltes Schließen vom Netzwerkausfall?**
  Am Close-Code. Ein gewolltes `close(1000)` schickt einen Close-Frame: Code 1000, `wasClean: true`. Ein geschlossener
  Tab schickt 1001. Stirbt der Server oder das Netz, kommt kein Close-Frame: 1006, `wasClean: false`. Beides sieht
  man im Log (Terminal 1: `code 1000` und `1001`; Browser: `1006 (not clean)`). Außerdem weiß die App, wann sie
  selbst schließt: der Cleanup entfernt zuerst die Handler, also ist jedes `close`, das bei den Handlern ankommt,
  ungewollt. Grenze: eine Verbindung, die einfach still wird (Laptop im Standby), meldet lange gar nichts. Dagegen hilft
  ein Heartbeat (Demo 8).

---

## Demo 3: Identität und Presence

**Ziel:** jede Verbindung bekommt einen Zufallsnamen; der Workspace zeigt den eigenen Namen und alle Verbundenen; mit
mindestens zwei Tabs.

**Schritte**

1. Fenster A und B nebeneinander: jedes zeigt „You are **Investigator-…**“ mit einem anderen Namen. Unter „Online now
   (2)“ stehen beide, der eigene mit „(you)“, also in jedem Fenster ein anderer.
2. In Fenster B einen neuen Tab öffnen (Strg+T), `http://localhost:5173/#/workspace`. Fenster A zeigt sofort „Online
   now (3)“, ohne Reload. (Beim Laden kann die Liste ganz kurz flackern: das ist der StrictMode-Testlauf.)
3. Diesen Tab wieder schließen. Beide Fenster zeigen wieder 2. Terminal 1: `[ws] close: Investigator-… (code 1001),
2 online`. 1001 heißt „going away“: der Tab wurde geschlossen.
4. Fenster A: auf **Evidence**, dann zurück auf **Workspace**. Der Name ist derselbe.
   _Sagen:_ „Die Verbindung lebt im `WorkspaceSessionProvider` in `App`, nicht in der Workspace-Seite. Beim
   Seitenwechsel wird also nicht neu verbunden. Für Demo 6 braucht man das ohnehin, weil die Bookmarks in der Evidence-
   Ansicht gesetzt werden.“
5. Code zeigen:
   - `server/workspaceSession.js` → `join()`: Zufallsname von `Investigator-100` bis `Investigator-999`, eindeutig in
     der Session, gespeichert in der `Map` Verbindung → Name.
   - `server/workspaceSocket.js`: bei `connection` `welcome` an den Neuen und `presence-updated` per `broadcast` an
     alle; bei `close` `session.leave()` und wieder `presence-updated` an alle.
   - `src/react/workspace/LiveSessionPanel.tsx`: `name === myName ? "(you)"`.

**Fragen und Antworten**

- **Wo liegt die maßgebliche Liste der Verbundenen?**
  Auf dem Server, in `WorkspaceSession` im privaten Feld `#members`, einer `Map` von Verbindung zu Name. Die Browser
  zeigen nur die Kopie, die sie zuletzt mit `presence-updated` bekommen haben.
- **Was passiert mit dem Eintrag, wenn die Verbindung schließt?**
  Der `close`-Handler am Server entfernt ihn (`session.leave`) und schickt die kürzere Liste an alle anderen (Schritt
  3). Das passiert auch bei einem unsauberen Ende (1006).
- **Wie können ein Tab-Absturz oder ein Stromausfall die Presence vorübergehend falsch machen?**
  Ohne Close-Frame merkt der Server das Ende erst, wenn TCP es merkt: wenn ein Schreiben fehlschlägt oder das
  Betriebssystem aufgibt. Das kann Minuten dauern, und bis dahin steht der Name als „Geist“ in der Liste. Ein
  abgestürzter Tab fällt meist schnell auf, weil Browser oder Betriebssystem die TCP-Verbindung schließen. Ein Laptop
  ohne Strom oder Netz fällt nicht auf. Abhilfe ist ein Heartbeat: alle paar Sekunden ein Ping, und wer nicht antwortet,
  fliegt raus (Demo 8).
- **Was bräuchte man, um anzuzeigen, welches Beweisstück jemand gerade ansieht?**
  Eine neue Client-Nachricht, etwa `{ type: "viewing"; evidenceId: string | null }`, gesendet beim Öffnen und
  Schließen des Evidence-Details. Der Server speichert sie pro Verbindung neben dem Namen, und `presence-updated`
  schickt dann `{ name, viewingEvidenceId }[]` statt nur Namen. Die Id müsste der Server prüfen (Demo 9).

---

## Demo 4: Kleines typisiertes Protokoll

**Ziel:** die Nachrichten als Discriminated Union, geteilt von Browser und Node-Server.

**Schritte**

1. `src/workspaceProtocol.ts` zeigen: `ClientMessage` und `ServerMessage`, genau wie in der Angabe, mit Kommentar,
   wer was an wen schickt.
2. **Browser:** `src/react/data/WorkspaceSessionContext.tsx`, das `switch (message.type)`. Mit der Maus über
   `message.name` im `case "welcome"`: TypeScript zeigt `string`. Im `case "presence-updated"` `message.` tippen: die
   Autovervollständigung bietet nur `type` und `names` an (danach rückgängig machen).
3. **Server:** `server/workspaceSocket.js` oben `/** @import { ClientMessage } from "../src/workspaceProtocol.ts" */`;
   `server/workspaceSession.js`: `@param {ServerMessage} message` bei `send` und `broadcast`. Dann
   `server/tsconfig.json` und in `package.json` `"typecheck": "tsc && tsc -p server"`.
   _Sagen:_ „Der Server bleibt einfaches JavaScript, aber TypeScript prüft ihn über die JSDoc-Kommentare gegen
   dieselbe Datei.“
4. **Experiment:** in `server/workspaceSocket.js` `{ type: "welcome", name }` zu `{ type: "welcom", name }` ändern. VS
   Code unterstreicht sofort rot. Terminal 3: `npm run typecheck` zeigt:
   ```text
   server/workspaceSocket.js(…): error TS2820: Type '"welcom"' is not assignable to type '"welcome" | …'.
   Did you mean '"welcome"'?
   ```
5. **Bonus (nur mit Zeit): was ohne die Prüfung passiert.** Den Tippfehler speichern, in Terminal 1 Server neu
   starten (Strg+C, `npm run server`), in Fenster A F5. Die Box zeigt **Live**, aber „You are …“ fehlt und kein Name
   hat „(you)“. Die Konsole zeigt `message {"type":"welcom",…}`, und nirgends gibt es einen Fehler: die Nachricht
   wird still ignoriert.
6. **Wieder herstellen:** Strg+Z, speichern, Server neu starten, F5 in beiden Fenstern. `git status` muss danach
   sauber sein.

**Fragen und Antworten**

- **Warum ist ein `type`-Feld sicherer und klarer als ein Objekt mit vielen optionalen Feldern?**
  Jede Nachricht hat genau ihre Felder, und die sind Pflicht. Unsinnige Kombinationen wie `name` und `bookmarks`
  zusammen, oder gar nichts, kann man gar nicht schreiben. Nach `switch (message.type)` weiß TypeScript, welche Felder
  es gibt (Schritt 2), und ein falsch geschriebener Typ ist ein Fehler (Schritt 4). Außerdem stehen alle Nachrichten an
  einer Stelle.
- **Wie werden die Typen zwischen Browser und Node-Server geteilt, und welches Problem verhindert das?**
  Über eine Datei, `src/workspaceProtocol.ts`. Der Browser importiert sie mit `import type`, der Server nennt sie in
  JSDoc. Die Datei enthält nur Typen, es läuft also nichts davon: Vite entfernt sie, Node lädt sie nie. Sie verhindert,
  dass beide Seiten auseinanderlaufen. Zur Laufzeit führt ein falscher Typname nämlich nicht zu einem Fehler, die
  Nachricht wird nur still ignoriert (Schritt 5).
- **Wie fügt man eine Nachricht für Notiz-Updates hinzu, ohne die Bookmark-Nachrichten zu ändern?**
  Als neue Varianten neben den bestehenden: `{ type: "update-note"; evidenceId: string; text: string }` in
  `ClientMessage` und `{ type: "note-updated"; evidenceId: string; text: string }` in `ServerMessage`. Die
  Bookmark-Nachrichten bleiben unverändert, und ein Client, der den neuen Typ noch nicht kennt, ignoriert ihn einfach.
- **Wo gehört Validierung zur Laufzeit hin?**
  Dorthin, wo nicht vertrauenswürdige Daten ankommen: auf dem Server, direkt nach `JSON.parse` in `handleMessage`, vor
  dem `switch` (Demo 9). Der Kommentar dort sagt es schon: TypeScript-Typen gibt es zur Laufzeit nicht, und jeder kann
  an `/ws` schicken, was er will. Im Browser gehörte sie in die API-Schicht (`api/workspaceSocket.ts`), so wie
  `validate.ts` für die REST-Daten.

---

## Demo 5: Gemeinsamer Zustand im Server-Speicher

**Ziel:** die Bookmark-Ids liegen im Server-Speicher; ein neuer Client bekommt den aktuellen Stand; die eine Session
steckt hinter einer kleinen Klasse statt in verstreuten Broadcast-Schleifen.

**Schritte**

1. `server/workspaceSession.js` zeigen: `#members` (Map) und `#bookmarks` (Set). Beide sind privat (`#`), nur die
   Methoden der Klasse kommen heran.
   _Sagen:_ „`broadcast()` ist die einzige Stelle, die alle Verbindungen kennt. Ein Message-Handler sagt nur
   `session.broadcast(…)`.“ Zum Beweis VS-Code-Suche (Strg+Umschalt+F) nach `for (const socket`: ein Treffer, in
   `workspaceSession.js`.
2. **Stand beim Beitritt:** Fenster A, F5. Konsole: `message {"type":"workspace-state","bookmarks":[]}`; die Box zeigt
   „Shared bookmarks on the server: none yet“. Terminal 1: `message from Investigator-…: {"type":"request-state"}`.
   _Sagen:_ „Der erste Wunsch jedes neuen Tabs ist `request-state`, und der Server antwortet aus seinem Set. Nach einem
   Reconnect in Demo 8 läuft es genauso.“
3. **Lokal vs. Server:** Fenster A → **Evidence** → ins Suchfeld `Morning calibration` tippen → auf der Karte
   „Morning calibration failure report“ (E01) auf ☆ klicken (wird ★). Fenster A → **Workspace**: E01 steht unter „Bookmarked Evidence“. Fenster B
   (InPrivate) → **Workspace**, auch mit F5: E01 fehlt dort, denn diese Liste kommt aus dem `localStorage` jedes
   Browsers. „Shared bookmarks on the server“ zeigt in beiden „none yet“, weil der Klick noch nicht an den Server geht
   (Demo 6).
   _Sagen:_ „Genau deshalb muss der Server die Quelle der Wahrheit sein: lokal hat jeder seinen eigenen Stand.“
   Danach E01 in Fenster A wieder abwählen.
4. **Nur im Speicher:** Terminal 1 Strg+C, `npm run server`, F5 in beiden Fenstern. Alle haben neue Namen, der Stand
   ist leer.
5. Offen sagen: „Das Set bleibt leer, bis Demo 6 das Umschalten an den Server schickt.“

**Fragen und Antworten**

- **Warum soll der Server die Quelle der Wahrheit sein und nicht der lokale Stand jedes Browsers?**
  Jeder Browser hat seinen eigenen Stand (Schritt 3). Würde jeder Tab seiner Kopie trauen, wären sich zwei Tabs
  uneinig, und niemand könnte sagen, wer recht hat. Der Server bekommt jede Änderung in einer Reihenfolge, also gibt es
  dort genau einen aktuellen Stand, und ein neuer Tab kann ihn nur von dort bekommen. Außerdem kann man einem Browser
  nicht trauen: er kann veraltet oder manipuliert sein.
- **Was geht bei einem Server-Neustart verloren, und warum ist das hier in Ordnung?**
  Das Bookmark-Set, alle Namen und die Presence-Liste (Schritt 4). In Ordnung, weil das ein Entwicklungs-Server ist
  und die Angabe ausdrücklich nur Speicher verlangt. Sonst geht nichts verloren: die Falldaten liegen in den
  JSON-Dateien, persönliche Notizen und Bookmarks im `localStorage`.
- **Was müsste sich für zwei getrennte Sessions ändern?**
  Statt der einen `const session = new WorkspaceSession()` in `workspaceSocket.js` eine Session pro Id, etwa eine
  `Map` von Session-Id zu `WorkspaceSession`. Der Client sagt beim Verbinden, welcher er beitritt (`/ws?session=…`),
  und der `connection`-Handler wählt die Session aus. Weil `broadcast` eine Methode der Session ist, kann eine
  Nachricht die Tabs der anderen Session gar nicht erreichen. Dafür lohnt sich die Klasse.
- **Warum bräuchte eine Produktionsversion eine Datenbank oder einen Session-Store?**
  Damit der Stand Neustarts und Deployments überlebt, und weil in Produktion mehrere Server-Prozesse laufen. Jeder
  hätte sein eigenes Set, und Tabs auf verschiedenen Prozessen sähen verschiedene Bookmarks. Ein gemeinsamer Speicher
  (Datenbank, oder Redis mit Publish/Subscribe für die Broadcasts) gibt allen denselben Stand.

---

## Abschluss (1 Minute)

- **Fertig:** eine Verbindung pro Tab mit Status, Namen und Presence, ein typisiertes und geteiltes Protokoll, eine
  Session im Server-Speicher, die einem neuen Tab den Stand schickt.
- **Kommt noch:** Demo 6 (Bookmark umschalten und an alle senden), 7 (warum ein Set leicht zu synchronisieren ist), 8
  (automatisch neu verbinden, Status „Reconnecting…“), 9 (Nachrichten am Server prüfen), 10 (Datenfluss und Grenzen).

## Mögliche Nachfragen

- **Warum das Paket `ws` und nicht Socket.IO?** `ws` ist das nackte WebSocket-Protokoll, und man sieht den echten
  Lifecycle. Socket.IO bringt ein eigenes Protokoll mit (Rooms, Reconnect, Polling-Fallback) und braucht seine eigene
  Client-Bibliothek. Node hat einen WebSocket-_Client_ eingebaut, aber keinen Server, deshalb `ws`.
- **Warum ein Context in `App` und kein Hook in der Workspace-Seite?** Eine Verbindung pro Tab für die ganze App:
  sonst gäbe es bei jedem Seitenwechsel eine neue Verbindung und einen neuen Namen. Demo 6 braucht die Verbindung
  außerdem in der Evidence-Ansicht.
- **Warum fragt der Client mit `request-state`, statt dass der Server den Stand beim Beitritt einfach schickt?** Es
  gibt nur einen Weg für die erste Verbindung und jeden späteren Reconnect (Demo 8), und der Server muss nicht wissen,
  ob es der erste Versuch ist. Nebenbei ist das genau die eine Nachricht mit der einen Antwort aus Demo 2.
- **Warum `AbortController`?** Dasselbe Muster wie bei `fetch` in `useApi`: der Cleanup bricht ab. `{ signal }` an
  jedem Listener entfernt alle auf einmal, sodass eine alte Verbindung keinen State mehr ändern kann.
- **Warum schließt der Cleanup einen Socket erst nach `open`?** Wird mitten im Handshake geschlossen, meldet der
  Browser eine Warnung und der Vite-Proxy einen roten `ECONNABORTED`-Fehler, und das bei jedem Reload im Dev-Modus
  (wegen StrictMode).
- **Warum JSDoc und ein eigenes `server/tsconfig.json` statt TypeScript auf dem Server?** Der Server aus Exercise 6 ist
  einfaches JavaScript und läuft direkt mit `node`, ohne Build-Schritt. JSDoc bringt die Typprüfung ohne Kompilieren.
  Die eigene tsconfig gibt dem Server Node-Typen statt DOM-Typen, und es rutschen keine Node-Globals in den
  Browser-Code.
- **Warum Namen von 100 bis 999?** Die Schleife sucht einen freien Namen. Mit zwei Ziffern gäbe es nur 90 Namen, und
  ab 90 gleichzeitigen Verbindungen würde sie nie enden.
- **Warum eine `Map` mit dem Socket als Schlüssel?** Beim `close` hat man den Socket und braucht seinen Namen: ein
  Zugriff.
- **Ist der Server offen für alle im Netz?** Ja: `app.listen(3000)` lauscht auf allen Netzwerkschnittstellen, und es
  gibt noch keinen `Origin`-Check und keine Validierung. Das kommt in Demo 9; für einen lokalen Dev-Server ist es
  vorerst in Ordnung.

## Wenn etwas schiefgeht

| Symptom                                 | Ursache                                                | Lösung                                               |
| --------------------------------------- | ------------------------------------------------------ | ---------------------------------------------------- |
| Box zeigt sofort **Disconnected**       | Server läuft nicht oder wurde nach dem Laden gestartet | `npm run server`, dann F5                            |
| „The case file could not be loaded.“    | Server läuft nicht                                     | `npm run server`, dann **F5** (nicht „Try again“)    |
| `npm run server`: `EADDRINUSE`          | ein anderer Server läuft schon auf Port 3000           | das andere Terminal mit dem Server schließen         |
| `npm run dev`: Port 5173 belegt         | Vite läuft schon (`strictPort`)                        | das andere Vite-Terminal schließen                   |
| rotes `ws proxy error` im Vite-Terminal | Server ist gestoppt                                    | erwartet, solange der Server aus ist                 |
| Name ohne „(you)“, kein „You are …“     | Tippfehler aus Demo 4 noch im Server                   | Strg+Z, speichern, Server neu starten, F5            |
| keine `[ws]`-Zeilen in der Konsole      | Filter falsch oder Build (`npm run preview`) statt Dev | Filter `[ws]`; das Log gibt es nur mit `npm run dev` |

## Spickzettel

**Close-Codes:** 1000 = normal geschlossen (die App selbst, StrictMode-Testlauf) · 1001 = going away (Tab geschlossen)
· 1006 = abnormal, kein Close-Frame (Server weg, Netz weg). 1006 wird nie gesendet, der Browser meldet ihn nur selbst.

**Ablauf einer Verbindung:**

```text
Browser                                  Server (WorkspaceSession)              andere Tabs
GET /ws  Upgrade: websocket  ─────────▶
         ◀───────── 101 Switching Protocols
"open" → Status Live
request-state  ───────────────────────▶
         ◀───────── welcome { name }
         ◀───────── presence-updated { names }  ─────────────────────────────▶ presence-updated
         ◀───────── workspace-state { bookmarks }
… offen, bis eine Seite schließt …
Tab zu (1001)  ───────────────────────▶  leave()  ── presence-updated ───────▶ presence-updated
```

**Dateien:**

| Datei                                        | Rolle                                                        |
| -------------------------------------------- | ------------------------------------------------------------ |
| `src/workspaceProtocol.ts`                   | Nachrichtentypen, geteilt (nur Typen)                        |
| `server/workspaceSocket.js`                  | Endpunkt `/ws`: Lifecycle, Nachrichten behandeln             |
| `server/workspaceSession.js`                 | Verbindungen + Namen (Map), Bookmarks (Set), `broadcast()`   |
| `server/tsconfig.json`                       | Typprüfung des Servers gegen das Protokoll                   |
| `src/react/api/workspaceSocket.ts`           | öffnet den WebSocket, JSON ↔ Nachrichten, `[ws]`-Log         |
| `src/react/data/WorkspaceSessionContext.tsx` | Verbindung im Effekt, Status/Name/Online/Bookmarks als State |
| `src/react/workspace/LiveSessionPanel.tsx`   | die Box „Live session“                                       |
