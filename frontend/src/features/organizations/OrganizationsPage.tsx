import { Plus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { useOrganizations } from "@/api/organizations";
import type { OrganizationListItem, Ref } from "@/api/types";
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
import { count, websiteHref, websiteLabel } from "@/lib/format";
import { DeleteOrganizationDialog } from "./DeleteOrganizationDialog";
import { OrganizationForm } from "./OrganizationForm";

/** TBL-3: the columns, what the search covers and the starting sort. */
const COLUMNS: DataColumn<OrganizationListItem>[] = [
  {
    id: "name",
    header: "Name",
    value: (o) => o.name,
    sort: "text",
    searchable: true,
    cell: (o) => (
      <Link to={`/organizations/${o.id}`} className={nameLink}>
        {o.name}
      </Link>
    ),
  },
  { id: "industry", header: "Industry", value: (o) => o.industry, sort: "text", searchable: true },
  {
    id: "website",
    header: "Website",
    value: (o) => o.website,
    sort: "text",
    searchable: true,
    cell: (o) =>
      o.website && (
        <a href={websiteHref(o.website)} target="_blank" rel="noreferrer" className={refLink}>
          {websiteLabel(o.website)}
        </a>
      ),
  },
  { id: "contacts", header: "Contacts", value: (o) => o.contact_count, sort: "number", numeric: true, cell: (o) => count(o.contact_count) },
  { id: "open_deals", header: "Open deals", value: (o) => o.open_deal_count, sort: "number", numeric: true, cell: (o) => count(o.open_deal_count) },
  {
    id: "open_pipeline",
    header: "Open pipeline",
    value: (o) => o.open_pipeline_value,
    sort: "number",
    numeric: true,
    cell: (o) => <Money amount={o.open_pipeline_value} />,
  },
];

export function OrganizationsPage() {
  useDocumentTitle("Organizations");
  const organizations = useOrganizations();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<OrganizationListItem | null>(null);
  const [deleting, setDeleting] = useState<Ref | null>(null);

  const add = (
    <Button onClick={() => setAdding(true)}>
      <Plus size={18} aria-hidden="true" />
      Add organization
    </Button>
  );

  return (
    <>
      <PageHeader title="Organizations" actions={add} />
      {organizations.isPending ? (
        <TablePlaceholder />
      ) : organizations.isError ? (
        <ErrorState what="the organizations" onRetry={() => void organizations.refetch()} />
      ) : (
        <DataTable
          rows={organizations.data}
          columns={COLUMNS}
          rowId={(o) => o.id}
          noun={{ one: "organization", many: "organizations" }}
          defaultSort={{ id: "name", desc: false }}
          actions={(o) => <RowActions name={o.name} onEdit={() => setEditing(o)} onDelete={() => setDeleting(o)} />}
          empty={
            <EmptyState
              message="No organizations yet."
              action={
                <Button variant="quiet" size="sm" onClick={() => setAdding(true)}>
                  Add organization
                </Button>
              }
            />
          }
        />
      )}
      <OrganizationForm open={adding} onOpenChange={setAdding} />
      <OrganizationForm open={editing !== null} onOpenChange={(open) => !open && setEditing(null)} organization={editing ?? undefined} />
      <DeleteOrganizationDialog organization={deleting} onClose={() => setDeleting(null)} />
    </>
  );
}
