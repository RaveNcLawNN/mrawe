import { Link, useSearchParams } from "react-router";
import type { Person } from "../../types.ts";
import type { CaseData } from "../data/loadCaseData.ts";
import { useTimeline } from "../data/useTimeline.ts";
import { LoadingMessage } from "../components/LoadingMessage.tsx";
import { ErrorMessage } from "../components/ErrorMessage.tsx";
import { EmptyMessage } from "../components/EmptyMessage.tsx";
import { TimelineFilters } from "./TimelineFilters.tsx";
import { TimelineEventCard } from "./TimelineEventCard.tsx";

interface TimelinePageProps {
  data: CaseData;
}

export function TimelinePage({ data }: TimelinePageProps) {
  // ?person=… in the URL decides which events are shown ("" = all)
  const [searchParams] = useSearchParams();
  const personFilter = searchParams.get("person") ?? "";
  const filterPerson = data.people.find((person) => person.id === personFilter);

  // not part of the case data: loaded when the Timeline is opened (loading / error / success, reload)
  const timeline = useTimeline(data.people);

  // "L01" -> "L01 - Robotics Lab"; unknown ids are shown as they are
  function locationNamesFor(locationIds: string[]): string[] {
    return locationIds.map((locationId) => {
      const location = data.locations.find((loc) => loc.id === locationId);
      return location ? location.id + " - " + location.name : locationId;
    });
  }

  // person ids -> Person records
  function peopleFor(personIds: string[]): Person[] {
    return data.people.filter((person) => personIds.includes(person.id));
  }

  // one branch per state, so loading, failed and empty never look the same
  let content;
  if (timeline.status === "loading") {
    content = <LoadingMessage text="Loading the timeline…" />;
  } else if (timeline.status === "error") {
    content = <ErrorMessage text="The timeline could not be loaded." onRetry={timeline.reload} />;
  } else if (timeline.data.length === 0) {
    content = <EmptyMessage text="No timeline events have been recorded for this case yet." />;
  } else {
    // oldest first; sorts a copy, not the loaded array
    const events = [...timeline.data]
      .filter((evt) => personFilter === "" || evt.personIds.some((id) => id === personFilter))
      .sort((a, b) => Date.parse(a.time) - Date.parse(b.time));

    content = (
      <>
        {/* key: a new ?person= recreates the dropdowns, so the selection follows the URL */}
        <TimelineFilters
          key={personFilter}
          people={data.people}
          locations={data.locations}
          events={timeline.data}
          selectedPersonId={personFilter}
        />
        {personFilter !== "" && (
          <p className="hint-text">
            Showing only events involving <strong>{filterPerson ? filterPerson.name : personFilter}</strong>.{" "}
            <Link to="/timeline">Show all events</Link>
          </p>
        )}
        <div className="timeline-container">
          {events.length === 0 ? (
            <p>No timeline events match the current filters.</p>
          ) : (
            events.map((event) => (
              <TimelineEventCard
                key={event.id}
                event={event}
                locationNames={locationNamesFor(event.locationIds)}
                people={peopleFor(event.personIds)}
              />
            ))
          )}
        </div>
      </>
    );
  }

  return (
    <section>
      <div className="page-header">
        <h2>Investigation Timeline</h2>
        {/* also while loading: a request that hangs can be started again */}
        <button type="button" className="btn btn-secondary btn-small" onClick={timeline.reload}>
          Reload
        </button>
      </div>
      {content}
    </section>
  );
}
