import { useState, type ReactNode } from "react";
import { cn } from "@/utils/cn";
import { useApp } from "@/hooks/useAppStore";
import { Badge } from "@/components/ui";

export type RouteKey = "dashboard" | "assistant" | "transactions" | "budget";

const NAV: Array<{
  id: RouteKey;
  label: string;
  hindi: string;
  icon: ReactNode;
}> = [
  { id: "dashboard", label: "Dashboard", hindi: "डैशबोर्ड", icon: <IconGrid /> },
  { id: "transactions", label: "Transactions", hindi: "लेन-देन", icon: <IconList /> },
  { id: "budget", label: "Budgets", hindi: "बजट", icon: <IconWallet /> },
  { id: "assistant", label: "AI Assistant", hindi: "वॉइस असिस्टेंट", icon: <IconMic /> },
];

const NAV_GROUPS = [
  {
    title: "OVERVIEW",
    items: NAV.filter((item) => item.id === "dashboard"),
  },
  {
    title: "MONEY",
    items: NAV.filter((item) => item.id === "transactions"),
  },
  {
    title: "PLAN",
    items: NAV.filter((item) => item.id === "budget"),
  },
  {
    title: "ASSISTANT",
    items: NAV.filter((item) => item.id === "assistant"),
  },
];

export function BrandMark({ size = "md" }: { size?: "sm" | "md" }) {
  return (
    <div className="flex items-center gap-2.5">
      <div
        className={cn(
        "flex items-center justify-center rounded-xl bg-linear-to-br from-indigo-600 to-blue-500 text-white shadow-sm shadow-teal-900/20",          size === "sm" ? "h-8 w-8 text-sm" : "h-10 w-10 text-base",
        )}
      >
        <span className="font-black tracking-tight">₹</span>
      </div>
      <div className="leading-tight">
        <p className={cn("font-bold tracking-tight text-white", size === "sm" ? "text-sm" : "text-base")}>
          Paisa<span className="text-cyan-300">Bol</span>
        </p>
        {size === "md" ? (
          <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
            Voice finance AI
          </p>
        ) : null}
      </div>
    </div>
  );
}

export function DataSourceBadge() {
  const { dataSource, backendConfigured } = useApp();
  if (dataSource === "live") {
    return (
      <Badge tone="success" className="whitespace-nowrap">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Live backend
      </Badge>
    );
  }
  return (
    <Badge tone="warning" className="whitespace-nowrap">
      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
      {backendConfigured ? "Backend offline · demo" : "Demo mode"}
    </Badge>
  );
}

export function AppShell({
  route,
  onRouteChange,
  children,
}: {
  route: RouteKey;
  onRouteChange: (route: RouteKey) => void;
  children: ReactNode;
}) {
  const { user, language, updateProfileName, logout, resetDemoData } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState("");

  const displayName = user?.name?.trim() || "Member";
  const firstName = displayName.split(" ")[0] || "Member";
  const PAGE_INFO: Record<RouteKey, { title: string; subtitle: string }> = {
  dashboard: {
    title: "Dashboard",
    subtitle: "Your complete financial overview",
  },
  transactions: {
    title: "Transactions",
    subtitle: "Track and manage your money",
  },
  budget: {
    title: "Budgets",
    subtitle: "Stay on top of your spending",
  },
  assistant: {
    title: "AI Assistant",
    subtitle: "Your personal finance companion",
  },
};

  const startEditName = () => {
    setDraftName(displayName);
    setEditingName(true);
  };

  const saveName = () => {
    if (draftName.trim()) {
      updateProfileName(draftName.trim());
    }
    setEditingName(false);
  };

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Desktop sidebar */}
<aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-[#172554] px-4 py-5 text-white lg:flex">

  {/* Brand */}
<div className="px-1">
  <BrandMark />
</div>

  <nav className="mt-10 flex-1 space-y-7">
  {NAV_GROUPS.map((group) => (
    <div key={group.title}>
      <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-200/50">
        {group.title}
      </p>

      <div className="space-y-1">
        {group.items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onRouteChange(item.id)}
            className={cn(
              "group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all duration-200",
              route === item.id
                ? "bg-gradient-to-r from-indigo-500/25 to-blue-500/15 text-white shadow-sm ring-1 ring-inset ring-white/10"
                : "text-blue-100/70 hover:bg-white/10 hover:text-white"
            )}
          >
            <span
              className={cn(
                "transition-colors",
                route === item.id
                  ? "text-cyan-300"
                  : "text-blue-100/60 group-hover:text-cyan-200"
              )}
            >
              {item.icon}
            </span>

            <span className="flex-1 text-left">{item.label}</span>

            {route === item.id && (
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />
            )}
          </button>
        ))}
      </div>
    </div>
  ))}
</nav>

<div className="space-y-3 border-t border-white/15 pt-4">          
          <DataSourceBadge />
          <button
            type="button"
            onClick={resetDemoData}
            className="w-full rounded-lg px-2 py-1 text-left text-[11px] text-slate-400 transition hover:bg-slate-50 hover:text-slate-600"
          >
          
          </button>
          <div className="rounded-xl border border-white/10 bg-white/10 px-3 py-3">
            {editingName ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") saveName();
                    if (e.key === "Escape") setEditingName(false);
                  }}
                  placeholder="Your name"
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={saveName}
                  className="rounded-lg bg-indigo-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-indigo-700"
                >
                  Save
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-400/20 text-xs font-semibold text-cyan-200">
                  {displayName
                    .split(" ")
                    .map((part) => part[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={startEditName}
                    title="Click to edit name"
                    className="block w-full truncate text-left text-xs font-semibold text-white hover:text-cyan-200"
                  >
                    {displayName}
                  </button>
                  <p className="truncate text-[10px] text-blue-100/50">{user?.email || "Local session"}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="text-[11px] font-medium text-blue-100/60 transition hover:text-rose-300"
                >
                  Exit
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-[68px] items-center gap-3 border-b border-slate-200/80 bg-white/90 px-4 py-3 shadow-sm shadow-slate-900/[0.02] backdrop-blur-xl lg:px-8">
          <div className="lg:hidden">
            <BrandMark size="sm" />
          </div>
          <div className="hidden min-w-0 flex-1 lg:block">
  <div className="flex items-center gap-2">
    <h1 className="text-base font-bold tracking-tight text-slate-900">
      {PAGE_INFO[route].title}
    </h1>
    <span className="text-slate-300">/</span>
    <p className="text-xs font-medium text-slate-500">
      {language === "hi"
        ? `नमस्ते, ${firstName}`
        : language === "hinglish"
          ? `Namaste, ${firstName}`
          : `Welcome back, ${firstName}`}
    </p>
  </div>
  <p className="mt-0.5 text-[11px] text-slate-400">
  {PAGE_INFO[route].subtitle}
</p>
</div>
  
          <div className="ml-auto flex items-center gap-2">
            <div className="hidden sm:block">
  <DataSourceBadge />
</div>
            
            <div className="lg:hidden">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600"
                aria-label="Account menu"
              >
                {displayName
                  .split(" ")
                  .map((p) => p[0])
                  .slice(0, 1)
                  .join("")
                  .toUpperCase()}
              </button>
            </div>
          </div>
        </header>

        {menuOpen ? (
          <div className="mx-4 mt-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm lg:hidden">
            <p className="truncate text-xs font-semibold text-slate-800">{displayName}</p>
            <p className="truncate text-[11px] text-slate-400">{user?.email || "Local session"}</p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  startEditName();
                }}
                className="rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-medium text-indigo-600"
              >
                Edit name
              </button>
              <button
                type="button"
                onClick={resetDemoData}
                className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600"
              >
                Reset data
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  void logout();
                }}
                className="rounded-lg bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-rose-600"
              >
                Sign out
              </button>
            </div>
          </div>
        ) : null}

        <main className={cn("flex-1", route === "assistant" ? "" : "pb-24 lg:pb-10")}>
          {children}
        </main>
      </div>

            {/* Mobile bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-white/95 px-2 pb-2 pt-2 shadow-[0_-4px_20px_rgba(15,23,42,0.05)] backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-around">
          {NAV.map((item) => {
            const active = route === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onRouteChange(item.id)}
                className={cn(
                  "flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl px-2 py-2 transition-all duration-200",
                  active
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-400 hover:bg-slate-50 hover:text-slate-700"
                )}
              >
                <span className={cn(active ? "text-indigo-600" : "text-slate-400")}>
                  {item.icon}
                </span>

                <span className="truncate text-[10px] font-semibold">
                  {item.label === "Transactions"
                    ? "Activity"
                    : item.label === "Budgets"
                      ? "Budget"
                      : item.label === "AI Assistant"
                        ? "Assistant"
                        : item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Inline icons (keeps the bundle dependency-free)
 * ------------------------------------------------------------------ */

export function IconGrid({ className }: { className?: string }) {
  return (
    <svg className={cn("h-5 w-5", className)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
      <rect x="3" y="3" width="7" height="7" rx="2" />
      <rect x="14" y="3" width="7" height="7" rx="2" />
      <rect x="3" y="14" width="7" height="7" rx="2" />
      <rect x="14" y="14" width="7" height="7" rx="2" />
    </svg>
  );
}

export function IconMic({ className }: { className?: string }) {
  return (
    <svg className={cn("h-5 w-5", className)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
      <rect x="9" y="2" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0" />
      <path d="M12 18v3" />
    </svg>
  );
}

export function IconList({ className }: { className?: string }) {
  return (
    <svg className={cn("h-5 w-5", className)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
      <path d="M4 6h16" />
      <path d="M4 12h16" />
      <path d="M4 18h10" />
    </svg>
  );
}

export function IconWallet({ className }: { className?: string }) {
  return (
    <svg className={cn("h-5 w-5", className)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
      <rect x="3" y="6" width="18" height="13" rx="3" />
      <path d="M3 10h18" />
      <path d="M16 15h2" />
    </svg>
  );
}

export function IconSend({ className }: { className?: string }) {
  return (
    <svg className={cn("h-4 w-4", className)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 12l16-8-6 16-3-6-7-2z" />
    </svg>
  );
}