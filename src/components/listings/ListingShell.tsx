import { cn } from "@/lib/utils";

export function FilterPills({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { id: string; label: string }[];
  value: string | null;
  onChange: (id: string | null) => void;
}) {
  return (
    <div>
      <p className="text-xs font-bold tracking-wider text-highlight uppercase">{label}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((option) => {
          const active = option.id === "all" ? !value : value === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onChange(option.id === "all" ? null : option.id)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                active
                  ? "border-primary bg-primary text-on-primary"
                  : "border-outline-variant/40 text-on-surface-variant hover:border-primary/40",
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ListingShell({
  eyebrow,
  title,
  description,
  intro,
  sidebar,
  children,
  footer,
  titleClassName,
  introClassName,
  contentClassName,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  intro?: React.ReactNode;
  /** Leave out to give the content the full width. */
  sidebar?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  titleClassName?: string;
  introClassName?: string;
  contentClassName?: string;
}) {
  return (
    <div className="bg-surface">
      <section className="px-margin-mobile pt-[calc(var(--header-offset)+2rem)] pb-10 md:px-margin-desktop md:pt-[calc(var(--header-offset)+2.5rem)] md:pb-14">
        <div className="mx-auto w-full max-w-container-max">
          {/* `!` beats .label-caps, which sits in the same utilities layer. */}
          <p className="label-caps text-highlight text-3xl! leading-9! md:text-4xl! md:leading-10!">
            {eyebrow}
          </p>
          <h1
            className={cn(
              "mt-2 font-display text-lg leading-7 text-primary md:text-base md:leading-6",
              titleClassName,
            )}
          >
            {title}
          </h1>
          {description ? (
            <p className="mt-2 max-w-2xl text-sm text-on-surface-variant">{description}</p>
          ) : null}
          {intro ? <div className={cn("mt-3", introClassName)}>{intro}</div> : null}
          <div
            className={cn(
              "mt-8 grid items-start gap-8 lg:gap-10",
              sidebar && "lg:grid-cols-[16rem_1fr]",
              contentClassName,
            )}
          >
            {sidebar ? (
              <aside className="h-fit rounded-2xl border border-outline-variant/30 bg-surface-container-lowest p-5 lg:sticky lg:top-[calc(var(--header-offset)+1rem)]">
                {sidebar}
              </aside>
            ) : null}
            <div className="min-w-0">{children}{footer}</div>
          </div>
        </div>
      </section>
    </div>
  );
}
