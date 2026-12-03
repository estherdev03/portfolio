import { ImageResponse } from "next/og";
import { site } from "@/content/content";

export const alt = `${site.name}: ${site.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const PAPER = "#efece6";
const INK = "#141414";
const LINE = "rgba(20,20,20,.09)";

/** A box outlined with a 4px gradient border and no fill (gradient layer + paper inset). */
function GradBox({ children, gradient }: { children: string; gradient: string }) {
  return (
    <div style={{ display: "flex", alignSelf: "flex-start", padding: 4, background: gradient, marginTop: 12 }}>
      <div style={{ display: "flex", background: PAPER, padding: "4px 22px 14px 16px", fontSize: 120, letterSpacing: -5, lineHeight: 1 }}>
        {children}
      </div>
    </div>
  );
}

/** Share image: paper, grid lines, the name in gradient boxes and the robot's face. */
export default function OgImage() {
  const [first, ...rest] = site.name.split(" ");
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: PAPER, color: INK, position: "relative" }}>
        {[204, 600, 996].map((x) => (
          <div key={x} style={{ position: "absolute", left: x, top: 0, bottom: 0, width: 1, background: LINE }} />
        ))}

        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 0 0 72px", width: 660 }}>
          <div style={{ display: "flex", fontSize: 22, letterSpacing: 2, textTransform: "uppercase" }}>
            <span style={{ color: "#ff5a5f", marginRight: 10 }}>Now:</span> Seeking Winter 2027 SWE internships
          </div>
          <div style={{ display: "flex", fontSize: 22, letterSpacing: 2, textTransform: "uppercase", marginTop: 40 }}>
            {site.role}
          </div>
          <GradBox gradient="linear-gradient(90deg,#ff8a3d,#ff3d8b)">{first}</GradBox>
          <GradBox gradient="linear-gradient(90deg,#ffb347,#ff8a3d 45%,#ff3d8b)">{rest.join(" ")}</GradBox>
          <div style={{ display: "flex", fontSize: 26, marginTop: 34, color: "rgba(20,20,20,.6)" }}>esthertran.dev</div>
        </div>

        {/* robot head */}
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center", paddingRight: 30 }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <div style={{ width: 64, height: 130, borderRadius: 36, background: "#ff6a10", marginRight: -22 }} />
            <div
              style={{
                width: 440,
                height: 340,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 150,
                background: "#fbfaf7",
                boxShadow: "0 30px 60px -20px rgba(20,20,20,.35)",
              }}
            >
              <div
                style={{
                  width: 300,
                  height: 210,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 70,
                  background: "#050506",
                  border: "6px solid #ff6a10",
                }}
              >
                <div style={{ width: 44, height: 62, borderRadius: 30, background: "#ff8f24", marginRight: 56 }} />
                <div style={{ width: 44, height: 62, borderRadius: 30, background: "#ff8f24" }} />
              </div>
            </div>
            <div style={{ width: 64, height: 130, borderRadius: 36, background: "#ff6a10", marginLeft: -22 }} />
          </div>
        </div>
      </div>
    ),
    size,
  );
}
