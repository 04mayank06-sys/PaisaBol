import { useState } from "react";
import { useApp } from "@/hooks/useAppStore";
import { Button, Field, SegmentedControl, TextInput } from "@/components/ui";
import { BrandMark, DataSourceBadge } from "@/components/layout/AppShell";
import { LANGUAGES } from "@/lib/format";
import type { Lang } from "@/types";

/**
 * Lightweight session gate. In live mode this posts to the backend auth
 * endpoints; in demo mode any credentials enter the sample workspace.
 */
export function AuthScreen() {
  const { login, register, authError, language, setLanguage } = useApp();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const submit = async () => {
    setLocalError(null);
    if (!email.trim() || !password.trim()) {
      setLocalError("Email and password are required.");
      return;
    }
    setBusy(true);
    if (mode === "login") await login(email.trim(), password);
    else await register(name.trim() || "PaisaBol user", email.trim(), password);
    setBusy(false);
  };

  const error = localError ?? authError;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 lg:flex-row">
      {/* brand panel */}
      <div className="relative flex flex-1 flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-700 via-violet-700 to-fuchsia-600 px-6 py-10 text-white lg:px-12 lg:py-14">
        <div
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, rgba(255,255,255,0.35) 0, transparent 45%), radial-gradient(circle at 80% 70%, rgba(255,255,255,0.25) 0, transparent 40%)",
          }}
        />
        <div className="relative">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-lg font-black backdrop-blur">
              ₹
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight">PaisaBol</p>
              <p className="text-[11px] uppercase tracking-widest text-white/70">
                AI-Powered Voice Finance Assistant
              </p>
            </div>
          </div>

          <h1 className="mt-10 max-w-md text-3xl font-semibold leading-snug tracking-tight lg:text-4xl">
            Boliye aur PaisaBol samajh lega.
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-white/80">
            Record expenses by simply speaking — in Hindi, English or Hinglish. Ask questions about
            your spending, get instant insights and hear the answer back.
          </p>

          <ul className="mt-8 max-w-md space-y-2.5 text-sm">
            {[
              "🎤 Voice-first expense logging with multi-transaction support",
              "🧠 Sarvam 105B intent detection & financial insights",
              "🔊 Spoken replies powered by Bulbul v4 Pro",
              "📊 Live budget tracking with category breakdowns",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2 text-white/90">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-white/60" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative mt-10 text-[11px] text-white/60">
          Sarvam Year-End Hackathon · built with Saaras v4, Sarvam 105B and Bulbul v4 Pro
        </p>
      </div>

      {/* form panel */}
      <div className="flex flex-1 items-center justify-center px-5 py-10 lg:px-12">
        <div className="w-full max-w-sm">
          <div className="lg:hidden">
            <BrandMark />
          </div>

          <div className="mt-6 lg:mt-0">
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">
              {mode === "login" ? "Welcome back" : "Create your account"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {mode === "login"
                ? "Sign in to continue your money conversation."
                : "Start tracking money with your voice in seconds."}
            </p>
          </div>

          <div className="mt-6 space-y-3.5">
            <SegmentedControl
              value={mode}
              onChange={(id) => setMode(id)}
              options={[
                { id: "login" as const, label: "Sign in" },
                { id: "register" as const, label: "Sign up" },
              ]}
              className="w-full"
            />

            {mode === "register" ? (
              <Field label="Name">
                <TextInput
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Aarav Sharma"
                  autoComplete="name"
                />
              </Field>
            ) : null}

            <Field label="Email">
              <TextInput
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
              />
            </Field>

            <Field label="Password">
              <TextInput
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                onKeyDown={(event) => {
                  if (event.key === "Enter") void submit();
                }}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
              />
            </Field>

            {error ? (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>
            ) : null}

            <Button className="w-full" size="lg" loading={busy} onClick={() => void submit()}>
              {mode === "login" ? "Sign in" : "Create account"}
            </Button>

            <div className="rounded-xl border border-dashed border-slate-200 bg-white px-3 py-2.5 text-[11px] leading-relaxed text-slate-500">
              <strong className="text-slate-700">Demo workspace:</strong> the backend API isn't
              connected yet, so any email/password opens a sample workspace with sample
              transactions and a local stand-in for the AI engine.
            </div>

            <div className="flex items-center justify-between pt-1">
              <div>
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Preferred language
                </p>
                <SegmentedControl<Lang>
                  size="sm"
                  value={language}
                  onChange={setLanguage}
                  options={LANGUAGES.map((l) => ({ id: l.id, label: l.native }))}
                />
              </div>
              <DataSourceBadge />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
