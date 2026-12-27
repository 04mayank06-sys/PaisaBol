import { useState, type ReactNode } from "react";
import { cn } from "@/utils/cn";
import { useApp } from "@/hooks/useAppStore";
import { LANGUAGES } from "@/lib/format";
import { Badge, SegmentedControl } from "@/components/ui";
import type { Lang } from "@/types";

export type RouteKey = "dashboard" | "assistant" | "transactions" | "budget";

const NAV: Array<{
  id: RouteKey;
  label: string;
  hindi: string;
  icon: ReactNode;
}> = [
  { id: "dashboard", label: "Dashboard", hindi: "डैशबोर्ड", icon: <IconGrid /> },
  { id: "assistant", label: "AI Assistant", hindi: "वॉइस असिस्टेंट", icon: <IconMic /> },
  { id: "transactions", label: "Transactions", hindi: "लेन-देन", icon: <IconList /> },
  { id: "budget", label: "Budget", hindi: "बजट", icon: <IconWallet /> },
];

export function BrandMark({ size = "md" }: { size?: "sm" | "md" }) {
  return (
    <div className="flex items-center gap-2.5">
      <div
        className={cn(
          "flex items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-500 text-white shadow-sm shadow-indigo-500/30",
          size === "sm" ? "h-8 w-8 text-sm" : "h-10 w-10 text-base",
        )}
      >
        <span className="font-black tracking-tight">₹</span>
      </div>
      <div className="leading-tight">
        <p className={cn("font-bold tracking-tight text-slate-900", size === "sm" ? "text-sm" : "text-base")}>
          Paisa<span className="text-indigo-600">Bol</span>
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
  const { user, language, setLanguage, updateProfileName, logout, resetDemoData } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState("");

  const displayName = user?.name?.trim() || "Member";
  const firstName = displayName.split(" ")[0] || "Member";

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
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white px-4 py-5 lg:flex">
        <BrandMark />
        <nav className="mt-8 flex-1 space-y-1">
          {NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onRouteChange(item.id)}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                route === item.id
                  ? "bg-gradient-to-r from-indigo-50 to-violet-50 text-indigo-700 ring-1 ring-inset ring-indigo-100"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
              )}
            >
              <span className={cn(route === item.id ? "text-indigo-600" : "text-slate-400")}>
                {item.icon}
              </span>
              <span className="flex-1 text-left">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="space-y-3 border-t border-slate-100 pt-4">
          <div>
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Speak in
            </p>
            <SegmentedControl<Lang>
              size="sm"
              className="w-full justify-between"
              value={language}
              onChange={setLanguage}
              options={LANGUAGES.map((l) => ({ id: l.id, label: l.native }))}
            />
          </div>
          <DataSourceBadge />
          <button
            type="button"
            onClick={resetDemoData}
            className="w-full rounded-lg px-2 py-1 text-left text-[11px] text-slate-400 transition hover:bg-slate-50 hover:text-slate-600"
          >
          
          </button>
          <div className="rounded-xl bg-slate-50 px-3 py-2">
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
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">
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
                    className="block w-full truncate text-left text-xs font-semibold text-slate-800 hover:text-indigo-600"
                  >
                    {displayName}
                  </button>
                  <p className="truncate text-[10px] text-slate-400">{user?.email || "Local session"}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="text-[11px] font-medium text-slate-400 transition hover:text-rose-600"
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
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white/85 px-4 py-3 backdrop-blur lg:px-8">
          <div className="lg:hidden">
            <BrandMark size="sm" />
          </div>
          <div className="hidden min-w-0 flex-1 lg:block">
            <p className="truncate text-sm font-semibold text-slate-800">
              {language === "hi"
                ? `नमस्ते, ${firstName} 👋`
                : language === "hinglish"
                  ? `Namaste, ${firstName} 👋`
                  : `Welcome back, ${firstName} 👋`}
            </p>
            
          </div>
          <div className="ml-auto flex items-center gap-2">
            <div className="lg:hidden">
              <DataSourceBadge />
            </div>
            <SegmentedControl<Lang>
              size="sm"
              value={language}
              onChange={setLanguage}
              options={LANGUAGES.map((l) => ({ id: l.id, label: l.native }))}
              className="hidden sm:inline-flex"
            />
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

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-slate-200 bg-white/95 px-2 py-1.5 backdrop-blur lg:hidden">
        {NAV.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onRouteChange(item.id)}
            className={cn(
              "flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-medium transition",
              route === item.id ? "text-indigo-600" : "text-slate-400",
            )}
          >
            <span className={cn("h-5 w-5", route === item.id ? "text-indigo-600" : "text-slate-400")}>
              {item.icon}
            </span>
            <span className="truncate">{item.label.split(" ")[0]}</span>
          </button>
        ))}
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