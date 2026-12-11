import { Button } from "./ui/button";
import { Icon } from "./ui/icon";
import { tip } from "./ui/tooltip";

/** Edit and Delete icon buttons, with tooltips and names for screen readers (spec 2.8). */
export function RowActions({ name, onEdit, onDelete }: { name: string; onEdit: () => void; onDelete: () => void }) {
  return (
    <>
      <Button variant="ghost" size="icon" aria-label={`Edit ${name}`} onClick={onEdit} {...tip("Edit")}>
        <Icon name="pencil" />
      </Button>
      <Button variant="ghost" size="icon" aria-label={`Delete ${name}`} onClick={onDelete} className="hover:text-raspberry-strong" {...tip("Delete")}>
        <Icon name="trash" />
      </Button>
    </>
  );
}
