import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { api } from "@/services/api";
import { LIVE_BACKEND_CONFIGURED, STORAGE_KEYS } from "@/services/config";
import { tokenStore } from "@/services/http";import type {
  AuthUser,
  DashboardSummary,
  DataSource,
  Lang,
  NewTransactionInput,
  Transaction,
} from "@/types";

export interface Toast {
  id: string;
  tone: "success" | "error" | "info";
  title: string;
  message?: string;
}

interface AppState {
  user: AuthUser | null;
  authStatus: "loading" | "signed-out" | "signed-in";
  authError: string | null;

  language: Lang;
  setLanguage: (lang: Lang) => void;

  dataSource: DataSource;
  backendConfigured: boolean;

  summary: DashboardSummary | null;
  transactions: Transaction[];
  monthlyBudget: number;
  financeLoading: boolean;
  financeError: string | null;
  refreshFinance: (opts?: { silent?: boolean }) => Promise<void>;
  updateBudget: (amount: number) => Promise<boolean>;
  addTransactions: (inputs: NewTransactionInput[]) => Promise<boolean>;
  addManualTransaction: (input: NewTransactionInput) => Promise<boolean>;
  deleteTransaction: (id: string) => Promise<boolean>;

  toasts: Toast[];
  notify: (toast: Omit<Toast, "id">) => void;
  dismissToast: (id: string) => void;

  login: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, password: string) => Promise<boolean>;
  updateProfile: (name: string, preferredLanguage: string) => Promise<boolean>;
  logout: () => Promise<void>;
  resetDemoData: () => void;
}

const AppContext = createContext<AppState | null>(null);

function readJSON<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJSON(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage disabled */
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
const [authStatus, setAuthStatus] =
  useState<AppState["authStatus"]>("loading");
  const [authError, setAuthError] = useState<string | null>(null);
  const [language, setLanguageState] = useState<Lang>(
    () => (readJSON<Lang>(STORAGE_KEYS.lang) ?? "hinglish") as Lang,
  );
  const [dataSource, setDataSource] = useState<DataSource>(
    LIVE_BACKEND_CONFIGURED ? "unknown" : "demo",
  );
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [monthlyBudget, setMonthlyBudget] = useState(0);
  const [financeLoading, setFinanceLoading] = useState(true);
  const [financeError, setFinanceError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const bootedRef = useRef(false);

  /* ---------------- toasts ---------------- */
  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const notify = useCallback(
    (toast: Omit<Toast, "id">) => {
      const id = `toast-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 5200);
    },
    [],
  );

  /* ---------------- language ---------------- */
  const setLanguage = useCallback((lang: Lang) => {
    setLanguageState(lang);
    writeJSON(STORAGE_KEYS.lang, lang);
  }, []);

  /* ---------------- finance ---------------- */
  const refreshFinance = useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) setFinanceLoading(true);
    try {
      const [summaryResult, budget, txns] = await Promise.all([
        api.dashboard.summary(),
        api.budget.get(),
        api.transactions.list({ limit: 200 }),
      ]);
      setSummary(summaryResult);
      setMonthlyBudget(budget || summaryResult.monthly_budget);
      setTransactions(txns);
      setFinanceError(null);
    } catch (error) {
      setFinanceError(
        error instanceof Error && error.message
          ? error.message
          : "Could not load your financial data.",
      );
    } finally {
      setFinanceLoading(false);
    }
  }, []);

  const updateBudget = useCallback(
    async (amount: number) => {
      try {
        const value = await api.budget.update(amount);
        setMonthlyBudget(value);
        await refreshFinance({ silent: true });
        notify({
          tone: "success",
          title: "Budget updated",
          message: `Monthly budget set to ₹${amount.toLocaleString("en-IN")}.`,
        });
        return true;
      } catch (error) {
        notify({
          tone: "error",
          title: "Budget update failed",
          message: error instanceof Error ? error.message : "Please try again.",
        });
        return false;
      }
    },
    [notify, refreshFinance],
  );

  const addTransactions = useCallback(
    async (inputs: NewTransactionInput[]) => {
      if (!inputs.length) return false;
      try {
        const created = await api.transactions.createMany(inputs);
        setTransactions((prev) => [...created, ...prev]);
        await refreshFinance({ silent: true });
        const total = created.reduce((sum, t) => sum + (t.type === "expense" ? t.amount : 0), 0);
        notify({
          tone: "success",
          title: `${created.length} transaction${created.length > 1 ? "s" : ""} saved`,
          message: total > 0 ? `₹${total.toLocaleString("en-IN")} added to your expenses.` : undefined,
        });
        return true;
      } catch (error) {
        notify({
          tone: "error",
          title: "Could not save the transaction",
          message: error instanceof Error ? error.message : "Please try again.",
        });
        return false;
      }
    },
    [notify, refreshFinance],
  );

  const addManualTransaction = useCallback(
    async (input: NewTransactionInput) => {
      try {
        const created = await api.transactions.create(input);
        setTransactions((prev) => [created, ...prev]);
        await refreshFinance({ silent: true });
        notify({ tone: "success", title: "Transaction added" });
        return true;
      } catch (error) {
        notify({
          tone: "error",
          title: "Could not add transaction",
          message: error instanceof Error ? error.message : "Please try again.",
        });
        return false;
      }
    },
    [notify, refreshFinance],
  );

  const deleteTransaction = useCallback(
    async (id: string) => {
      try {
        await api.transactions.remove(id);
        setTransactions((prev) => prev.filter((t) => t.id !== id));
        await refreshFinance({ silent: true });
        notify({ tone: "info", title: "Transaction deleted" });
        return true;
      } catch (error) {
        notify({
          tone: "error",
          title: "Delete failed",
          message: error instanceof Error ? error.message : "Please try again.",
        });
        return false;
      }
    },
    [notify, refreshFinance],
  );

  /* ---------------- auth ---------------- */
  const login = useCallback(
  async (email: string, password: string) => {
    setAuthError(null);

    try {
      const { user: authenticated, token } =
        await api.auth.login(email, password);

      if (!token) {
        throw new Error("Authentication token was not returned.");
      }

      tokenStore.set(token);

      setUser(authenticated);
      writeJSON(STORAGE_KEYS.user, authenticated);
      setAuthStatus("signed-in");

      await refreshFinance({ silent: true });

      return true;
    } catch (error) {
      tokenStore.clear();
      setUser(null);
      setAuthStatus("signed-out");

      setAuthError(
        error instanceof Error
          ? error.message
          : "Could not sign you in. Please check your details."
      );

      return false;
    }
  },
  [refreshFinance],
);

  const register = useCallback(
  async (name: string, email: string, password: string) => {
    setAuthError(null);

    try {
      const { user: created, token } =
        await api.auth.register(name, email, password);

      if (!token) {
        throw new Error("Authentication token was not returned.");
      }

      tokenStore.set(token);

      setUser(created);
      writeJSON(STORAGE_KEYS.user, created);
      setAuthStatus("signed-in");

      await refreshFinance({ silent: true });

      return true;
    } catch (error) {
      tokenStore.clear();
      setUser(null);
      setAuthStatus("signed-out");

      setAuthError(
        error instanceof Error
          ? error.message
          : "Could not create your account. Please try again."
      );

      return false;
    }
  },
  [refreshFinance],
);

  const updateProfile = useCallback(
  async (name: string, preferredLanguage: string) => {
    if (!name.trim()) return false;

    try {
      const updatedUser = await api.auth.updateProfile(
        name.trim(),
        preferredLanguage
      );

      setUser(updatedUser);
      writeJSON(STORAGE_KEYS.user, updatedUser);

      notify({
        tone: "success",
        title: "Profile updated",
        message: "Your account details have been saved.",
      });

      return true;
    } catch (error) {
      notify({
        tone: "error",
        title: "Update failed",
        message: error instanceof Error ? error.message : "Please try again.",
      });

      return false;
    }
  },
  [notify],
);

  const logout = useCallback(async () => {
  try {
    if (tokenStore.get()) {
      await api.auth.logout();
    }
  } catch {
    // Clear the local session even if the backend is unavailable.
  }

  tokenStore.clear();

  setUser(null);
  setSummary(null);
  setTransactions([]);
  setMonthlyBudget(0);
  setAuthStatus("signed-out");
}, []);

  const resetDemoData = useCallback(() => {
    api.resetDemoData();
    void refreshFinance({ silent: true });
    notify({ tone: "info", title: "Demo data reset" });
  }, [notify, refreshFinance]);

  /* ---------------- boot ---------------- */

useEffect(() => {
  if (bootedRef.current) return;

  bootedRef.current = true;

  (async () => {
    const mode = await api.probeBackend();
    setDataSource(mode);

    const savedToken = tokenStore.get();

    if (!savedToken || !LIVE_BACKEND_CONFIGURED) {
      tokenStore.clear();
      setUser(null);
      setAuthStatus("signed-out");
      setFinanceLoading(false);
      return;
    }

    try {
      const authenticatedUser = await api.auth.me();

      setUser(authenticatedUser);
      writeJSON(STORAGE_KEYS.user, authenticatedUser);
      setAuthStatus("signed-in");

      await refreshFinance({ silent: true });
    } catch {
      tokenStore.clear();

      setUser(null);
      setAuthStatus("signed-out");
      setSummary(null);
      setTransactions([]);
      setMonthlyBudget(0);
      setFinanceLoading(false);
    }
  })();
}, [refreshFinance]);

  useEffect(() => api.onDataSourceChange(setDataSource), []);

  const value = useMemo<AppState>(
    () => ({
      user,
      authStatus,
      authError,
      language,
      setLanguage,
      dataSource,
      backendConfigured: LIVE_BACKEND_CONFIGURED,
      summary,
      transactions,
      monthlyBudget,
      financeLoading,
      financeError,
      refreshFinance,
      updateBudget,
      addTransactions,
      addManualTransaction,
      deleteTransaction,
      toasts,
      notify,
      dismissToast,
      login,
      register,
      updateProfile,
      logout,
      resetDemoData,
    }),
    [
      user,
      authStatus,
      authError,
      language,
      setLanguage,
      dataSource,
      summary,
      transactions,
      monthlyBudget,
      financeLoading,
      financeError,
      refreshFinance,
      updateBudget,
      addTransactions,
      addManualTransaction,
      deleteTransaction,
      toasts,
      notify,
      dismissToast,
      login,
      register,
      updateProfile,
      logout,
      resetDemoData,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppState {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used inside <AppProvider>");
  return context;
}