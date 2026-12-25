import { ImageResponse } from "next/og";
import { OG_IMAGE } from "@/lib/seo";

export const alt = OG_IMAGE.alt;
export const size = { width: OG_IMAGE.width, height: OG_IMAGE.height };
export const contentType = "image/png";

const spines = [
  { color: "#8C5B3F", height: 250, width: 58 },
  { color: "#4E6E52", height: 290, width: 52 },
  { color: "#A4523A", height: 220, width: 66 },
  { color: "#B39A6C", height: 270, width: 50 },
  { color: "#3F5F5A", height: 240, width: 60 },
];

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: "linear-gradient(135deg, #F7F3EC 0%, #EFE6D8 100%)",
          color: "#2B231E",
          padding: "64px 72px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            position: "absolute",
            right: "-120px",
            top: "-120px",
            width: "460px",
            height: "460px",
            borderRadius: "999px",
            background: "rgba(164, 82, 58, 0.10)",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: "-80px",
            bottom: "-140px",
            width: "360px",
            height: "360px",
            borderRadius: "999px",
            background: "rgba(196, 144, 63, 0.12)",
          }}
        />

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: "100%",
            height: "100%",
            position: "relative",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <div
              style={{
                width: "66px",
                height: "66px",
                borderRadius: "20px",
                background: "#A4523A",
                color: "#FFFDF9",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "34px",
                fontWeight: 700,
              }}
            >
              B
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "32px", fontWeight: 700, letterSpacing: "-0.02em" }}>
                BookShelf
              </span>
              <span style={{ fontSize: "20px", color: "#62574D" }}>
                Your reading life, beautifully gathered
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "48px",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", maxWidth: "720px" }}>
              <span
                style={{
                  fontSize: "60px",
                  lineHeight: 1.08,
                  fontWeight: 700,
                  letterSpacing: "-0.04em",
                }}
              >
                Make every book
              </span>
              <span
                style={{
                  fontSize: "60px",
                  lineHeight: 1.08,
                  fontWeight: 700,
                  letterSpacing: "-0.04em",
                  color: "#A4523A",
                }}
              >
                part of your story.
              </span>
              <span
                style={{
                  marginTop: "24px",
                  fontSize: "25px",
                  lineHeight: 1.4,
                  color: "#62574D",
                }}
              >
                Track, review, and discover books with BookShelf.
              </span>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "flex-end",
                gap: "10px",
                padding: "28px 26px 22px",
                borderRadius: "28px",
                background: "rgba(255, 253, 250, 0.72)",
                border: "1px solid #E4DDD2",
                boxShadow: "0 20px 50px rgba(43, 35, 30, 0.12)",
              }}
            >
              {spines.map((spine, index) => (
                <div
                  key={index}
                  style={{
                    width: `${spine.width}px`,
                    height: `${spine.height}px`,
                    borderRadius: "10px 10px 6px 6px",
                    background: spine.color,
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "center",
                    paddingTop: "16px",
                  }}
                >
                  <div
                    style={{
                      width: "18px",
                      height: "4px",
                      borderRadius: "4px",
                      background: "rgba(255,255,255,0.55)",
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            {["Reading diary", "Goals & stats", "Recommendations", "Share with friends"].map(
              (label) => (
                <span
                  key={label}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    padding: "11px 20px",
                    borderRadius: "999px",
                    background: "rgba(164, 82, 58, 0.10)",
                    color: "#A4523A",
                    fontSize: "20px",
                    fontWeight: 600,
                  }}
                >
                  {label}
                </span>
              ),
            )}
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
