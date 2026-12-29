import { useEffect, useState } from "react";
import { AppProvider, useApp } from "@/hooks/useAppStore";
import { AppShell, type RouteKey } from "@/components/layout/AppShell";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { AssistantPage } from "@/components/assistant/AssistantPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { TransactionsPage } from "@/pages/TransactionsPage";
import { BudgetPage } from "@/pages/BudgetPage";
import { Spinner, Toaster } from "@/components/ui";
import { STORAGE_KEYS } from "@/services/config";
import { SettingsPage } from "@/pages/SettingsPage";
const ROUTE_KEY = "paisabol.route";

function Workspace() {
  const { authStatus } = useApp();
  const [route, setRoute] = useState<RouteKey>(() => {
    try {
      const stored = localStorage.getItem(ROUTE_KEY) as RouteKey | null;
      if (stored && ["dashboard", "assistant", "transactions", "budget", "settings"].includes(stored)) {
        return stored;
      }
    } catch {
      /* ignore */
    }
    return "assistant";
  });

  useEffect(() => {
    try {
      localStorage.setItem(ROUTE_KEY, route);
    } catch {
      /* ignore */
    }
  }, [route]);

  if (authStatus === "loading") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-linear-to-br from-indigo-600 via-violet-600 to-fuchsia-500 text-xl font-black text-white">
          ₹
        </div>
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Spinner size={14} className="text-indigo-500" />
          Starting PaisaBol…
        </div>
      </div>
    );
  }

  if (authStatus !== "signed-in") return <AuthScreen />;

  return (
    <AppShell route={route} onRouteChange={setRoute}>
      {route === "dashboard" ? <DashboardPage onNavigate={setRoute} /> : null}
      {route === "assistant" ? <AssistantPage /> : null}
      {route === "transactions" ? <TransactionsPage /> : null}
      {route === "budget" ? <BudgetPage /> : null}
      {route === "settings" ? <SettingsPage /> : null}
    </AppShell>
  );
}

export default function App() {
  // keeps the storage key referenced for other entry points / tests
  void STORAGE_KEYS.token;
  return (
    <AppProvider>
      <Workspace />
      <Toaster />
    </AppProvider>
  );
}
