import { useState } from "react";
import { useApp } from "@/hooks/useAppStore";
import { Button, Field, SegmentedControl, TextInput } from "@/components/ui";
import { BrandMark, DataSourceBadge } from "@/components/layout/AppShell";

export function AuthScreen() {
  const { login, register, authError, dataSource } = useApp();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const submit = async () => {
    setLocalError(null);

    if (!email.trim() || !password.trim()) {
      setLocalError("Email and password are required.");
      return;
    }

    if (mode === "register" && !name.trim()) {
      setLocalError("Please enter your name.");
      return;
    }

    setBusy(true);

    try {
      if (mode === "login") {
        await login(email.trim(), password);
      } else {
        await register(name.trim(), email.trim(), password);
      }
    } finally {
      setBusy(false);
    }
  };

  const error = localError ?? authError;

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] lg:flex-row">

      {/* Brand panel */}
      <div className="relative flex flex-1 flex-col justify-between overflow-hidden bg-gradient-to-br from-[#172554] via-[#253B80] to-[#3730A3] px-7 py-6 text-white sm:px-10 sm:py-8 lg:px-12 lg:py-9">

        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(circle at 15% 20%, rgba(99,102,241,0.8), transparent 40%), radial-gradient(circle at 85% 80%, rgba(34,211,238,0.35), transparent 40%)",
          }}
        />

        <div className="relative">
          <div className="flex items-center">
  <BrandMark />
</div>

          <div className="mt-9 max-w-lg">
            <span className="inline-flex rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-medium text-blue-100">
              Your personal AI finance assistant
            </span>

            <h1 className="mt-6 text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
              Boliye aur
              <br />
              PaisaBol samajh lega.
            </h1>

            <p className="mt-5 max-w-md text-sm leading-7 text-blue-100/80 sm:text-base">
              Record expenses by simply speaking in Hindi, English or Hinglish.
              Ask questions about your spending, get instant insights and hear
              the answers back.
            </p>
          </div>

          <div className="mt-7 max-w-lg space-y-4">
            {[
              {
                icon: "🎤",
                title: "Voice-first expense tracking",
                description: "Record multiple transactions naturally.",
              },
              {
                icon: "🧠",
                title: "Intelligent financial insights",
                description: "Powered by Sarvam 105B.",
              },
              {
                icon: "🔊",
                title: "Natural spoken responses",
                description: "Powered by Bulbul v4 Pro.",
              },
              {
                icon: "📊",
                title: "Understand your money",
                description: "Track budgets and spending patterns.",
              },
            ].map((item) => (
              <div key={item.title} className="flex items-center gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/10 text-lg">
                  {item.icon}
                </div>

                <div>
                  <p className="text-sm font-semibold text-white">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs text-blue-100/65">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative mt-7 text-[11px] text-blue-100/50">
          Built with Sarvam AI · Saaras v4 · Sarvam 105B · Bulbul v4 Pro
        </p>
      </div>

      {/* Authentication panel */}
      <div className="flex flex-1 items-center justify-center px-5 py-12 sm:px-10 lg:px-12">

        <div className="w-full max-w-md">

          <div className="mb-9">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600">
              Get started
            </p>

            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
              {mode === "login" ? "Welcome back" : "Create your account"}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              {mode === "login"
                ? "Sign in to continue your money conversation."
                : "Start managing your money with PaisaBol."}
            </p>
          </div>

          <div className="space-y-5">

            <SegmentedControl
              value={mode}
              onChange={(id) => {
                setMode(id);
                setLocalError(null);
              }}
              options={[
                { id: "login" as const, label: "Sign in" },
                { id: "register" as const, label: "Sign up" },
              ]}
              className="w-full"
            />

            {mode === "register" && (
              <Field label="Full name">
                <TextInput
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Your name"
                  autoComplete="name"
                />
              </Field>
            )}

            <Field label="Email address">
              <TextInput
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
              />
            </Field>

            <Field label="Password">
              <div className="relative">
                <TextInput
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  onKeyDown={(event) => {
                    if (event.key === "Enter") void submit();
                  }}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((previous) => !previous)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400 transition hover:text-indigo-600"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </Field>

            {error && (
              <p className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-xs text-rose-700">
                {error}
              </p>
            )}

            <Button
              className="w-full bg-gradient-to-r from-indigo-600 to-blue-500 py-3 shadow-lg shadow-indigo-500/20 hover:from-indigo-500 hover:to-blue-400"
              size="lg"
              loading={busy}
              onClick={() => void submit()}
            >
              {mode === "login" ? "Sign in to PaisaBol" : "Create account"}
            </Button>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs leading-relaxed text-slate-500">
                {dataSource === "live" ? (
                  <>
                    <strong className="text-slate-800">Live backend:</strong>{" "}
                    Authentication is handled through the connected PaisaBol backend.
                  </>
                ) : (
                  <>
                    <strong className="text-slate-800">Demo workspace:</strong>{" "}
                    Demo mode uses sample transactions and a local stand-in for
                    the AI engine.
                  </>
                )}
              </p>
            </div>

            <div className="flex justify-end">
              <DataSourceBadge />
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}