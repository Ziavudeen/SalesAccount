import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useContacts } from "@/api/contacts";
import type { Contact, Ref } from "@/api/types";
import { StatusBadge } from "@/components/badges";
import { DataTable, type DataColumn } from "@/components/DataTable";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { nameLink, refLink } from "@/components/links";
import { PageHeader } from "@/components/PageHeader";
import { TablePlaceholder } from "@/components/Placeholders";
import { RowActions } from "@/components/RowActions";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useDocumentTitle } from "@/components/useDocumentTitle";
import { count } from "@/lib/format";
import { STATUSES, STATUS_PLURALS, type Status } from "@/lib/stages";
import { ContactForm } from "./ContactForm";
import { DeleteContactDialog } from "./DeleteContactDialog";

/** TBL-3: the columns, what the search covers and the starting sort. */
const COLUMNS: DataColumn<Contact>[] = [
  {
    id: "name",
    header: "Name",
    value: (c) => c.name,
    sort: "text",
    searchable: true,
    cell: (c) => (
      <Link to={`/contacts/${c.id}`} className={nameLink}>
        {c.name}
      </Link>
    ),
  },
  { id: "status", header: "Status", value: (c) => c.status, sort: "status", cell: (c) => <StatusBadge status={c.status} /> },
  {
    id: "organization",
    header: "Organization",
    value: (c) => c.organization?.name,
    sort: "text",
    searchable: true,
    cell: (c) =>
      c.organization && (
        <Link to={`/organizations/${c.organization.id}`} className={refLink}>
          {c.organization.name}
        </Link>
      ),
  },
  { id: "job_title", header: "Job title", value: (c) => c.job_title, sort: "text", searchable: true },
  {
    id: "email",
    header: "Email",
    value: (c) => c.email,
    sort: "text",
    searchable: true,
    cell: (c) =>
      c.email && (
        <a href={`mailto:${c.email}`} className={refLink}>
          {c.email}
        </a>
      ),
  },
  { id: "phone", header: "Phone", value: (c) => c.phone, sort: "text", searchable: true, className: "whitespace-nowrap" },
];

type Filter = "all" | Status;

function readFilter(value: string | null): Filter {
  return (STATUSES as readonly string[]).includes(value ?? "") ? (value as Status) : "all";
}

/** TBL-6: each status with how many contacts have it. */
export function statusCounts(contacts: readonly Contact[]): Record<Filter, number> {
  const counts: Record<Filter, number> = { all: contacts.length, lead: 0, qualified: 0, customer: 0 };
  for (const contact of contacts) counts[contact.status] += 1;
  return counts;
}

export function ContactsPage() {
  useDocumentTitle("Contacts");
  const contacts = useContacts();
  const [params, setParams] = useSearchParams();
  const filter = readFilter(params.get("status"));
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [deleting, setDeleting] = useState<Ref | null>(null);

  const all = contacts.data;
  const rows = useMemo(() => (all && filter !== "all" ? all.filter((c) => c.status === filter) : all), [all, filter]);
  const counts = useMemo(() => statusCounts(all ?? []), [all]);

  function changeFilter(next: string) {
    if (!next) return; // Clicking the chosen chip again keeps it chosen.
    setParams(
      (previous) => {
        const updated = new URLSearchParams(previous);
        if (next === "all") updated.delete("status");
        else updated.set("status", next);
        updated.delete("page");
        return updated;
      },
      { replace: true },
    );
  }

  const add = (
    <Button onClick={() => setAdding(true)}>
      <Plus size={18} aria-hidden="true" />
      Add contact
    </Button>
  );

  const chips = (
    <ToggleGroup type="single" value={filter} onValueChange={changeFilter} aria-label="Status">
      {(["all", ...STATUSES] as const).map((option) => (
        <ToggleGroupItem key={option} value={option}>
          {option === "all" ? "All" : STATUS_PLURALS[option]}{" "}
          <span className="num text-[12px] opacity-80">{count(counts[option])}</span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );

  return (
    <>
      <PageHeader title="Contacts" actions={add} />
      {contacts.isPending ? (
        <TablePlaceholder />
      ) : contacts.isError ? (
        <ErrorState what="the contacts" onRetry={() => void contacts.refetch()} />
      ) : (
        <DataTable
          rows={rows ?? []}
          columns={COLUMNS}
          rowId={(c) => c.id}
          noun={{ one: "contact", many: "contacts" }}
          defaultSort={{ id: "name", desc: false }}
          toolbar={chips}
          actions={(c) => <RowActions name={c.name} onEdit={() => setEditing(c)} onDelete={() => setDeleting(c)} />}
          empty={
            filter === "all" ? (
              <EmptyState
                message="No contacts yet."
                action={
                  <Button variant="quiet" size="sm" onClick={() => setAdding(true)}>
                    Add contact
                  </Button>
                }
              />
            ) : (
              <EmptyState message={`No ${STATUS_PLURALS[filter].toLowerCase()} yet.`} />
            )
          }
        />
      )}
      <ContactForm open={adding} onOpenChange={setAdding} />
      <ContactForm open={editing !== null} onOpenChange={(open) => !open && setEditing(null)} contact={editing ?? undefined} />
      <DeleteContactDialog contact={deleting} onClose={() => setDeleting(null)} />
    </>
  );
}
