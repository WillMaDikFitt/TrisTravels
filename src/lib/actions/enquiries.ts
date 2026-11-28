"use server";

import { getAdminDb } from "@/lib/firebase/admin";
import {
  allowMemoryBackend,
  memoryBackendWarning,
  readFirestoreCollection,
  sanitizeForClient,
} from "@/lib/firebase/admin-read";
import { revalidatePath } from "next/cache";
import type { EnquiryRecord, EnquirySource } from "@/lib/types";
import { memoryStore, uid } from "@/lib/store";
import { notifyStaffNewLead } from "@/lib/email";
import { seatsLeft, todayIso, type DepartureSeat } from "@/lib/journey-seats";

/** A "Reserve my seat" request for one fixed-departure date — it holds seats as it's saved. */
function fixedSeatRequest(payload: EnquiryRecord["payload"]) {
  if (payload?.bookingType !== "fixed-departure-register") return null;
  const slug = String(payload.journeySlug ?? "").trim();
  const date = String(payload.departureDate ?? "").trim();
  if (!slug || !date) return null;
  const travellers =
    Math.max(0, Math.floor(Number(payload.adults) || 0)) +
    Math.max(0, Math.floor(Number(payload.children) || 0));
  return { slug, date, travellers: Math.max(1, travellers) };
}

function seatsError(left: number) {
  if (left <= 0) return "Sorry — this departure is now full. Please pick another date.";
  return `Only ${left} seat${left === 1 ? "" : "s"} left on this date. Please reduce travellers or pick another date.`;
}

/** Firestore rejects `undefined` field values — strip before write. */
function stripUndefined<T>(value: T): T {
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((item) => stripUndefined(item)) as T;
  const out: Record<string, unknown> = {};
  for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
    if (nested === undefined) continue;
    out[key] = stripUndefined(nested);
  }
  return out as T;
}

async function notifyEnquiryCreated(record: EnquiryRecord) {
  try {
    const payloadSummary = record.payload
      ? Object.entries(record.payload)
          .slice(0, 12)
          .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
          .join(" · ")
      : undefined;
    await notifyStaffNewLead({
      kind: "enquiry",
      id: record.id,
      name: record.name,
      email: record.email,
      phone: record.phone,
      message: record.message,
      summary: payloadSummary,
    });
  } catch (err) {
    console.error("enquiry notify failed:", err);
  }
}

export async function submitEnquiry(input: {
  source: EnquirySource;
  name: string;
  email: string;
  phone?: string;
  message: string;
  payload?: Record<string, string | number | string[]>;
  uid?: string;
}) {
  try {
    if (!input.name.trim() || !input.message.trim()) {
      return { ok: false as const, error: "Name and message are required" };
    }
    const email = input.email.trim();
    const phone = input.phone?.trim() || undefined;
    if (!email.includes("@") && !phone) {
      return { ok: false as const, error: "Add an email or phone so we can reply" };
    }

    const record: EnquiryRecord = stripUndefined({
      id: uid("enq"),
      source: input.source,
      name: input.name.trim(),
      email: email.includes("@") ? email : "",
      phone,
      message: input.message.trim(),
      payload: input.payload,
      status: "new" as const,
      createdAt: new Date().toISOString(),
      uid: input.uid,
    });

    const db = getAdminDb();
    const seatRequest = fixedSeatRequest(record.payload);
    if (db && seatRequest) {
      // Check and hold the seats in one transaction, so two guests can't both take the last ones.
      const result = await db
        .runTransaction(async (tx) => {
          const journeyRef = db.collection("journeys").doc(seatRequest.slug);
          const snap = await tx.get(journeyRef);
          const seats = (snap.data()?.departureSeats ?? []) as DepartureSeat[];
          const index = seats.findIndex((d) => d.date === seatRequest.date);
          if (index < 0 || seats[index].date < todayIso()) {
            return { ok: false as const, error: "This departure date is no longer available. Please pick another." };
          }
          const left = seatsLeft(seats[index]);
          if (seatRequest.travellers > left) return { ok: false as const, error: seatsError(left) };
          tx.update(journeyRef, {
            departureSeats: stripUndefined(
              seats.map((d, i) =>
                i === index ? { ...d, held: (Number(d.held) || 0) + seatRequest.travellers } : d,
              ),
            ),
          });
          record.payload = { ...record.payload, seatsHeld: seatRequest.travellers };
          tx.set(db.collection("enquiries").doc(record.id), record);
          return { ok: true as const };
        })
        .catch((err) => {
          console.error("submitEnquiry seat hold failed:", err);
          return { ok: false as const, error: "Could not send just now. Try again." };
        });
      if (!result.ok) return result;
      for (const path of [`/journeys/${seatRequest.slug}`, `/journeys/${seatRequest.slug}/enquire`, "/journeys"]) {
        revalidatePath(path);
      }
    } else if (db) {
      try {
        await db.collection("enquiries").doc(record.id).set(record);
      } catch (err) {
        console.error("submitEnquiry firestore write failed:", err);
        if (allowMemoryBackend()) {
          memoryStore().enquiries.unshift(record);
          await notifyEnquiryCreated(record);
          return { ok: true as const, id: record.id };
        }
        return { ok: false as const, error: "Could not send just now. Try again." };
      }
    } else if (allowMemoryBackend()) {
      memoryStore().enquiries.unshift(record);
    } else {
      console.error("submitEnquiry:", memoryBackendWarning());
      return { ok: false as const, error: "Could not send just now. Try again." };
    }
    await notifyEnquiryCreated(record);
    return { ok: true as const, id: record.id };
  } catch (err) {
    console.error("submitEnquiry failed:", err);
    return { ok: false as const, error: "Could not send just now. Try again." };
  }
}

export async function listEnquiries(): Promise<EnquiryRecord[]> {
  try {
    const rows = await readFirestoreCollection<EnquiryRecord>("enquiries");
    if (rows) {
      return rows.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
    }
    if (!allowMemoryBackend()) {
      console.error("listEnquiries:", memoryBackendWarning());
      return [];
    }
    return memoryStore().enquiries;
  } catch (err) {
    console.error("listEnquiries failed:", err);
    return [];
  }
}

export async function listEnquiriesForUser(email: string): Promise<EnquiryRecord[]> {
  const target = email.trim().toLowerCase();
  if (!target) return [];
  try {
    const db = getAdminDb();
    if (db) {
      const exact = await db.collection("enquiries").where("email", "==", email.trim()).limit(20).get();
      const fromExact = exact.docs
        .map((doc) => sanitizeForClient({ id: doc.id, ...doc.data() }) as EnquiryRecord)
        .filter((e) => e.email?.toLowerCase() === target);
      if (fromExact.length) {
        return fromExact
          .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")))
          .slice(0, 8);
      }
    }
    const all = await listEnquiries();
    return all.filter((e) => e.email.toLowerCase() === target).slice(0, 8);
  } catch (err) {
    console.error("listEnquiriesForUser failed:", err);
    return [];
  }
}

export async function updateEnquiryStatus(id: string, status: EnquiryRecord["status"]) {
  const db = getAdminDb();
  if (db) {
    await db.collection("enquiries").doc(id).update({ status });
    return { ok: true as const };
  }
  const row = memoryStore().enquiries.find((e) => e.id === id);
  if (row) row.status = status;
  return { ok: true as const };
}

export async function addEnquiryNote(id: string, text: string, by?: string) {
  const trimmed = text.trim();
  if (!trimmed) return { ok: false as const, error: "Write a note first" };
  const note = { at: new Date().toISOString(), by, text: trimmed };
  const db = getAdminDb();
  if (db) {
    const ref = db.collection("enquiries").doc(id);
    const doc = await ref.get();
    if (!doc.exists) return { ok: false as const, error: "Enquiry not found" };
    const data = doc.data() as EnquiryRecord;
    const notes = [...(data.notes ?? []), note];
    await ref.update({ notes });
    return { ok: true as const, notes };
  }
  const row = memoryStore().enquiries.find((e) => e.id === id);
  if (!row) return { ok: false as const, error: "Enquiry not found" };
  row.notes = [...(row.notes ?? []), note];
  return { ok: true as const, notes: row.notes };
}
