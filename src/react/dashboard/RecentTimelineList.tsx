import type { TimelineEvent } from "../../types.ts";
import { formatDate } from "../../utils/format.ts";
import type { LoadState } from "../data/useApi.ts";
import { LoadingMessage } from "../components/LoadingMessage.tsx";
import { ErrorMessage } from "../components/ErrorMessage.tsx";
import { EmptyMessage } from "../components/EmptyMessage.tsx";
import { Panel } from "./Panel.tsx";

interface RecentTimelineListProps {
  // the whole timeline, as far as it is loaded
  timeline: LoadState<TimelineEvent[]>;
  onRetry: () => void;
}

export function RecentTimelineList({ timeline, onRetry }: RecentTimelineListProps) {
  let content;
  if (timeline.status === "loading") {
    content = <LoadingMessage text="Loading the timeline…" compact />;
  } else if (timeline.status === "error") {
    content = <ErrorMessage text="The timeline could not be loaded." onRetry={onRetry} compact />;
  } else if (timeline.data.length === 0) {
    content = <EmptyMessage text="No timeline events recorded yet." compact />;
  } else {
    // the last five, newest first; slice() copies, so reverse() does not change the data
    content = timeline.data
      .slice(-5)
      .reverse()
      .map((evt) => (
        <div key={evt.id} className="mini-list-item">
          <strong>{formatDate(evt.time)}</strong>
          <br />
          {evt.title}
        </div>
      ));
  }

  return <Panel title="Recent timeline events">{content}</Panel>;
}
