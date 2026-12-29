import { useState } from "react";
import { useApp } from "@/hooks/useAppStore";
import { Button, Field, TextInput } from "@/components/ui";

export function SettingsPage() {
  const { user, language, setLanguage, updateProfile } = useApp();

  const [name, setName] = useState(user?.name ?? "");
  const [saving, setSaving] = useState(false);

  const initials = (user?.name ?? "U")
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const saveProfile = async () => {
    setSaving(true);

    await updateProfile(
      name,
      language === "hi" ? "hi-IN" :
      language === "hinglish" ? "hi-IN" : "en-IN"
    );

    setSaving(false);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-7 px-4 py-7 lg:px-8">

      <div>
        <h2 className="text-2xl font-bold text-slate-900">Settings</h2>
        <p className="mt-1 text-sm text-slate-500">
          Manage your account and application preferences.
        </p>
      </div>

      {/* Profile */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6">
          <h3 className="font-semibold text-slate-900">My Profile</h3>
          <p className="mt-1 text-sm text-slate-500">
            Manage your personal account information.
          </p>
        </div>

        <div className="mb-6 flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-100 text-lg font-bold text-indigo-700">
            {initials}
          </div>

          <div>
            <p className="font-semibold text-slate-900">{user?.name}</p>
            <p className="text-sm text-slate-500">{user?.email}</p>
          </div>
        </div>

        <div className="max-w-lg space-y-4">
          <Field label="Full name">
            <TextInput
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
            />
          </Field>

          <Field label="Email address">
            <TextInput
              value={user?.email ?? ""}
              disabled
            />
          </Field>

          <div className="flex justify-end">
            <Button
              loading={saving}
              disabled={!name.trim() || name.trim() === user?.name}
              onClick={() => void saveProfile()}
            >
              Save changes
            </Button>
          </div>
        </div>
      </section>

      {/* Preferences */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="font-semibold text-slate-900">Preferences</h3>
        <p className="mt-1 text-sm text-slate-500">
          Customize how PaisaBol communicates with you.
        </p>

        <div className="mt-6 max-w-lg">
          <Field label="Application language">
            <select
              value={language}
              onChange={(e) =>
                setLanguage(e.target.value as "en" | "hi" | "hinglish")
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-indigo-500"
            >
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="hinglish">Hinglish</option>
            </select>
          </Field>

          <p className="mt-2 text-xs text-slate-400">
            Your preference is saved locally on this device.
          </p>
        </div>
      </section>

      {/* Account information */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="font-semibold text-slate-900">Account</h3>

        <div className="mt-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-slate-800">
              Account status
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Your PaisaBol account is active.
            </p>
          </div>

          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            Active
          </span>
        </div>
      </section>

    </div>
  );
}