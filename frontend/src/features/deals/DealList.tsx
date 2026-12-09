import { Link } from "react-router";
import type { Deal } from "@/api/types";
import { StageBadge } from "@/components/badges";
import { CloseDate } from "@/components/CloseDate";
import { nameLink } from "@/components/links";
import { Money } from "@/components/Money";
import type { Day } from "@/lib/dates";
import { isOpen } from "@/lib/stages";

/** Open deals first, soonest to close; then won and lost, most recent first. */
export function orderForList(deals: readonly Deal[]): Deal[] {
  const open = deals.filter((d) => isOpen(d.stage)).sort((a, b) => a.close_date.localeCompare(b.close_date) || a.id - b.id);
  const closed = deals.filter((d) => !isOpen(d.stage)).sort((a, b) => b.close_date.localeCompare(a.close_date) || b.id - a.id);
  return [...open, ...closed];
}

/** The deals on an organization's or contact's page: name, stage, value, close date and Late (spec 2.8). */
export function DealList({ deals, today, label }: { deals: readonly Deal[]; today: Day; label: string }) {
  return (
    <ul aria-label={label} className="-my-3">
      {orderForList(deals).map((deal) => (
        <li
          key={deal.id}
          className="grid grid-cols-[minmax(0,1fr)_100px_96px_136px] items-center gap-x-3 border-t border-line py-3 first:border-t-0"
        >
          <Link to={`/deals/${deal.id}`} className={`${nameLink} min-w-0 truncate`}>
            {deal.name}
          </Link>
          <StageBadge stage={deal.stage} className="justify-self-start" />
          <Money amount={deal.value} className="text-right text-[13px] font-medium" />
          <CloseDate day={deal.close_date} stage={deal.stage} today={today} className="justify-end text-[13px] font-medium" />
        </li>
      ))}
    </ul>
  );
}
