import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { useDeals } from "@/api/deals";
import type { Deal, Ref } from "@/api/types";
import { StageBadge } from "@/components/badges";
import { CloseDate } from "@/components/CloseDate";
import { DataTable, type DataColumn } from "@/components/DataTable";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { nameLink, refLink } from "@/components/links";
import { Money } from "@/components/Money";
import { PageHeader } from "@/components/PageHeader";
import { TablePlaceholder } from "@/components/Placeholders";
import { RowActions } from "@/components/RowActions";
import { Button } from "@/components/ui/button";
import { useDocumentTitle } from "@/components/useDocumentTitle";
import { todayDay, type Day } from "@/lib/dates";
import { expectedRevenue, percent } from "@/lib/format";
import { DealForm } from "./DealForm";
import { DeleteDealDialog } from "./DeleteDealDialog";

/** TBL-3: the columns, what the search covers and the starting sort. */
function dealColumns(today: Day): DataColumn<Deal>[] {
  return [
    {
      id: "name",
      header: "Name",
      value: (d) => d.name,
      sort: "text",
      searchable: true,
      cell: (d) => (
        <Link to={`/deals/${d.id}`} className={nameLink}>
          {d.name}
        </Link>
      ),
    },
    {
      id: "organization",
      header: "Organization",
      value: (d) => d.organization.name,
      sort: "text",
      searchable: true,
      cell: (d) => (
        <Link to={`/organizations/${d.organization.id}`} className={refLink}>
          {d.organization.name}
        </Link>
      ),
    },
    {
      id: "contact",
      header: "Main contact",
      value: (d) => d.contact?.name,
      sort: "text",
      searchable: true,
      cell: (d) =>
        d.contact && (
          <Link to={`/contacts/${d.contact.id}`} className={refLink}>
            {d.contact.name}
          </Link>
        ),
    },
    // The stage's key is its name in lower case, so the search finds "Negotiation" too.
    { id: "stage", header: "Stage", value: (d) => d.stage, sort: "stage", searchable: true, cell: (d) => <StageBadge stage={d.stage} /> },
    { id: "value", header: "Value", value: (d) => d.value, sort: "number", numeric: true, cell: (d) => <Money amount={d.value} /> },
    { id: "probability", header: "Probability", value: (d) => d.probability, sort: "number", numeric: true, cell: (d) => percent(d.probability) },
    {
      id: "expected",
      header: "Expected revenue",
      value: (d) => expectedRevenue(d.value, d.probability),
      sort: "number",
      numeric: true,
      cell: (d) => <Money amount={expectedRevenue(d.value, d.probability)} />,
    },
    {
      id: "close_date",
      header: "Close date",
      value: (d) => d.close_date,
      sort: "date",
      numeric: true,
      cell: (d) => <CloseDate day={d.close_date} stage={d.stage} today={today} className="justify-end" />,
    },
  ];
}

export function DealsPage() {
  useDocumentTitle("Deals");
  const deals = useDeals();
  const today = todayDay();
  const columns = useMemo(() => dealColumns(today), [today]);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Deal | null>(null);
  const [deleting, setDeleting] = useState<Ref | null>(null);

  const add = (
    <Button onClick={() => setAdding(true)}>
      <Plus size={18} aria-hidden="true" />
      Add deal
    </Button>
  );

  return (
    <>
      <PageHeader title="Deals" actions={add} />
      {deals.isPending ? (
        <TablePlaceholder />
      ) : deals.isError ? (
        <ErrorState what="the deals" onRetry={() => void deals.refetch()} />
      ) : (
        <DataTable
          rows={deals.data}
          columns={columns}
          rowId={(d) => d.id}
          noun={{ one: "deal", many: "deals" }}
          defaultSort={{ id: "close_date", desc: false }}
          actions={(d) => <RowActions name={d.name} onEdit={() => setEditing(d)} onDelete={() => setDeleting(d)} />}
          empty={
            <EmptyState
              message="No deals yet."
              action={
                <Button variant="quiet" size="sm" onClick={() => setAdding(true)}>
                  Add deal
                </Button>
              }
            />
          }
        />
      )}
      <DealForm open={adding} onOpenChange={setAdding} />
      <DealForm open={editing !== null} onOpenChange={(open) => !open && setEditing(null)} deal={editing ?? undefined} />
      <DeleteDealDialog deal={deleting} onClose={() => setDeleting(null)} />
    </>
  );
}
