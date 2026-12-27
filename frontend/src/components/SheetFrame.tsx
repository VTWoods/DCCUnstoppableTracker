import type { ReactNode } from "react";

interface SheetFrameProps {
  title: string;
  subtitle?: string;
  sideBadge?: string;
  children: ReactNode;
  className?: string;
}

/**
 * Replicates the chamfered/notched geometric corner frame from the official
 * Campaign Sheet (Side A & Side B).
 */
export function SheetFrame({
  title,
  subtitle,
  sideBadge,
  children,
  className = "",
}: SheetFrameProps) {
  return (
    <section
      className={`dcc-sheet-card relative mx-auto w-full max-w-[960px] rounded-sm p-3 sm:p-6 md:p-7 ${className}`}
    >
      {/* Chamfered decorative corner brackets matching the paper border */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1.5 left-1.5 h-5 w-5 border-t-2 border-l-2"
        style={{ borderColor: "var(--border-sheet-inner)" }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1.5 right-1.5 h-5 w-5 border-t-2 border-r-2"
        style={{ borderColor: "var(--border-sheet-inner)" }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1.5 left-1.5 h-5 w-5 border-b-2 border-l-2"
        style={{ borderColor: "var(--border-sheet-inner)" }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-1.5 bottom-1.5 h-5 w-5 border-r-2 border-b-2"
        style={{ borderColor: "var(--border-sheet-inner)" }}
      />

      {/* Inner subtle border frame */}
      <div
        className="relative border p-3 sm:p-5"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <header className="mb-4 text-center">
          {sideBadge && (
            <div className="no-print mb-1 flex items-center justify-center gap-2">
              <span
                className="inline-block h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: "var(--accent-crimson)" }}
              />
              <span
                className="text-[10px] font-semibold tracking-[0.22em] uppercase"
                style={{ color: "var(--text-muted)" }}
              >
                {sideBadge}
              </span>
              <span
                className="inline-block h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: "var(--accent-crimson)" }}
              />
            </div>
          )}
          <h2 className="font-sheet-title text-2xl font-black tracking-wider uppercase sm:text-3xl">
            {title}
          </h2>
          {subtitle && (
            <p
              className="mx-auto mt-1 max-w-2xl text-xs leading-snug sm:text-[13px]"
              style={{ color: "var(--text-secondary)" }}
            >
              {subtitle}
            </p>
          )}
        </header>

        {children}
      </div>
    </section>
  );
}
