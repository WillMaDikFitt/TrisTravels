import { Suspense } from "react";
import { getSettings, listJourneys } from "@/lib/data/repo";
import { JourneysBrowser } from "../journeys/JourneysBrowser";
import { BeyondComingSoon } from "./BeyondComingSoon";

export const metadata = { title: "Beyond Meghalaya" };

/** Pick up Studio edits without waiting for a full redeploy. */
export const revalidate = 60;

export default async function BeyondMeghalayaPage() {
  const settings = await getSettings().catch(() => null);
  // On until switched off in Studio → Beyond Meghalaya; also on if settings can't be read.
  if (settings?.beyondComingSoon !== false) return <BeyondComingSoon />;
  const all = await listJourneys().catch(() => []);
  return (
    <Suspense fallback={<div className="pt-header p-12 text-on-surface-variant">Loading journeys…</div>}>
      <JourneysBrowser journeys={all.filter((j) => j.beyondMeghalaya === true)} isBeyond />
    </Suspense>
  );
}
