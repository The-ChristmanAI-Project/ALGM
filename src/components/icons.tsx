import type { ReactNode, SVGProps } from "react";

/**
 * ALGM's own icons, drawn here. Line drawings on a 24-unit square, stroked in
 * the current text color, so a class like `size-4 text-accent` sizes and colors
 * them the same way it does any text.
 */

export type IconProps = Omit<SVGProps<SVGSVGElement>, "children">;
export type Icon = (props: IconProps) => ReactNode;

function draw(body: ReactNode): Icon {
  return function DrawnIcon({ strokeWidth = 2, ...props }: IconProps) {
    return (
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        {...props}
      >
        {body}
      </svg>
    );
  };
}

/** Command: four panels on one board. */
export const GridIcon = draw(
  <>
    <rect x="4" y="4" width="7" height="7" rx="1.5" />
    <rect x="13" y="4" width="7" height="7" rx="1.5" />
    <rect x="4" y="13" width="7" height="7" rx="1.5" />
    <rect x="13" y="13" width="7" height="7" rx="1.5" />
  </>,
);

/** Advisor: a dial with its needle set. */
export const CompassIcon = draw(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 6.5 14 12 12 17.5 10 12Z" transform="rotate(40 12 12)" />
  </>,
);

/** Honesty: a shield. */
export const ShieldIcon = draw(
  <path d="M12 3 19.5 6v5.5c0 4.5-3 8-7.5 9.5-4.5-1.5-7.5-5-7.5-9.5V6Z" />,
);

/** Learn: an open book. */
export const BookIcon = draw(
  <>
    <path d="M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5Z" />
    <path d="M12 6.5V20" />
  </>,
);

/** Rules: a balance. */
export const ScaleIcon = draw(
  <>
    <path d="M12 4v16M8 20h8M5 7h14" />
    <path d="M5 7 2.5 13.5M5 7l2.5 6.5M2.5 13.5a2.5 1.5 0 0 0 5 0Z" />
    <path d="M19 7l-2.5 6.5M19 7l2.5 6.5M16.5 13.5a2.5 1.5 0 0 0 5 0Z" />
  </>,
);

/** Stack: three layers, one on another. */
export const LayersIcon = draw(
  <>
    <path d="M12 4 20 8.5 12 13 4 8.5Z" />
    <path d="M4 12.5 12 17l8-4.5" />
    <path d="M4 16.5 12 21l8-4.5" />
  </>,
);

/** Watch: a radar sweep with one contact on it. */
export const RadarIcon = draw(
  <>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="5" />
    <path d="M12 12 18.4 5.6" />
    <circle cx="14.2" cy="13.6" r="1" fill="currentColor" stroke="none" />
  </>,
);

/** More: three dots. */
export const MoreIcon = draw(
  <>
    <circle cx="6" cy="12" r="1.5" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
    <circle cx="18" cy="12" r="1.5" fill="currentColor" stroke="none" />
  </>,
);

/** Something went wrong: a warning triangle. */
export const WarningIcon = draw(
  <>
    <path d="M10.3 4.3 2.7 17.8A2 2 0 0 0 4.4 20.8h15.2a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0Z" />
    <path d="M12 9.5v4" />
    <circle cx="12" cy="17" r="1" fill="currentColor" stroke="none" />
  </>,
);

/** Close. */
export const CloseIcon = draw(<path d="M6 6l12 12M18 6 6 18" />);

/** Leads somewhere else in ALGM. */
export const ArrowUpRightIcon = draw(<path d="M7 17 17 7M9 7h8v8" />);
