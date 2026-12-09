import { ArrowRightLeft, Mail, Phone, StickyNote, type LucideIcon } from "lucide-react";
import { ACTIVITY_COLORS, type ActivityType } from "@/lib/stages";
import { cn } from "@/lib/utils";

const ICONS: Record<ActivityType | "stage", LucideIcon> = { note: StickyNote, call: Phone, email: Mail, stage: ArrowRightLeft };

/** An activity's type, or a stage change, as an icon on its tint (spec 2.9). */
export function ActivityChip({ type, className }: { type: ActivityType | "stage"; className?: string }) {
  const Icon = ICONS[type];
  return (
    <span className={cn("grid size-[30px] flex-none place-items-center rounded-[9px]", ACTIVITY_COLORS[type], className)}>
      <Icon size={15} aria-hidden="true" />
    </span>
  );
}

export function ActivityIcon({ type, size = 15 }: { type: ActivityType; size?: number }) {
  const Icon = ICONS[type];
  return <Icon size={size} aria-hidden="true" />;
}
