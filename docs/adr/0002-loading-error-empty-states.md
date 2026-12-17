# ADR 0002: How the app shows loading, errors and empty data

- **Status:** accepted; implemented
- **Date:** 2026-12-17
- **Context of the decision:** Exercise 6 (case data from a backend, Demos 6 and 10)

## Context

- Since Exercise 6 the case data comes from a server (`npm run server`) instead of files that were "just there". A
  request can be **slow**, can **fail**, and can succeed with **nothing in it**. The dev panel makes all three easy
  to cause.
- The vanilla app had one full-screen overlay for loading, an `alert()` when the evidence failed, and a spinner that
  could get stuck on the error path.
- Not all data is equal: the case, people, locations and evidence are needed by every view; the timeline only by the
  Timeline view and the Dashboard.

## Decision

1. **The states live where the data is shown,** not in one global overlay. `App` shows loading / error for the case
   data (no view can work without it). The timeline is loaded by the views that show it, so when it is slow or fails,
   only that area says so; the header, the navigation and the other views keep working.
2. **Three looks that cannot be confused** (`components/LoadingMessage`, `ErrorMessage`, `EmptyMessage`):

   | State   | Looks like                           | Text                                                       |
   | ------- | ------------------------------------ | ---------------------------------------------------------- |
   | loading | spinner and grey text, no box        | "Loading the timeline…"                                    |
   | error   | red box, "Try again" button          | "The timeline could not be loaded."                        |
   | empty   | white box with a dashed grey outline | "No timeline events have been recorded for this case yet." |

   Inside a Dashboard panel the same three come in a compact, one-line version.

3. **Errors are worded for the investigator, not the developer:** what failed, in their terms ("the timeline"), and
   what they can do ("Try again"). No HTTP status codes or stack traces on screen; those go to the console. "Try
   again" replaces the old "reload the page", which would also throw away open filters and the open evidence item.
4. **Empty is a statement about the case,** not a failure and not a filter result: "No … have been recorded for this
   case yet." A filter without a match keeps its own plain text ("No timeline events match the current filters"), so
   the investigator can tell "there is nothing" from "my filter hides everything".
5. **Loading and errors are announced** to screen readers: `role="status"` for loading, `role="alert"` for errors.

## Why

- A blank area is the one thing the user cannot interpret: it could mean "wait", "broken" or "nothing there". Giving
  each its own look and words answers that question without reading the console.
- Showing the state in place keeps a partial failure partial. A failing timeline used to be invisible (vanilla: only
  logged) or would have blocked everything (one overlay for all data).
- The red/dashed/plain split reuses colours the app already has (`.warning-banner` red for errors, the muted grey for
  secondary text), so it fits the existing design.

## Consequences

**Positive**

- One state value per request (`LoadState`), and the components render one branch per state: the stuck spinner of the
  vanilla app cannot happen, and TypeScript stops code from using the data before it has arrived.
- The same three components are used by `App`, the Timeline, the Dashboard, the Evidence and People pages, so new
  views get consistent states by using them.

**Negative (honest trade-offs)**

- **The spinner flashes.** The Timeline and the Dashboard load the timeline again on every visit. With the local
  backend the spinner is on screen for about 15 ms (measured: 12–17 ms), one frame: a flicker that carries no
  information.
- **"Reload" throws the list away.** While reloading, the list is replaced by the spinner, although the old list would
  still be useful to look at.
- **The error does not say why.** Offline, server down and invalid data all show the same sentence.

## What I would do differently with more time

**Keep showing the last result while reloading,** with a small "Updating…" note next to the heading instead of the
full spinner, and show the spinner only if the first load takes longer than ~300 ms. Together with one shared copy of
the timeline (loaded once and kept, e.g. in a context or with a data-fetching library such as TanStack Query) this
would remove both the flicker on every visit and the empty page during "Reload". The full loading state would then only
appear when there is really nothing to show yet.
