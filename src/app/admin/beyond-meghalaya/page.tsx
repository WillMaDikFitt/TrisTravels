"use client";

import { useAuth } from "@/components/auth/AuthProvider";
import { ComingSoonSwitch } from "@/components/admin/ComingSoonSwitch";
import { JourneyList } from "@/components/admin/JourneyList";
import { saveBeyondComingSoon } from "@/lib/actions/cms";
import { fetchSettingsAdmin } from "@/lib/actions/content-read";

/** On until first switched off, same as the public page. */
async function loadComingSoon() {
  const settings = await fetchSettingsAdmin();
  return settings.beyondComingSoon !== false;
}

export default function AdminBeyondMeghalayaPage() {
  const { user } = useAuth();
  return (
    <JourneyList
      beyond
      title="Beyond Meghalaya"
      description="Journeys outside the state. They show only on the Beyond Meghalaya page, never with the other journeys."
    >
      <ComingSoonSwitch
        load={loadComingSoon}
        save={async (on) => saveBeyondComingSoon((await user?.getIdToken()) ?? null, on)}
        onTitle="Coming soon page is ON — guests can’t see these journeys yet"
        offTitle="Coming soon page is OFF — the Beyond Meghalaya page is live"
        help="While on, the Beyond Meghalaya page shows “Coming soon”. Turn it off to show the full page with the live journeys below. Changes reach the site within a minute."
      />
    </JourneyList>
  );
}
