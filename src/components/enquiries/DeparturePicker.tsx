"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { FieldLabel } from "@/components/ui/Form";
import { seatsLeft, type DepartureSeat } from "@/lib/journey-seats";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function monthCells(year: number, month: number) {
  const startPad = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = Array.from({ length: startPad }, () => null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

const iso = (year: number, month: number, day: number) =>
  `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

/** Month index (year × 12 + month) of an ISO date, for paging between months. */
const monthKey = (date: string) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1;

function pretty(date: string, weekday = false) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-IN", {
    weekday: weekday ? "short" : undefined,
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const seatsText = (n: number) => `${n} seat${n === 1 ? "" : "s"} left`;

/**
 * Guest-facing departure calendar: departure days with seats are pickable, full ones
 * stay visible as "Sold out". Expects upcoming departures only, sorted by date.
 */
export function DeparturePicker({
  departures,
  value,
  onChange,
}: {
  departures: DepartureSeat[];
  value: string;
  onChange: (date: string) => void;
}) {
  const byDate = useMemo(() => new Map(departures.map((d) => [d.date, d])), [departures]);
  const firstMonth = monthKey(departures[0].date);
  const lastMonth = monthKey(departures[departures.length - 1].date);
  const [cursor, setCursor] = useState(() => monthKey(value || departures[0].date));

  const year = Math.floor(cursor / 12);
  const month = cursor % 12;
  const label = new Date(year, month, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
  const selected = byDate.get(value);

  const pick = (date: string) => {
    setCursor(monthKey(date));
    const row = byDate.get(date);
    if (row && seatsLeft(row) > 0) onChange(date);
  };

  return (
    <div>
      <FieldLabel>
        Departure date<span className="text-highlight"> *</span>
      </FieldLabel>

      <div className="mt-2 rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-3 md:p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setCursor((c) => c - 1)}
            disabled={cursor <= firstMonth}
            aria-label="Previous month"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-outline-variant/50 text-primary transition hover:bg-primary/5 disabled:opacity-30"
          >
            <ChevronLeft size={16} />
          </button>
          <p className="text-sm font-semibold text-primary">{label}</p>
          <button
            type="button"
            onClick={() => setCursor((c) => c + 1)}
            disabled={cursor >= lastMonth}
            aria-label="Next month"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-outline-variant/50 text-primary transition hover:bg-primary/5 disabled:opacity-30"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold tracking-wide text-on-surface-variant uppercase">
          {WEEKDAYS.map((d) => (
            <span key={d} className="py-1">
              {d}
            </span>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {monthCells(year, month).map((day, i) => {
            if (day == null) return <span key={`pad-${i}`} />;
            const date = iso(year, month, day);
            const row = byDate.get(date);
            if (!row) {
              return (
                <span
                  key={date}
                  className="flex h-12 items-center justify-center text-sm text-on-surface-variant/40 md:h-14"
                >
                  {day}
                </span>
              );
            }
            const left = seatsLeft(row);
            const soldOut = left === 0;
            const isSelected = value === date;
            return (
              <button
                key={date}
                type="button"
                disabled={soldOut}
                onClick={() => onChange(date)}
                aria-pressed={isSelected}
                aria-label={`${pretty(date, true)}${row.note ? `, ${row.note}` : ""}: ${soldOut ? "sold out" : seatsText(left)}`}
                className={cn(
                  "flex h-12 flex-col items-center justify-center gap-0.5 rounded-lg text-sm font-semibold transition md:h-14",
                  soldOut
                    ? "cursor-not-allowed bg-red-50 text-red-700/70"
                    : isSelected
                      ? "bg-primary text-on-primary shadow-sm"
                      : "border border-highlight/40 bg-highlight/10 text-primary hover:bg-highlight/20",
                )}
              >
                <span className={cn(soldOut && "line-through")}>{day}</span>
                <span className="text-[9px] leading-none font-medium tracking-wide uppercase md:text-[10px]">
                  {soldOut ? "Sold out" : `${left} left`}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-on-surface-variant">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-highlight/40 bg-highlight/10" />
            Seats available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-primary" />
            Your pick
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-red-50 ring-1 ring-red-200" />
            Sold out
          </span>
        </div>
      </div>

      {/* Every upcoming departure at a glance — also jumps the calendar to its month. */}
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {departures.map((d) => {
          const left = seatsLeft(d);
          const soldOut = left === 0;
          return (
            <li key={d.date}>
              <button
                type="button"
                onClick={() => pick(d.date)}
                className={cn(
                  "flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left text-sm transition",
                  value === d.date
                    ? "border-primary bg-primary/5"
                    : "border-outline-variant/40 hover:border-primary/40",
                  soldOut && "opacity-70",
                )}
              >
                <span className="min-w-0">
                  <span className={cn("block font-medium text-primary", soldOut && "line-through")}>
                    {pretty(d.date, true)}
                  </span>
                  {d.note ? (
                    <span className="block truncate text-xs text-on-surface-variant">{d.note}</span>
                  ) : null}
                </span>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                    soldOut ? "bg-red-50 text-red-700" : "bg-highlight/15 text-primary",
                  )}
                >
                  {soldOut ? "Sold out" : seatsText(left)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {selected ? (
        <p className="mt-3 text-sm text-primary">
          Selected: <span className="font-semibold">{pretty(selected.date, true)}</span>
          {selected.note ? ` · ${selected.note}` : ""} · {seatsText(seatsLeft(selected))}
        </p>
      ) : (
        <p className="mt-3 text-sm text-on-surface-variant">Pick a date with seats available.</p>
      )}
    </div>
  );
}
