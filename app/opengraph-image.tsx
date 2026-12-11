import { ImageResponse } from "next/og";

export const alt = "Evan Lei — a koi pond seen from above";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const TEXT = "Evan Lei hello, i'm CS at Columbia";

// Loads Gochi Hand from Google Fonts as TTF (the format the image renderer reads).
async function loadDoodleFont(): Promise<ArrayBuffer | null> {
  try {
    const css = await (
      await fetch(`https://fonts.googleapis.com/css2?family=Gochi+Hand&text=${encodeURIComponent(TEXT)}`)
    ).text();
    const url = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1];
    if (!url) return null;
    return await (await fetch(url)).arrayBuffer();
  } catch {
    return null;
  }
}

// The share card: a koi pond from above, with lily pads and a few koi.
export default async function OpengraphImage() {
  const font = await loadDoodleFont();
  const family = font ? "Gochi Hand" : "sans-serif";
  const koi = (x: number, y: number, r: number, body: string, spot: string) => (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <path d="M-60 0 L-84 -16 L-78 0 L-84 16 Z" fill="#fff6ea" opacity="0.6" />
      <path d="M-62 0 C-40 -22 24 -24 52 -6 C60 0 60 4 52 8 C24 24 -40 22 -62 0 Z" fill={body} />
      <ellipse cx="12" cy="-4" rx="20" ry="10" fill={spot} />
      <ellipse cx="-24" cy="4" rx="14" ry="8" fill={spot} />
    </g>
  );
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#6fb1ab" }}>
        <svg width="1200" height="630" viewBox="0 0 1200 630" style={{ position: "absolute", left: 0, top: 0 }}>
          <rect width="1200" height="630" fill="#78b8b0" />
          <ellipse cx="600" cy="320" rx="520" ry="300" fill="#4f9c9b" opacity="0.5" />
          <g fill="#03262a" opacity="0.18">
            <ellipse cx="300" cy="470" rx="70" ry="24" />
            <ellipse cx="930" cy="190" rx="70" ry="24" />
          </g>
          {koi(280, 450, -18, "#f7f1e6", "#e2551f")}
          {koi(910, 170, 160, "#f2a23a", "#f8c25a")}
          {koi(1010, 500, 200, "#f6f2ea", "#e65a24")}
          <circle cx="120" cy="120" r="62" fill="#5f9a45" />
          <circle cx="210" cy="190" r="38" fill="#6ea653" />
          <circle cx="1090" cy="330" r="54" fill="#5f9a45" />
          <circle cx="110" cy="540" r="46" fill="#6ea653" />
          <circle cx="128" cy="112" r="20" fill="#f3aabe" />
          <circle cx="128" cy="112" r="7" fill="#f1d36b" />
        </svg>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%", marginTop: 90, fontFamily: family, color: "#ffffff" }}>
          <div style={{ fontSize: 44, color: "#effaf7" }}>hello, i&apos;m</div>
          <div style={{ fontSize: 170, lineHeight: 1 }}>Evan Lei</div>
          <div style={{ fontSize: 40, color: "#effaf7", marginTop: 8 }}>CS at Columbia</div>
        </div>
      </div>
    ),
    { ...size, fonts: font ? [{ name: "Gochi Hand", data: font, style: "normal", weight: 400 }] : undefined },
  );
}
