import { useId } from "react";

/** Rounded "C" outline in the orange → pink brand gradient, with two eyes. */
export function Logo() {
  const id = useId();
  return (
    <svg viewBox="0 0 27 27" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff8a3d" />
          <stop offset="1" stopColor="#ff3d8b" />
        </linearGradient>
      </defs>
      <path
        d="M24.6 9V7.4A5.4 5.4 0 0 0 19.2 2H7.8A5.4 5.4 0 0 0 2.4 7.4v12.2A5.4 5.4 0 0 0 7.8 25h11.4a5.4 5.4 0 0 0 5.4-5.4V18"
        fill="none"
        stroke={`url(#${id})`}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="10.2" cy="13.6" r="1.7" fill="#141414" />
      <circle cx="16.4" cy="13.6" r="1.7" fill="#141414" />
    </svg>
  );
}
