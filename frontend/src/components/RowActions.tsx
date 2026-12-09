import { Pencil, Trash2 } from "lucide-react";
import { Button } from "./ui/button";
import { Tip } from "./ui/tooltip";

/** Edit and Delete icon buttons, with tooltips and names for screen readers (spec 2.8). */
export function RowActions({ name, onEdit, onDelete }: { name: string; onEdit: () => void; onDelete: () => void }) {
  return (
    <>
      <Tip label="Edit">
        <Button variant="ghost" size="icon" aria-label={`Edit ${name}`} onClick={onEdit}>
          <Pencil size={16} aria-hidden="true" />
        </Button>
      </Tip>
      <Tip label="Delete">
        <Button variant="ghost" size="icon" aria-label={`Delete ${name}`} onClick={onDelete} className="hover:text-raspberry-strong">
          <Trash2 size={16} aria-hidden="true" />
        </Button>
      </Tip>
    </>
  );
}
