/** The logo for generated images (favicon, Apple touch icon): gradient "C" with two eyes on paper. */
export function BrandMark({ size }: { size: number }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#efece6",
        borderRadius: size * 0.22,
      }}
    >
      <svg width={size * 0.8} height={size * 0.8} viewBox="0 0 27 27">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ff8a3d" />
            <stop offset="1" stopColor="#ff3d8b" />
          </linearGradient>
        </defs>
        <path
          d="M24.6 9V7.4A5.4 5.4 0 0 0 19.2 2H7.8A5.4 5.4 0 0 0 2.4 7.4v12.2A5.4 5.4 0 0 0 7.8 25h11.4a5.4 5.4 0 0 0 5.4-5.4V18"
          fill="none"
          stroke="url(#g)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="10.2" cy="13.6" r="2" fill="#141414" />
        <circle cx="16.4" cy="13.6" r="2" fill="#141414" />
      </svg>
    </div>
  );
}
