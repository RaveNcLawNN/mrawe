import { useEffect, useState } from "react";

// What a component knows about data it loads: still loading, failed, or there.
// One value instead of separate isLoading / error / data variables, so they cannot contradict each other
// (e.g. a spinner that stays on after an error).
// "Empty" is not a status: it is a successful load without items, and only the component knows what that means for
// its data.
export type LoadState<T> = { status: "loading" } | { status: "error" } | { status: "success"; data: T };

// Fetches something; rejects when the request fails or `signal` is aborted.
export type Loader<T> = (signal: AbortSignal) => Promise<T>;

// Runs `load` in an effect and tracks its LoadState; reload() runs it again ("Reload", "Try again").
// Only the newest request counts: the effect's cleanup aborts the one before.
// `load` must be the same function on every render (a module function, or useCallback with the values it uses),
// because a new function starts a new request.
export function useApi<T>(load: Loader<T>): LoadState<T> & { reload: () => void } {
  // counted up by reload(); a new number runs the effect again
  const [attempt, setAttempt] = useState(0);
  // the outcome of the last request that finished, and which request (load + attempt) that was
  const [finished, setFinished] = useState<{ load: Loader<T>; attempt: number; state: LoadState<T> } | null>(null);

  useEffect(() => {
    // one controller per run of the effect, i.e. per request
    const controller = new AbortController();
    void load(controller.signal).then(
      (data) => {
        // replaced by a newer request (or unmounted) while the answer was on its way: ignore it
        if (controller.signal.aborted) return;
        setFinished({ load, attempt, state: { status: "success", data } });
      },
      (err: unknown) => {
        // the abort below makes fetch reject: that is not an error to show
        if (controller.signal.aborted) return;
        console.error("Request failed", err);
        setFinished({ load, attempt, state: { status: "error" } });
      },
    );
    // React calls it before the effect runs again (reload(), a new `load`) and when the component unmounts
    return () => controller.abort();
  }, [load, attempt]);

  // Derived, not stored: as long as the current request (this load, this attempt) has no outcome, it is loading.
  // So neither reload() nor a new `load` has to switch back to "loading" by hand.
  const isCurrent = finished !== null && finished.load === load && finished.attempt === attempt;
  const state: LoadState<T> = isCurrent ? finished.state : { status: "loading" };

  return { ...state, reload: () => setAttempt((n) => n + 1) };
}
