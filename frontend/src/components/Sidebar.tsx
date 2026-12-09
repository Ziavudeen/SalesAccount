import { Building2, CircleDollarSign, LayoutDashboard, SquareKanban, Users } from "lucide-react";
import { NavLink } from "react-router";

export const SECTIONS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/organizations", label: "Organizations", icon: Building2, end: false },
  { to: "/contacts", label: "Contacts", icon: Users, end: false },
  { to: "/deals", label: "Deals", icon: CircleDollarSign, end: false },
  { to: "/pipeline", label: "Pipeline", icon: SquareKanban, end: false },
] as const;

export function AccountableMark({ size = 40 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="grid flex-none place-items-center rounded-[12px] bg-sea-green"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 24 24" width={size * 0.45} height={size * 0.45} fill="none" stroke="#073B4C" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </span>
  );
}

export function Sidebar() {
  return (
    <aside className="sticky top-0 flex h-screen flex-col items-center gap-7 bg-ink py-[22px]">
      <AccountableMark />
      <nav aria-label="Sections" className="flex flex-col gap-1.5">
        {SECTIONS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              [
                "group flex w-[76px] flex-col items-center gap-1.5 rounded-[14px] pt-2.5 pb-2 text-[11px] transition-colors duration-150",
                isActive
                  ? "bg-sea-green/14 font-semibold text-white"
                  : "font-medium text-on-dark-muted hover:bg-white/6 hover:text-white",
              ].join(" ")
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={22} strokeWidth={1.75} aria-hidden="true" className={isActive ? "text-sea-green" : undefined} />
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
