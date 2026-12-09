import { Check, ChevronDown } from "lucide-react";
import { useState } from "react";
import { matchesSearch } from "@/lib/sorting";
import { cn } from "@/lib/utils";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "./ui/command";
import { fieldClasses } from "./ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";

export type RecordOption = { id: number; name: string; detail?: string | null };

const NONE = "__none__";

/**
 * A searchable list of records, such as the organization or main contact in a
 * form. With `noneLabel` it also offers no record ("No organization").
 */
export function RecordCombobox({
  id,
  value,
  onChange,
  options,
  placeholder,
  searchPlaceholder,
  emptyText,
  noneLabel,
  disabled = false,
  invalid = false,
  describedBy,
}: {
  id?: string;
  value: number | null;
  onChange: (id: number | null) => void;
  options: readonly RecordOption[];
  placeholder: string;
  searchPlaceholder: string;
  emptyText: string;
  noneLabel?: string;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
}) {
  const [open, setOpen] = useState(false);
  const chosen = value === null ? null : options.find((option) => option.id === value);
  const shown = chosen?.name ?? (value === null && noneLabel ? noneLabel : null);

  function choose(next: number | null) {
    onChange(next);
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild disabled={disabled}>
        <button
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={cn(fieldClasses, "flex h-10 items-center justify-between gap-2 text-left")}
        >
          <span className={cn("min-w-0 truncate", !shown && "text-ink-muted/75")}>{shown ?? placeholder}</span>
          <ChevronDown size={16} aria-hidden="true" className="flex-none text-ink-muted" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] min-w-[260px]">
        <Command filter={(_value, search, keywords) => (matchesSearch(keywords ?? [], search) ? 1 : 0)}>
          <CommandInput placeholder={searchPlaceholder} aria-label={searchPlaceholder} />
          <CommandList>
            <CommandEmpty>{emptyText}</CommandEmpty>
            {noneLabel && (
              <CommandItem value={NONE} keywords={[noneLabel]} onSelect={() => choose(null)}>
                <span className="flex-1 text-ink-muted">{noneLabel}</span>
                {value === null && <Check size={16} aria-hidden="true" className="text-sea-green-strong" />}
              </CommandItem>
            )}
            {options.map((option) => (
              <CommandItem
                key={option.id}
                value={String(option.id)}
                keywords={[option.name, option.detail ?? ""]}
                onSelect={() => choose(option.id)}
              >
                <span className="min-w-0 flex-1 truncate">
                  {option.name}
                  {option.detail && <span className="ml-2 text-[13px] text-ink-muted">{option.detail}</span>}
                </span>
                {option.id === value && <Check size={16} aria-hidden="true" className="text-sea-green-strong" />}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
