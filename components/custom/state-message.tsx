import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/** Consistent empty / error / info state: icon, title, one line, optional action. */
export function StateMessage({
  icon: Icon,
  title,
  description,
  action,
  tone = "neutral",
  className,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  tone?: "neutral" | "error";
  className?: string;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : undefined}
      className={cn(
        "flex flex-col items-center justify-center gap-2 px-6 py-16 text-center",
        className
      )}
    >
      <span
        className={cn(
          "mb-2 flex size-12 items-center justify-center rounded-full",
          tone === "error"
            ? "bg-red-50 text-red-600"
            : "bg-muted text-muted-foreground"
        )}
      >
        <Icon className="size-6" />
      </span>
      <h2 className="text-lg font-semibold">{title}</h2>
      {description && (
        <p className="max-w-sm text-sm text-muted-foreground">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
