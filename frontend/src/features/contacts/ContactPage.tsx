import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { ApiError } from "@/api/client";
import { useContact } from "@/api/contacts";
import type { ContactDetail } from "@/api/types";
import { StatusBadge } from "@/components/badges";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { refLink } from "@/components/links";
import { RecordNotFound } from "@/components/NotFound";
import { PageHeader } from "@/components/PageHeader";
import { Panel, PanelHeader } from "@/components/Panel";
import { PagePlaceholder } from "@/components/Placeholders";
import { Button } from "@/components/ui/button";
import { useDocumentTitle } from "@/components/useDocumentTitle";
import { useRecordId } from "@/components/useRecordId";
import { TimelinePanel } from "@/features/activities/TimelinePanel";
import { todayDay } from "@/lib/dates";
import { plural } from "@/lib/format";
import { DealForm } from "../deals/DealForm";
import { DealList } from "../deals/DealList";
import { ContactForm } from "./ContactForm";
import { DeleteContactDialog } from "./DeleteContactDialog";

export function ContactPage() {
  const id = useRecordId();
  const contact = useContact(id ?? 0, id !== null);
  useDocumentTitle(contact.data?.name ?? "Contact");

  if (id === null || (contact.error instanceof ApiError && contact.error.isNotFound)) {
    return <RecordNotFound noun="contact" tablePath="/contacts" tableName="contacts" />;
  }
  if (contact.isPending) return <PagePlaceholder />;
  if (contact.isError) return <ErrorState what="the contact" onRetry={() => void contact.refetch()} />;
  return <ContactView contact={contact.data} />;
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-3 border-t border-line py-3 first:border-t-0">
      <dt className="text-[12px] leading-5 font-semibold text-ink-muted">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

function ContactView({ contact }: { contact: ContactDetail }) {
  const navigate = useNavigate();
  const today = todayDay();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [addingDeal, setAddingDeal] = useState(false);
  const ref = { id: contact.id, name: contact.name };
  const organizationLink = contact.organization && (
    <Link to={`/organizations/${contact.organization.id}`} className={refLink}>
      {contact.organization.name}
    </Link>
  );

  return (
    <>
      <PageHeader
        title={contact.name}
        badges={<StatusBadge status={contact.status} />}
        subtitle={
          (contact.job_title || contact.organization) && (
            <>
              {contact.job_title && <span>{contact.job_title}</span>}
              {organizationLink}
            </>
          )
        }
        actions={
          <>
            <Button variant="panel" onClick={() => setEditing(true)}>
              <Pencil size={16} aria-hidden="true" />
              Edit
            </Button>
            <Button variant="danger" onClick={() => setDeleting(true)}>
              <Trash2 size={16} aria-hidden="true" />
              Delete
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-12 items-start gap-5">
        <div className="col-span-12 flex min-w-0 flex-col gap-5 lg:col-span-5">
          <Panel aria-labelledby="details-title">
            <PanelHeader id="details-title" title="Details" />
            <dl className="-my-3">
              <Detail label="Email">
                {contact.email ? (
                  <a href={`mailto:${contact.email}`} className={refLink}>
                    {contact.email}
                  </a>
                ) : (
                  <span className="text-ink-muted">None</span>
                )}
              </Detail>
              <Detail label="Phone">{contact.phone ?? <span className="text-ink-muted">None</span>}</Detail>
              <Detail label="Organization">{organizationLink ?? <span className="text-ink-muted">No organization</span>}</Detail>
            </dl>
          </Panel>

          <Panel aria-labelledby="deals-title">
            <PanelHeader
              id="deals-title"
              title="Deals"
              sub={contact.deals.length > 0 ? `Main contact on ${plural(contact.deals.length, "deal")}` : undefined}
              actions={
                <Button variant="quiet" size="sm" onClick={() => setAddingDeal(true)}>
                  <Plus size={16} aria-hidden="true" />
                  Add deal
                </Button>
              }
            />
            {contact.deals.length === 0 ? (
              <EmptyState className="py-6" message="Not the main contact on any deals yet." />
            ) : (
              <DealList deals={contact.deals} today={today} label="Deals" />
            )}
          </Panel>
        </div>

        <div className="col-span-12 min-w-0 lg:col-span-7">
          <TimelinePanel on={{ kind: "contact", id: contact.id }} />
        </div>
      </div>

      <ContactForm open={editing} onOpenChange={setEditing} contact={contact} />
      <DeleteContactDialog contact={deleting ? ref : null} onClose={() => setDeleting(false)} onDeleted={() => void navigate("/contacts")} />
      <DealForm
        open={addingDeal}
        onOpenChange={setAddingDeal}
        preset={contact.organization ? { organization: contact.organization, contact: ref } : undefined}
      />
    </>
  );
}
