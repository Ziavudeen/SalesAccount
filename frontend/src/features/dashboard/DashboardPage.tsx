import { useMemo } from "react";
import { useDashboard } from "@/api/dashboard";
import type { Dashboard } from "@/api/types";
import { ErrorState } from "@/components/ErrorState";
import { PageHeader } from "@/components/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { useDocumentTitle } from "@/components/useDocumentTitle";
import { longDate, todayDay } from "@/lib/dates";
import { FigurePanels } from "./FigurePanels";
import { FollowUps } from "./FollowUps";
import { PipelineByStage } from "./PipelineByStage";
import { RecentActivity } from "./RecentActivity";
import { SalesFunnel } from "./SalesFunnel";
import { Scoreboard } from "./Scoreboard";
import { funnelShape, monthPoints, pipelineShape, scoreboardTitle, thisMonth } from "./shape";
import { WonLostChart } from "./WonLostChart";

/** The landing page (DSH-1), fetched again each time it's shown (DSH-9). */
export function DashboardPage() {
  useDocumentTitle("Dashboard");
  const dashboard = useDashboard();
  const today = dashboard.data?.today ?? todayDay();
  return (
    <>
      <PageHeader title="Dashboard" accent={longDate(today)} />
      {dashboard.isPending ? (
        <DashboardPlaceholder />
      ) : dashboard.isError ? (
        <ErrorState what="the dashboard" onRetry={() => void dashboard.refetch()} />
      ) : (
        <DashboardPanels data={dashboard.data} />
      )}
    </>
  );
}

function DashboardPanels({ data }: { data: Dashboard }) {
  const month = thisMonth(data);
  const points = useMemo(() => monthPoints(data.months, data.monthly_target), [data.months, data.monthly_target]);
  const pipeline = pipelineShape(data.open_pipeline);
  const funnel = funnelShape(data.funnel);
  return (
    <div className="grid grid-cols-12 gap-5">
      <Scoreboard title={scoreboardTitle(data.today)} month={month} points={points} />
      <FigurePanels month={month} pipeline={pipeline} />
      <PipelineByStage pipeline={pipeline} />
      <WonLostChart points={points} />
      <SalesFunnel steps={funnel.steps} lost={funnel.lost} />
      <FollowUps groups={data.follow_ups} today={data.today} />
      <RecentActivity entries={data.recent_activity} />
    </div>
  );
}

/** Grey shapes in the dashboard's layout while it loads. */
function DashboardPlaceholder() {
  return (
    <div role="status" aria-label="Loading" className="grid grid-cols-12 gap-5">
      <Skeleton className="col-span-12 h-[384px] rounded-score" />
      {[0, 1, 2].map((n) => (
        <Skeleton key={n} className="col-span-4 h-[118px] rounded-panel" />
      ))}
      <Skeleton className="col-span-12 h-[220px] rounded-panel" />
      <Skeleton className="col-span-6 h-[330px] rounded-panel" />
      <Skeleton className="col-span-6 h-[330px] rounded-panel" />
    </div>
  );
}
