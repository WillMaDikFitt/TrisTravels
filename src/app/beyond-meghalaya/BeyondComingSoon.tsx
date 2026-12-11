import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { ListingShell } from "@/components/listings/ListingShell";

/** Shown on /beyond-meghalaya while Studio → Beyond Meghalaya → "Coming soon" is on. */
export function BeyondComingSoon() {
  return (
    <ListingShell eyebrow="Beyond Meghalaya" title="Journeys outside the state">
      <div className="relative isolate flex min-h-[26rem] items-center justify-center overflow-hidden rounded-3xl bg-primary px-6 pt-14 pb-32 text-center md:min-h-[32rem] md:px-12 md:pt-16 md:pb-40">
        <Image
          src="/images/mountains-band.webp"
          alt=""
          fill
          priority
          className="-z-10 object-cover object-bottom"
          sizes="(max-width: 768px) 400vw, 1920px"
        />
        <div className="max-w-xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-[11px] font-bold tracking-[0.2em] text-white uppercase">
            <Sparkles size={13} aria-hidden />
            Coming soon
          </span>
          <h2 className="mt-6 font-serif text-4xl leading-[1.1] text-balance text-white md:text-5xl">
            New journeys beyond Meghalaya
          </h2>
          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-white/85 md:text-base">
            We&rsquo;re planning routes past the state&rsquo;s borders. Have a place in mind already?
            Tell us and we&rsquo;ll design the trip around you.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/craft-my-journey"
              className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-xs font-bold tracking-[0.12em] text-primary uppercase transition hover:bg-white/90"
            >
              Craft my journey
              <ArrowRight size={14} aria-hidden />
            </Link>
            <Link
              href="/journeys?type=curated"
              className="inline-flex items-center rounded-full border border-white/50 bg-primary px-6 py-3 text-xs font-bold tracking-[0.12em] text-white uppercase transition hover:border-white"
            >
              See Meghalaya journeys
            </Link>
          </div>
        </div>
      </div>
    </ListingShell>
  );
}
