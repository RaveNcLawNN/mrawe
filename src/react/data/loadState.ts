// What a component knows about data it loads itself: still loading, failed, or there.
// One value instead of separate isLoading / error / data variables, so they cannot contradict each other
// (e.g. a spinner that stays on after an error).
// "Empty" is not a status: it is a successful load without items, and only the component knows what that means for
// its data.
export type LoadState<T> = { status: "loading" } | { status: "error" } | { status: "success"; data: T };
