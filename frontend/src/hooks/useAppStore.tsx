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
import type {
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
  updateProfileName: (name: string) => void;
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
  const [user, setUser] = useState<AuthUser | null>(() => readJSON<AuthUser>(STORAGE_KEYS.user));
  const [authStatus, setAuthStatus] = useState<AppState["authStatus"]>(() =>
    readJSON<AuthUser>(STORAGE_KEYS.user) ? "signed-in" : "loading",
  );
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
        const { user: authenticated, token } = await api.auth.login(email, password);
        if (token) {
          try {
            localStorage.setItem(STORAGE_KEYS.token, token);
          } catch {
            /* ignore */
          }
        }
        setUser(authenticated);
        writeJSON(STORAGE_KEYS.user, authenticated);
        setAuthStatus("signed-in");
        await refreshFinance({ silent: true });
        return true;
      } catch (error) {
        const message =
          error instanceof Error && error.message
            ? error.message
            : "Could not sign you in. Please check your details.";
        setAuthError(message);
        return false;
      }
    },
    [refreshFinance],
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      setAuthError(null);
      try {
        const { user: created } = await api.auth.register(name, email, password);
        setUser(created);
        writeJSON(STORAGE_KEYS.user, created);
        setAuthStatus("signed-in");
        await refreshFinance({ silent: true });
        return true;
      } catch (error) {
        setAuthError(
          error instanceof Error && error.message
            ? error.message
            : "Could not create your account. Please try again.",
        );
        return false;
      }
    },
    [refreshFinance],
  );

  const updateProfileName = useCallback(
    (name: string) => {
      const cleaned = name.trim();
      if (!cleaned) return;
      setUser((prev) => {
        const updated: AuthUser = {
          id: prev?.id ?? "user",
          name: cleaned,
          email: prev?.email ?? "",
        };
        writeJSON(STORAGE_KEYS.user, updated);
        return updated;
      });
      notify({ tone: "success", title: "Profile updated", message: `Now signed in as ${cleaned}.` });
    },
    [notify],
  );

  const logout = useCallback(async () => {
    try {
      await api.auth.logout();
    } catch {
      /* session cleared locally regardless */
    }
    try {
      localStorage.removeItem(STORAGE_KEYS.token);
      localStorage.removeItem(STORAGE_KEYS.user);
    } catch {
      /* ignore */
    }
    setUser(null);
    setSummary(null);
    setTransactions([]);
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
      const savedUser = readJSON<AuthUser>(STORAGE_KEYS.user);
      if (savedUser?.name) {
        setUser(savedUser);
        setAuthStatus("signed-in");
        await refreshFinance({ silent: true });
      } else {
        setAuthStatus("signed-out");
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
      updateProfileName,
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
      updateProfileName,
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