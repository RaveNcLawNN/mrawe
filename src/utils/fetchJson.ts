// fetch() does not reject on 404/500, so the status is checked here.
// Returns unknown, so the caller has to validate the data.
// signal: aborting it cancels the request; the Promise then rejects with an AbortError.
export async function fetchJson(url: string, signal?: AbortSignal): Promise<unknown> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`${url} responded with HTTP ${res.status}`);
  const data: unknown = await res.json();
  return data;
}
