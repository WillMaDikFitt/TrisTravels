"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type Props = {
  /** Module-level functions, so the load effect runs once. */
  load: () => Promise<boolean>;
  save: (on: boolean) => Promise<{ ok: true } | { ok: false; error: string }>;
  label?: string;
  onTitle: string;
  offTitle: string;
  help: string;
};

/** Studio: hide public pages behind a "coming soon" page. Saves straight away. */
export function ComingSoonSwitch({
  load,
  save,
  label = "Coming soon page",
  onTitle,
  offTitle,
  help,
}: Props) {
  const [on, setOn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    load()
      .then((value) => {
        if (!cancelled) setOn(value);
      })
      .catch(() => {
        if (!cancelled)
          setError("Couldn’t load this setting. Refresh to try again.");
      });
    return () => {
      cancelled = true;
    };
  }, [load]);

  const toggle = async () => {
    if (on === null) return;
    const next = !on;
    setBusy(true);
    setError("");
    try {
      const res = await save(next);
      if (res.ok) setOn(next);
      else setError(res.error);
    } catch {
      setError("Could not save. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={cn(
        "mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 md:p-5",
        on ? "border-[#e4c9a8] bg-[#fbf3e8]" : "border-[#c5d8c0] bg-[#eef5ea]",
      )}
    >
      <div className="max-w-2xl">
        <p className="text-sm font-semibold text-[#1f2a24]">
          {on === null
            ? label
            : on
              ? onTitle
              : offTitle}
        </p>
        <p className="mt-1 text-sm text-[#4a5a50]">
          {help}
        </p>
        {error ? <p className="mt-2 text-sm text-rose-700">{error}</p> : null}
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={on === true}
        aria-label={label}
        disabled={on === null || busy}
        onClick={() => void toggle()}
        className="flex items-center gap-3 disabled:opacity-60"
      >
        <span className="text-sm font-semibold text-[#26352b]">
          {busy ? "Saving…" : on ? "On" : "Off"}
        </span>
        <span
          className={cn(
            "relative h-7 w-12 rounded-full transition",
            on ? "bg-[#c96a3d]" : "bg-[#9aa79c]",
          )}
        >
          <span
            className={cn(
              "absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow transition-transform",
              on && "translate-x-5",
            )}
          />
        </span>
      </button>
    </div>
  );
}
