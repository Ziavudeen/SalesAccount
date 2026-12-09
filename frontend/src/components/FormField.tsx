import type { ReactNode } from "react";
import { Label } from "./ui/label";

/** The ids a control needs to name its label, message and hint. */
export function fieldIds(name: string) {
  return { id: `field-${name}`, error: `field-${name}-error`, hint: `field-${name}-hint` };
}

/**
 * A labelled field with its message under it (spec 2.8). Required fields are
 * marked; the control itself carries `aria-required`.
 */
export function FormField({
  name,
  label,
  required = false,
  error,
  hint,
  children,
  className,
}: {
  name: string;
  label: ReactNode;
  required?: boolean;
  error?: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const ids = fieldIds(name);
  return (
    <div className={className ? `flex min-w-0 flex-col gap-1.5 ${className}` : "flex min-w-0 flex-col gap-1.5"}>
      <div className="flex items-baseline">
        <Label htmlFor={ids.id}>{label}</Label>
        {required && (
          <span aria-hidden="true" className="ml-0.5 text-[12px] leading-4 font-semibold text-raspberry-strong">
            *
          </span>
        )}
      </div>
      {children}
      {error ? (
        <p id={ids.error} className="text-[12px] leading-4 font-medium text-raspberry-strong">
          {error}
        </p>
      ) : (
        hint && (
          <p id={ids.hint} className="text-[12px] leading-4 text-ink-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

/** The props that tie a control to its FormField. */
export function controlProps(name: string, error?: string, required = false) {
  const ids = fieldIds(name);
  return {
    id: ids.id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? ids.error : ids.hint,
    "aria-required": required || undefined,
  } as const;
}

/** A failure the fields can't show, above the form's buttons. */
export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-5 rounded-control bg-raspberry-tint px-3 py-2.5 text-[13px] font-medium text-raspberry-strong">
      {message}
    </p>
  );
}
