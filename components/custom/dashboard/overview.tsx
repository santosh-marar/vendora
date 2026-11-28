import { ArrowUpRight, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export type Stat = {
  label: string;
  value: number | string | undefined;
  hint?: string;
  icon: LucideIcon;
};

export type Shortcut = {
  href: string;
  title: string;
  description: string;
  icon: LucideIcon;
};

/** Dashboard landing: headline numbers, then where you can go from here. */
export function DashboardOverview({
  title,
  subtitle,
  stats,
  shortcuts,
  isLoading,
}: {
  title: string;
  subtitle: string;
  stats: Stat[];
  shortcuts: Shortcut[];
  isLoading?: boolean;
}) {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 p-4 lg:p-8">
      <header>
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
      </header>

      <section
        aria-label="Summary"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        {stats.map(({ label, value, hint, icon: Icon }) => (
          <div key={label} className="rounded-xl border bg-card p-4">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium">{label}</span>
              <Icon className="size-4" />
            </div>
            {isLoading || value === undefined ? (
              <Skeleton className="mt-3 h-7 w-16" />
            ) : (
              <p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p>
            )}
            {hint && (
              <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
            )}
          </div>
        ))}
      </section>

      <section aria-labelledby="shortcuts">
        <h2 id="shortcuts" className="mb-3 text-sm font-medium text-muted-foreground">
          Go to
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shortcuts.map(({ href, title, description, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "group flex items-start gap-3 rounded-xl border bg-card p-4 outline-none",
                "transition-[border-color,box-shadow,transform] duration-150 ease-snappy",
                "hover:border-foreground/20 hover:shadow-sm active:scale-[0.98] motion-reduce:active:scale-100",
                "focus-visible:ring-[3px] focus-visible:ring-ring/50"
              )}
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                <Icon className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2 text-sm font-medium">
                  {title}
                  <ArrowUpRight className="size-4 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  {description}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
