import { useId } from "react";
export function StripeArt({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg
      className={className}
      aria-hidden="true"
      viewBox="0 0 390 180"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern id={id} width="9" height="9" patternUnits="userSpaceOnUse">
          <path d="M0 9L9 0" stroke="#8199AA" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="390" height="180" fill="#E2EAF0" />
      <g transform="skewX(-34)">
        <rect x="48" width="29" height="180" fill={`url(#${id})`} />
        <rect x="93" width="44" height="180" fill="#A8BDCB" />
        <rect x="151" width="90" height="180" fill="#2E2D55" />
        <rect x="247" width="15" height="180" fill="#45447A" />
        <rect x="279" width="76" height="180" fill="#A8BDCB" />
        <rect x="374" width="50" height="180" fill={`url(#${id})`} />
        <rect x="442" width="42" height="180" fill="#2E2D55" />
      </g>
    </svg>
  );
}
