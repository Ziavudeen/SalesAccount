import { Skeleton } from "./ui/skeleton";

/** Grey shapes while a table loads. */
export function TablePlaceholder({ rows = 8 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading" className="rounded-panel bg-panel px-6 pt-[22px] pb-6 shadow-panel">
      <div className="mb-5 flex items-center gap-4">
        <Skeleton className="h-10 w-[320px] rounded-control" />
        <Skeleton className="h-4 w-20" />
      </div>
      <div className="flex flex-col gap-4">
        <Skeleton className="h-3 w-full max-w-[640px]" />
        {Array.from({ length: rows }, (_, n) => (
          <Skeleton key={n} className="h-5" style={{ width: `${88 - ((n * 7) % 24)}%` }} />
        ))}
      </div>
    </div>
  );
}

/** Grey shapes while a record's page loads. */
export function PagePlaceholder() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-5">
      <Skeleton className="h-[34px] w-[360px]" />
      <div className="grid grid-cols-12 gap-5">
        <Skeleton className="col-span-5 h-[220px] rounded-panel" />
        <Skeleton className="col-span-7 h-[420px] rounded-panel" />
      </div>
    </div>
  );
}

/** Grey shapes for one panel. */
export function PanelPlaceholder({ className = "h-[180px]" }: { className?: string }) {
  return <Skeleton className={`rounded-panel ${className}`} />;
}
