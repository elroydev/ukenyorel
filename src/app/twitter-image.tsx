import { ImageResponse } from "next/og";

export const alt = "Stream Support — Donate to the stream";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#0d0905",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            fontSize: 28,
            color: "#bb0300",
            fontWeight: 700,
            letterSpacing: "0.2em",
            textTransform: "uppercase",
            marginBottom: 24,
          }}
        >
          Stream Support
        </div>
        <div
          style={{
            fontSize: 72,
            fontWeight: 800,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 8,
          }}
        >
          <div>Support the stream.</div>
          <div style={{ color: "#bb0300" }}>Leave your mark.</div>
        </div>
        <div
          style={{
            marginTop: 40,
            fontSize: 24,
            color: "#888888",
          }}
        >
          Goal: $25,000
        </div>
      </div>
    ),
    { ...size }
  );
}
