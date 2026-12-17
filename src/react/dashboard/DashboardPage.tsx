import type { CaseData } from "../data/loadCaseData.ts";
import { useTimeline } from "../data/useTimeline.ts";
import { useBookmarks } from "../data/BookmarksContext.tsx";
import { HowToCard } from "./HowToCard.tsx";
import { CaseSummary } from "./CaseSummary.tsx";
import { StatCard } from "./StatCard.tsx";
import { ReviewProgress } from "./ReviewProgress.tsx";
import { RecentEvidenceList } from "./RecentEvidenceList.tsx";
import { RecentTimelineList } from "./RecentTimelineList.tsx";

interface DashboardPageProps {
  data: CaseData;
}

export function DashboardPage({ data }: DashboardPageProps) {
  const { bookmarks } = useBookmarks();

  // the timeline is not part of the case data: loaded here, as in the Timeline view
  const timeline = useTimeline(data.people);

  // derived on every render, never stored
  const reviewedCount = data.evidence.filter((ev) => ev.status.toLowerCase() === "reviewed").length;
  const progressPercent = data.evidence.length === 0 ? 0 : Math.round((reviewedCount / data.evidence.length) * 100);
  // slice() copies, so reverse() does not change the data
  const recentEvidence = data.evidence.slice(-5).reverse();

  return (
    <section>
      <h2>Case Dashboard</h2>
      <HowToCard />
      <CaseSummary caseFile={data.caseFile} />

      <div className="stat-grid">
        <StatCard value={data.evidence.length} label="Evidence items" />
        <StatCard value={data.people.length} label="People" />
        <StatCard value={data.locations.length} label="Locations" />
        <StatCard value={bookmarks.length} label="Bookmarked" />
        <StatCard value={reviewedCount} label="Reviewed" />
      </div>

      <ReviewProgress percent={progressPercent} />

      <div className="dashboard-columns">
        <RecentEvidenceList items={recentEvidence} />
        <RecentTimelineList timeline={timeline} onRetry={timeline.reload} />
      </div>
    </section>
  );
}
