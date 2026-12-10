import { ImageResponse } from "next/og";
import { site } from "@/content/content";

export const alt = `${site.name}: ${site.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Share image in the home page's style: dark stage, gradient heading, glow. */
export default function OgImage() {
  const first = site.name.split(" ")[0];
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 72px",
          background:
            "radial-gradient(circle at 50% 58%, rgba(147,197,253,.16) 0%, rgba(168,85,247,.10) 30%, #0C0C0C 62%)",
          backgroundColor: "#0C0C0C",
          color: "#D7E2EA",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", fontSize: 22, letterSpacing: 4, textTransform: "uppercase", color: "rgba(215,226,234,.6)" }}>
          <div style={{ width: 10, height: 10, borderRadius: 10, background: "#B600A8", marginRight: 14 }} />
          Seeking Summer 2027 SWE internships
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            fontSize: 176,
            fontWeight: 900,
            letterSpacing: -6,
            textTransform: "uppercase",
            lineHeight: 1,
            backgroundImage: "linear-gradient(180deg, #646973 0%, #BBCCD7 100%)",
            backgroundClip: "text",
            color: "transparent",
          }}
        >
          {`Hi, i'm ${first}`}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", fontSize: 26, textTransform: "uppercase", letterSpacing: 1 }}>
          <span>{site.role}</span>
          <span
            style={{
              display: "flex",
              padding: "14px 34px",
              borderRadius: 999,
              border: "2px solid #fff",
              color: "#fff",
              fontSize: 22,
              letterSpacing: 3,
              background: "linear-gradient(123deg, #18011F 7%, #B600A8 37%, #7621B0 72%, #BE4C00 100%)",
            }}
          >
            esthertran.dev
          </span>
        </div>
      </div>
    ),
    size,
  );
}
