import { notFound } from "next/navigation";
import Link from "next/link";
import { journeys } from "@/data/journeys";
import { findJourney } from "@/lib/data/repo";
import { detailImages } from "@/data/media";
import { formatINR } from "@/lib/utils";
import { FadeIn } from "@/components/motion/Motion";
import { DetailGallery } from "@/components/detail/DetailGallery";
import { Button } from "@/components/ui/Button";
import { CtaBand } from "@/components/ui/CtaBand";
import {
  Check,
  Clock3,
  CalendarDays,
  Compass,
  IndianRupee,
  MapPin,
  Route,
  Users,
  Ban,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { JourneyEnquire } from "@/components/enquiries/JourneyEnquire";
import { AccordionItem } from "@/components/ui/Accordion";
import { ListingFaqCta } from "@/components/listings/ListingFaqCta";
import { CURATED_ONLINE_BOOK_DAYS } from "@/data/journey-options";
import { FIXED_DEPARTURE_PATCHES } from "@/data/fixed-departures";
import { journeyListingMetaItems } from "@/components/listings/JourneyListingMeta";
import { seatsLeft, upcomingDepartures } from "@/lib/journey-seats";

const GLANCE_ICONS: Record<string, LucideIcon> = {
  Duration: Clock3,
  "From price": IndianRupee,
  "Best time to travel": CalendarDays,
  Style: Compass,
  "Not suitable for": Ban,
  "Group size": Users,
  "Starting point": MapPin,
  "Total travelling distance": Route,
};

const LG_COLS: Record<number, string> = {
  1: "lg:grid-cols-1",
  2: "lg:grid-cols-2",
  3: "lg:grid-cols-3",
  4: "lg:grid-cols-4",
};
const LG_SPAN: Record<number, string> = { 1: "lg:col-span-1", 2: "lg:col-span-2", 3: "lg:col-span-3" };

type Props = { params: Promise<{ slug: string }> };

/** Pick up Studio / Firestore edits without waiting for a full redeploy. */
export const revalidate = 60;

export function generateStaticParams() {
  return journeys.map((j) => ({ slug: j.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const journey = await findJourney(slug);
  return { title: journey?.name ?? "Journey" };
}

export default async function JourneyDetailPage({ params }: Props) {
  const { slug } = await params;
  const journey = await findJourney(slug);
  if (!journey) notFound();

  const isFixed = journey.type === "small-group";
  const fixedMeta = isFixed ? FIXED_DEPARTURE_PATCHES[journey.slug] : undefined;
  const departureList = upcomingDepartures(journey.departureSeats).map(
    (d) =>
      new Date(`${d.date}T12:00:00`).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }) + (seatsLeft(d) > 0 ? "" : " (sold out)"),
  );
  const glance: { label: string; value: string | string[] }[] = [
    ...journeyListingMetaItems(journey),
    ...(isFixed && journey.groupSize
      ? [{ label: "Group size", value: journey.groupSize }]
      : []),
    ...(isFixed && journey.startingPoint
      ? [{ label: "Starting point", value: journey.startingPoint }]
      : []),
    ...(journey.totalDistance
      ? [{ label: "Total travelling distance", value: journey.totalDistance }]
      : []),
  ].filter((item) => item.label !== "Duration" && item.label !== "From price");

  // Four tiles sit in one row; other counts use three across, and the last tile
  // stretches over any empty cells so no row is left half-filled.
  const lgCols = glance.length === 4 ? 4 : Math.min(3, Math.max(1, glance.length));
  const lgRemainder = glance.length % lgCols;
  const lastTileSpan = [
    glance.length % 2 === 1 ? "sm:col-span-2" : "",
    LG_SPAN[lgRemainder === 0 ? 1 : lgCols - lgRemainder + 1],
  ].join(" ");

  return (
    <div className="bg-surface text-foreground">
      <DetailGallery images={detailImages(journey.image, journey.gallery)} alt={journey.name} />

      <div className="mx-auto max-w-container-max px-margin-mobile md:px-margin-desktop">
        <p className="label-caps text-highlight">
          {isFixed
            ? journey.idCode
              ? `Fixed departure · ${journey.idCode}`
              : "Fixed departure"
            : "Curated Journey"}
        </p>
        <h1 className="mt-4 font-[family-name:var(--font-playfair)] text-4xl leading-[1.05] text-primary md:text-5xl lg:text-[3.35rem]">
          {journey.name}
        </h1>
        <p className="mt-3 text-base leading-[1.75] text-on-surface-variant md:text-lg">
          {journey.tagline}
        </p>
        {!isFixed && journey.overview ? (
          <p className="mt-4 text-base leading-[1.75] text-on-surface-variant md:text-lg">
            {journey.overview}
          </p>
        ) : null}
      </div>

      <div className="mx-auto max-w-container-max px-margin-mobile pt-6 pb-8 md:px-margin-desktop md:pb-10">
        <div className="overflow-hidden rounded-2xl border border-outline-variant/30 bg-surface-container-lowest shadow-[0_12px_36px_rgba(54,64,55,0.07)]">
          <div className="flex flex-col gap-3 border-b border-outline-variant/25 bg-primary/[0.04] px-5 py-4 sm:flex-row sm:items-end sm:justify-between md:px-7 md:py-5">
            <div>
              <p className="label-caps text-highlight">Journey at a glance</p>
              <p className="mt-1 font-[family-name:var(--font-playfair)] text-xl text-primary md:text-2xl">
                {journey.days} days · {journey.nights} nights
              </p>
            </div>
            <p className="text-sm text-on-surface-variant">
              From{" "}
              <span className="font-semibold text-primary">{formatINR(journey.priceFrom)}</span>
              <span className="text-on-surface-variant/80"> / person</span>
            </p>
          </div>

          {/* gap-px over a tinted ground draws the dividers, so rows can wrap cleanly. */}
          <div className={`grid gap-px bg-outline-variant/20 sm:grid-cols-2 ${LG_COLS[lgCols]}`}>
            {glance.map((item, index) => {
              const Icon = GLANCE_ICONS[item.label] ?? Compass;
              return (
                <div
                  key={item.label}
                  className={`flex gap-3 bg-surface-container-lowest px-4 py-4 md:px-5 ${
                    index === glance.length - 1 ? lastTileSpan : ""
                  }`}
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-highlight/12 text-highlight">
                    <Icon size={16} strokeWidth={1.75} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold tracking-[0.12em] text-on-surface-variant uppercase">
                      {item.label}
                    </p>
                    {Array.isArray(item.value) ? (
                      <ul className="mt-1 list-disc space-y-1 pl-4 text-sm leading-snug font-medium text-primary marker:text-highlight">
                        {item.value.map((point) => (
                          <li key={point}>{point}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-0.5 text-sm leading-snug font-medium text-primary">
                        {item.value}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {(journey.route || (isFixed && departureList.length > 0) || !isFixed) && (
            <div className="space-y-3 border-t border-outline-variant/25 bg-surface-container/40 px-5 py-4 md:px-7 md:py-5">
              {journey.route ? (
                <p className="flex gap-3 text-sm leading-relaxed text-on-surface-variant">
                  <Route size={16} className="mt-0.5 shrink-0 text-highlight" />
                  <span>
                    <span className="font-semibold text-primary">Route</span>
                    <span className="mx-2 text-outline">·</span>
                    {journey.route}
                  </span>
                </p>
              ) : null}
              {isFixed && departureList.length > 0 ? (
                <p className="flex gap-3 text-sm leading-relaxed text-on-surface-variant">
                  <CalendarDays size={16} className="mt-0.5 shrink-0 text-highlight" />
                  <span>
                    <span className="font-semibold text-primary">Departures</span>
                    <span className="mx-2 text-outline">·</span>
                    {departureList.join(" · ")}
                  </span>
                </p>
              ) : null}
              {!isFixed ? (
                <div className="flex flex-wrap gap-2 pt-0.5">
                  <span className="inline-flex items-center rounded-full border border-highlight/25 bg-highlight/10 px-3 py-1.5 text-xs font-medium text-primary">
                    {CURATED_ONLINE_BOOK_DAYS}+ days ahead · Book online
                  </span>
                  <span className="inline-flex items-center rounded-full border border-outline-variant/40 bg-surface-container-lowest px-3 py-1.5 text-xs font-medium text-on-surface-variant">
                    Within {CURATED_ONLINE_BOOK_DAYS} days · Enquire or customise
                  </span>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>

      <div className="mx-auto grid max-w-container-max gap-12 px-margin-mobile py-12 md:grid-cols-[minmax(0,1fr)_320px] md:px-margin-desktop md:py-16 lg:gap-14">
        <div className="min-w-0 space-y-10">
          {isFixed ? (
            <FadeIn>
              <section>
                <p className="label-caps text-highlight">{journey.whyTitle || "Why this journey?"}</p>
                <div className="mt-4 space-y-4 text-base leading-relaxed text-on-surface-variant whitespace-pre-line">
                  {journey.overview}
                </div>
                <p className="mt-6 font-serif text-lg italic text-primary">
                  Stop waiting. Start living — this is your adventure.
                </p>
              </section>
            </FadeIn>
          ) : null}

          {(journey.tourHighlights ?? journey.highlights)?.length ? (
            <FadeIn>
              <section>
                <p className="label-caps text-highlight">
                  {isFixed ? "Tour highlights" : "Highlights"}
                </p>
                <h2 className="mt-2 font-[family-name:var(--font-playfair)] text-2xl text-primary md:text-3xl">
                  {isFixed ? "What you’ll love" : "What makes this journey special"}
                </h2>
                <ul className="mt-6 space-y-3">
                  {(journey.tourHighlights ?? journey.highlights).map((h) => (
                    <li key={h} className="flex gap-3 text-on-surface-variant">
                      <Check className="mt-0.5 shrink-0 text-highlight" size={18} />
                      <span className="leading-relaxed">{h}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </FadeIn>
          ) : null}

          <FadeIn>
            <section>
              <p className="label-caps text-highlight">Day by day</p>
              <h2 className="mt-2 font-[family-name:var(--font-playfair)] text-2xl text-primary md:text-3xl">
                Your itinerary
              </h2>
              <div className="mt-4 rounded-2xl border border-outline-variant/30 bg-surface-container-lowest px-4 md:px-5">
                {journey.itinerary.map((day, index) => (
                  <AccordionItem
                    key={day.day}
                    title={`Day ${day.day}: ${day.title}`}
                    defaultOpen={index === 0}
                  >
                    {day.activities ? (
                      <p className="mb-2 font-medium text-primary/85">
                        Visits / activities:{" "}
                        <span className="font-normal text-on-surface-variant">{day.activities}</span>
                      </p>
                    ) : null}
                    <p className="whitespace-pre-line">{day.summary}</p>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
                      {day.trekDifficulty ? (
                        <span>
                          <span className="text-primary">Trek:</span> {day.trekDifficulty}
                        </span>
                      ) : null}
                      {day.meals ? (
                        <span>
                          <span className="text-primary">Meals:</span> {day.meals}
                        </span>
                      ) : null}
                      {day.overnight ? (
                        <span>
                          <span className="text-primary">Overnight:</span> {day.overnight}
                        </span>
                      ) : null}
                    </div>
                  </AccordionItem>
                ))}
              </div>
            </section>
          </FadeIn>

          <FadeIn>
            {isFixed ? (
              <section className="rounded-2xl border border-outline-variant/30 bg-surface-container-lowest px-5 md:px-6">
                <AccordionItem title="Read more — what’s included & excluded" defaultOpen={false}>
                  <div className="grid gap-6 md:grid-cols-2">
                    <div>
                      <p className="font-semibold text-primary">Inclusions</p>
                      <ul className="mt-3 space-y-2">
                        {journey.inclusions.map((item) => (
                          <li key={item} className="flex gap-2">
                            <Check className="mt-0.5 shrink-0 text-highlight" size={16} />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="font-semibold text-primary">Exclusions</p>
                      {(journey.exclusions?.length ?? 0) > 0 ? (
                        <ul className="mt-3 space-y-2">
                          {journey.exclusions!.map((item) => (
                            <li key={item} className="flex gap-2">
                              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-on-surface-variant" />
                              {item}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-3">Shared when we confirm your journey.</p>
                      )}
                    </div>
                  </div>
                </AccordionItem>
              </section>
            ) : (
              <section className="grid gap-px overflow-hidden rounded-2xl border border-outline-variant/30 bg-outline-variant/30 md:grid-cols-2">
                <div className="bg-surface-container-lowest p-6 md:p-8">
                  <p className="label-caps text-highlight">Inclusions</p>
                  <ul className="mt-4 space-y-2.5 text-sm text-on-surface-variant">
                    {journey.inclusions.map((item) => (
                      <li key={item} className="flex gap-2">
                        <Check className="mt-0.5 shrink-0 text-highlight" size={16} />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="bg-surface-container-lowest p-6 md:p-8">
                  <p className="label-caps text-highlight">Exclusions</p>
                  {(journey.exclusions?.length ?? 0) > 0 ? (
                    <ul className="mt-4 space-y-2.5 text-sm text-on-surface-variant">
                      {journey.exclusions!.map((item) => (
                        <li key={item} className="flex gap-2">
                          <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-on-surface-variant" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-4 text-sm text-on-surface-variant">
                      Shared when we confirm your journey.
                    </p>
                  )}
                </div>
              </section>
            )}
          </FadeIn>

          {!isFixed ? (
            <FadeIn>
              <ListingFaqCta
                href="/journeys/faqs"
                body="Shared answers about curated journeys — booking, stays, transport, and pacing. Your itinerary details stay on this page."
              />
            </FadeIn>
          ) : null}

          {!isFixed ? (
            <FadeIn>
              <section className="rounded-2xl border border-outline-variant/25 bg-surface-container-lowest/80 px-5 py-5 md:px-6">
                <p className="flex items-center gap-2 text-sm font-semibold text-primary">
                  <Clock3 size={16} className="text-highlight" />
                  Note on timing in Meghalaya
                </p>
                <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
                  In Meghalaya, the day begins and ends earlier than in many other parts of India. Sunrise can be
                  around 5:00 AM, while sunset can be as early as 4:45 PM–5:30 PM, especially in winter. To make
                  the most of your journey and natural daylight, we recommend starting your days early.
                </p>
              </section>
            </FadeIn>
          ) : null}

          <FadeIn>
            <section className="rounded-2xl border border-outline-variant/30 bg-surface-container-lowest p-7 md:p-9">
              <h2 className="font-[family-name:var(--font-playfair)] text-2xl text-primary md:text-3xl">
                {isFixed
                  ? fixedMeta?.ctaCustomise || "Still have questions or want to customize?"
                  : "Want the full day-wise itinerary?"}
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-on-surface-variant md:text-base">
                {isFixed
                  ? "Let us know what you’re dreaming of — fill out a short form and we’ll tailor it just for you."
                  : "We've thoughtfully crafted this journey using our local knowledge to make it meaningful, memorable and well paced for you. Once you confirm your interest, we'll share the full itinerary, including:"}
              </p>
              {!isFixed ? (
                <ul className="mt-4 space-y-2 text-sm text-on-surface-variant">
                  <li className="flex gap-2">
                    <Check size={16} className="mt-0.5 text-highlight" /> Detailed day-wise plan
                  </li>
                  <li className="flex gap-2">
                    <Check size={16} className="mt-0.5 text-highlight" /> Stay suggestions
                  </li>
                  <li className="flex gap-2">
                    <Check size={16} className="mt-0.5 text-highlight" /> Packing tips tailored to
                    your route and activities
                  </li>
                </ul>
              ) : null}
              <div className="mt-7 flex flex-wrap gap-3">
                <Button
                  href={
                    isFixed
                      ? `/journeys/${journey.slug}/enquire`
                      : `/journeys/${journey.slug}/book`
                  }
                >
                  {isFixed ? "Reserve my seat" : "Book now"}
                </Button>
                {isFixed ? (
                  <Button
                    variant="ghost"
                    href={`/journeys/${journey.slug}/enquire?mode=customise`}
                  >
                    Customise your journey
                  </Button>
                ) : null}
              </div>
              {isFixed ? (
                <p className="mt-4 text-xs text-on-surface-variant">
                  Limited spots available.{" "}
                  <Link
                    href="/terms/fixed-departures"
                    className="font-semibold text-primary underline-offset-2 hover:underline"
                  >
                    Terms &amp; conditions
                  </Link>
                </p>
              ) : null}
            </section>
          </FadeIn>
        </div>

        <aside className="order-first h-fit rounded-2xl border border-outline-variant/30 bg-surface-container-lowest p-6 shadow-[0_14px_40px_rgba(54,64,55,0.08)] md:order-none md:sticky md:top-[calc(var(--header-offset)+1.5rem)] md:self-start">
          <p className="label-caps text-highlight">{isFixed ? "Limited spots" : "Start booking"}</p>
          <p className="mt-4 text-sm text-on-surface-variant">From</p>
          <p className="font-[family-name:var(--font-playfair)] text-3xl text-primary">
            {formatINR(journey.priceFrom)}
          </p>
          <p className="mt-1 text-xs text-on-surface-variant">per person</p>
          <p className="mt-2 text-sm text-on-surface-variant">
            {journey.days} Days / {journey.nights} Nights
            {journey.groupSize ? ` · ${journey.groupSize}` : ""}
          </p>
          {journey.nextDeparture ? (
            <p className="mt-3 rounded-lg bg-primary/5 px-3 py-2 text-sm text-primary">
              {isFixed ? "Departures: " : "Next departure: "}
              {journey.nextDeparture}
            </p>
          ) : null}
          {journey.paymentLink ? (
            <a
              href={journey.paymentLink}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 flex h-12 w-full items-center justify-center rounded-full bg-cta text-[12px] font-bold tracking-[0.14em] text-on-cta uppercase transition hover:brightness-110"
            >
              Pay now
            </a>
          ) : null}
          <JourneyEnquire
            journeyName={journey.name}
            journeySlug={journey.slug}
            fixed={isFixed}
            departureDates={journey.departureSeats?.map((d) => d.date) ?? []}
          />
          <p className="mt-4 text-center text-xs leading-relaxed text-on-surface-variant">
            {isFixed
              ? "Your seat is held provisionally while we confirm availability and advance payment."
              : journey.paymentLink
                ? "Pay via the link above, or enquire if you need a custom quote."
                : "50% to confirm. 50% before you travel."}
          </p>
        </aside>
      </div>

      <CtaBand
        tone="light"
        className="py-8 md:py-10"
        eyebrow="Keep exploring"
        title="Browse more journeys"
        primary={
          journey.beyondMeghalaya
            ? { href: "/beyond-meghalaya", label: "All journeys beyond Meghalaya" }
            : {
                href: isFixed ? "/journeys?type=small-group" : "/journeys?type=curated",
                label: isFixed ? "All fixed departures" : "All curated journeys",
              }
        }
      />
    </div>
  );
}
