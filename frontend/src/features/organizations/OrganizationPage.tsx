import { Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { ApiError } from "@/api/client";
import { useOrganization } from "@/api/organizations";
import type { OrganizationDetail } from "@/api/types";
import { StatusBadge } from "@/components/badges";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { nameLink, refLink } from "@/components/links";
import { Money } from "@/components/Money";
import { RecordNotFound } from "@/components/NotFound";
import { PageHeader } from "@/components/PageHeader";
import { Panel, PanelHeader } from "@/components/Panel";
import { PagePlaceholder } from "@/components/Placeholders";
import { StatTile } from "@/components/StatTile";
import { Button } from "@/components/ui/button";
import { useDocumentTitle } from "@/components/useDocumentTitle";
import { useRecordId } from "@/components/useRecordId";
import { todayDay } from "@/lib/dates";
import { expectedRevenue, percent, plural, websiteHref, websiteLabel } from "@/lib/format";
import { isOpen } from "@/lib/stages";
import { ContactForm } from "../contacts/ContactForm";
import { DealForm } from "../deals/DealForm";
import { DealList } from "../deals/DealList";
import { DeleteOrganizationDialog } from "./DeleteOrganizationDialog";
import { OrganizationForm } from "./OrganizationForm";

export function OrganizationPage() {
  const id = useRecordId();
  const organization = useOrganization(id ?? 0, id !== null);
  useDocumentTitle(organization.data?.name ?? "Organization");

  if (id === null || (organization.error instanceof ApiError && organization.error.isNotFound)) {
    return <RecordNotFound noun="organization" tablePath="/organizations" tableName="organizations" />;
  }
  if (organization.isPending) return <PagePlaceholder />;
  if (organization.isError) return <ErrorState what="the organization" onRetry={() => void organization.refetch()} />;
  return <OrganizationView organization={organization.data} />;
}

function OrganizationView({ organization }: { organization: OrganizationDetail }) {
  const navigate = useNavigate();
  const location = useLocation();
  const today = todayDay();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [addingContact, setAddingContact] = useState(false);
  const [addingDeal, setAddingDeal] = useState(false);

  // "View its deals" from the delete dialog brings you to the deals here (DEL-2).
  useEffect(() => {
    if (location.hash === "#deals") document.getElementById("deals")?.scrollIntoView({ block: "start" });
  }, [location.hash, location.key]);

  const open = organization.deals.filter((d) => isOpen(d.stage));
  const openValue = open.reduce((sum, d) => sum + d.value, 0);
  const expected = open.reduce((sum, d) => sum + expectedRevenue(d.value, d.probability), 0);
  const ref = { id: organization.id, name: organization.name };

  return (
    <>
      <PageHeader
        title={organization.name}
        subtitle={
          (organization.industry || organization.website) && (
            <>
              {organization.industry && <span>{organization.industry}</span>}
              {organization.website && (
                <a href={websiteHref(organization.website)} target="_blank" rel="noreferrer" className={refLink}>
                  {websiteLabel(organization.website)}
                </a>
              )}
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

      <div className="grid grid-cols-12 gap-5">
        <Panel className="col-span-12 lg:col-span-6" aria-labelledby="notes-title">
          <PanelHeader id="notes-title" title="Notes" />
          {organization.notes ? (
            <p className="text-[14px] leading-[22px] whitespace-pre-wrap">{organization.notes}</p>
          ) : (
            <p className="text-[14px] text-ink-muted">No notes yet.</p>
          )}
        </Panel>
        <StatTile
          className="col-span-6 lg:col-span-3"
          label="Open pipeline"
          value={<Money amount={openValue} usd />}
          sub={plural(open.length, "open deal")}
        />
        <StatTile
          className="col-span-6 lg:col-span-3"
          label="Expected revenue"
          value={<Money amount={expected} usd />}
          sub={openValue > 0 ? `${percent((expected / openValue) * 100)} of the open value` : "No open deals"}
        />

        <Panel className="col-span-12 lg:col-span-6" aria-labelledby="contacts-title">
          <PanelHeader
            id="contacts-title"
            title="Contacts"
            sub={plural(organization.contacts.length, "contact")}
            actions={
              <Button variant="quiet" size="sm" onClick={() => setAddingContact(true)}>
                <Plus size={16} aria-hidden="true" />
                Add contact
              </Button>
            }
          />
          {organization.contacts.length === 0 ? (
            <EmptyState className="py-6" message="No contacts at this organization yet." />
          ) : (
            <ul aria-label="Contacts" className="-my-3">
              {[...organization.contacts]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((contact) => (
                  <li
                    key={contact.id}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 border-t border-line py-3 first:border-t-0 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]"
                  >
                    <div className="min-w-0">
                      <Link to={`/contacts/${contact.id}`} className={`${nameLink} block truncate`}>
                        {contact.name}
                      </Link>
                      {contact.job_title && <p className="truncate text-[13px] text-ink-muted">{contact.job_title}</p>}
                    </div>
                    <StatusBadge status={contact.status} />
                    {contact.email ? (
                      <a href={`mailto:${contact.email}`} className={`${refLink} truncate text-[13px] sm:text-right`}>
                        {contact.email}
                      </a>
                    ) : (
                      <span />
                    )}
                  </li>
                ))}
            </ul>
          )}
        </Panel>

        <Panel id="deals" className="col-span-12 scroll-mt-6 lg:col-span-6" aria-labelledby="deals-title">
          <PanelHeader
            id="deals-title"
            title="Deals"
            sub={plural(organization.deals.length, "deal")}
            actions={
              <Button variant="quiet" size="sm" onClick={() => setAddingDeal(true)}>
                <Plus size={16} aria-hidden="true" />
                Add deal
              </Button>
            }
          />
          {organization.deals.length === 0 ? (
            <EmptyState className="py-6" message="No deals with this organization yet." />
          ) : (
            <DealList deals={organization.deals} today={today} label="Deals" />
          )}
        </Panel>
      </div>

      <OrganizationForm open={editing} onOpenChange={setEditing} organization={organization} />
      <DeleteOrganizationDialog
        organization={deleting ? ref : null}
        onClose={() => setDeleting(false)}
        onDeleted={() => void navigate("/organizations")}
      />
      <ContactForm open={addingContact} onOpenChange={setAddingContact} organization={ref} />
      <DealForm open={addingDeal} onOpenChange={setAddingDeal} preset={{ organization: ref }} />
    </>
  );
}
