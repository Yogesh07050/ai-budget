import { ImageResponse } from "next/og";

/**
 * Dynamic Open Graph images.
 *
 * Every calculator serialises its state to a URL, but a shared link is only
 * worth as much as its preview card. This renders the headline number as an
 * image, so a result pasted into Slack, X, or a PR shows "$4,200/mo" rather
 * than a generic text snippet.
 *
 * Rendered by Satori, which supports a flexbox subset of CSS only — no grid,
 * no external stylesheets, every style inline.
 */
export const runtime = "nodejs";

const WIDTH = 1200;
const HEIGHT = 630;

// Brand tokens, duplicated here because Satori cannot read CSS variables.
const ACCENT = "#4f46e5";
const FOREGROUND = "#0a0a0a";
const MUTED = "#6b6b6b";
const BORDER = "#e5e5e5";
const BACKGROUND = "#ffffff";
const ACCENT_SOFT = "#eef2ff";

/** Clamp untrusted query text so a crafted URL can't blow up the layout. */
function clamp(value: string | null, max: number): string {
  if (!value) return "";
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

export function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const title = clamp(searchParams.get("title"), 70) || "AI Budget";
  const subtitle = clamp(searchParams.get("subtitle"), 120);
  const value = clamp(searchParams.get("value"), 24);
  const label = clamp(searchParams.get("label"), 40);
  const badge = clamp(searchParams.get("badge"), 30);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: BACKGROUND,
          padding: 72,
          fontFamily: "sans-serif",
        }}
      >
        {/* Header: mark + wordmark */}
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <svg width="56" height="56" viewBox="0 0 32 32">
            <rect width="32" height="32" rx="8" fill={ACCENT} />
            <rect x="7" y="8.5" width="18" height="4" rx="2" fill="#ffffff" opacity="0.95" />
            <rect x="7" y="14" width="12.5" height="4" rx="2" fill="#ffffff" opacity="0.7" />
            <rect x="7" y="19.5" width="7" height="4" rx="2" fill="#ffffff" opacity="0.45" />
          </svg>
          <div style={{ display: "flex", fontSize: 32, fontWeight: 600, color: FOREGROUND }}>
            AI Budget
          </div>
          {badge && (
            <div
              style={{
                display: "flex",
                marginLeft: 12,
                padding: "6px 16px",
                borderRadius: 999,
                background: ACCENT_SOFT,
                color: ACCENT,
                fontSize: 22,
                fontWeight: 500,
              }}
            >
              {badge}
            </div>
          )}
        </div>

        {/* Body: the headline number is the point of the card. */}
        <div style={{ display: "flex", flexDirection: "column" }}>
          {value ? (
            <>
              {label && (
                <div
                  style={{
                    display: "flex",
                    fontSize: 26,
                    color: MUTED,
                    textTransform: "uppercase",
                    letterSpacing: 2,
                    marginBottom: 12,
                  }}
                >
                  {label}
                </div>
              )}
              <div
                style={{
                  display: "flex",
                  fontSize: value.length > 12 ? 96 : 128,
                  fontWeight: 700,
                  color: FOREGROUND,
                  lineHeight: 1.05,
                }}
              >
                {value}
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: 38,
                  color: FOREGROUND,
                  marginTop: 20,
                  fontWeight: 500,
                }}
              >
                {title}
              </div>
            </>
          ) : (
            <div
              style={{
                display: "flex",
                fontSize: title.length > 40 ? 64 : 76,
                fontWeight: 700,
                color: FOREGROUND,
                lineHeight: 1.15,
              }}
            >
              {title}
            </div>
          )}

          {subtitle && (
            <div
              style={{
                display: "flex",
                fontSize: 28,
                color: MUTED,
                marginTop: 20,
                lineHeight: 1.4,
              }}
            >
              {subtitle}
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: `2px solid ${BORDER}`,
            paddingTop: 28,
          }}
        >
          <div style={{ display: "flex", fontSize: 26, color: MUTED }}>
            Free AI cost calculators · no signup
          </div>
          <div style={{ display: "flex", fontSize: 26, color: ACCENT, fontWeight: 600 }}>
            aibudget.in
          </div>
        </div>
      </div>
    ),
    {
      width: WIDTH,
      height: HEIGHT,
      headers: {
        // Cards are immutable for a given query string, so let CDNs hold them.
        "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      },
    }
  );
}
