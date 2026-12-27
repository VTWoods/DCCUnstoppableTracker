import type { SVGProps } from "react";

/**
 * Replicates the hourglass-with-sand-waves Eliminate / Permanently Remove icon
 * printed in Row 1 of Campaign Sheet (Side B).
 */
export function EliminateIcon({
  className = "inline-block h-4 w-4 align-text-bottom",
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-label="Eliminate card"
      className={className}
      {...props}
    >
      {/* Solid hourglass silhouette matching Side B */}
      <path
        d="M5 2.5h14c.8 0 1.4.6 1.4 1.4 0 .6-.2 1.2-.5 1.8l-4.2 5.4c-.4.5-.4 1.3 0 1.8l4.2 5.4c.3.6.5 1.2.5 1.8 0 .8-.6 1.4-1.4 1.4H5c-.8 0-1.4-.6-1.4-1.4 0-.6.2-1.2.5-1.8l4.2-5.4c.4-.5.4-1.3 0-1.8L4.1 5.7c-.3-.6-.5-1.2-.5-1.8 0-.8.6-1.4 1.4-1.4Z"
        fill="currentColor"
      />
      {/* Top sand wave cutout */}
      <path
        d="M7.2 6.6c1.2-.9 2.4-.9 3.6 0s2.4.9 3.6 0c.8-.6 1.6-.8 2.4-.5"
        stroke="var(--bg-sheet)"
        strokeWidth="1.7"
        strokeLinecap="round"
        fill="none"
      />
      {/* Bottom sand wave cutout */}
      <path
        d="M7.2 17.5c1.2-.9 2.4-.9 3.6 0s2.4.9 3.6 0c.8-.6 1.6-.8 2.4-.5"
        stroke="var(--bg-sheet)"
        strokeWidth="1.7"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

/**
 * Replicates the beveled tapered Upgrade Cost badge outline
 * printed in Rows 5 & 6 of Campaign Sheet (Side B):
 * '"X" is equal to the [icon] cost of that upgrade.'
 */
export function UpgradeCostIcon({
  className = "inline-block h-4 w-4 align-text-bottom",
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-label="Upgrade cost"
      className={className}
      {...props}
    >
      <path
        d="M6.2 4.5h11.6L20.5 8c.3.4.3 1 0 1.4l-3.3 4.6-.9 4.5c-.1.6-.6 1-1.2 1H8.9c-.6 0-1.1-.4-1.2-1L6.8 14 3.5 9.4c-.3-.4-.3-1 0-1.4l2.7-3.5Z"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path
        d="M7.5 4.8l1.2 2.4h6.6l1.2-2.4"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.7"
      />
    </svg>
  );
}

/**
 * DCC System AI octagonal badge emblem for the app header & empty states.
 */
export function DccEmblem({
  className = "h-7 w-7",
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} {...props}>
      <polygon
        points="11,2 25,2 34,11 34,25 25,34 11,34 2,25 2,11"
        stroke="var(--accent-crimson)"
        strokeWidth="2.4"
        fill="var(--accent-crimson-soft)"
      />
      <polygon
        points="13,6 23,6 30,13 30,23 23,30 13,30 6,23 6,13"
        stroke="var(--accent-amber)"
        strokeWidth="1.2"
        opacity="0.75"
      />
      {/* Stylized descending stairs / floor chevron */}
      <path
        d="M11 13h5v4h4v4h5"
        stroke="var(--accent-amber)"
        strokeWidth="2.4"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <circle cx="24" cy="12" r="2.2" fill="var(--accent-crimson)" />
    </svg>
  );
}
