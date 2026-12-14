/**
 * Deterministic synthetic retinal fundus placeholder visuals (SVG data URIs).
 *
 * Compliance note:
 * - Zero external patient images.
 * - Purely procedural geometric SVG placeholders for academic UI development & testing.
 * - Never presented as real patient photography or real PyTorch Grad-CAM output.
 */

function toSvgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

export interface SyntheticAssetSet {
  originalUrl: string;
  gradcamHeatmapUrl: string;
  gradcamOverlayUrl: string;
}

function buildFundusCore(variant: "clear" | "moderate" | "uncertain"): string {
  const accentGlow =
    variant === "clear"
      ? "#c96a38"
      : variant === "moderate"
        ? "#b8552c"
        : "#aa5c34";

  const secondarySpot =
    variant === "moderate"
      ? `<circle cx="176" cy="186" r="6" fill="#5e1f14" fill-opacity="0.55" />
         <circle cx="192" cy="174" r="4" fill="#d9a15b" fill-opacity="0.45" />
         <circle cx="246" cy="236" r="5" fill="#632216" fill-opacity="0.5" />`
      : variant === "uncertain"
        ? `<circle cx="215" cy="195" r="7" fill="#6b2919" fill-opacity="0.4" />
           <circle cx="242" cy="168" r="5" fill="#d19d5a" fill-opacity="0.35" />`
        : "";

  return `
    <defs>
      <radialGradient id="fundusBase_${variant}" cx="48%" cy="50%" r="48%">
        <stop offset="0%" stop-color="${accentGlow}" />
        <stop offset="52%" stop-color="#8b3a1d" />
        <stop offset="84%" stop-color="#4e1d0f" />
        <stop offset="100%" stop-color="#190805" />
      </radialGradient>
      <radialGradient id="opticDisc_${variant}" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#f5d999" stop-opacity="0.95" />
        <stop offset="65%" stop-color="#e2a85f" stop-opacity="0.72" />
        <stop offset="100%" stop-color="#c96a38" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="macula_${variant}" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#3d140a" stop-opacity="0.65" />
        <stop offset="100%" stop-color="#8b3a1d" stop-opacity="0" />
      </radialGradient>
      <clipPath id="apertureClip_${variant}">
        <circle cx="200" cy="200" r="168" />
      </clipPath>
    </defs>
    <rect width="400" height="400" fill="#090c10" />
    <g clip-path="url(#apertureClip_${variant})">
      <circle cx="200" cy="200" r="170" fill="url(#fundusBase_${variant})" />
      <!-- Synthetic optic disc -->
      <ellipse cx="274" cy="196" rx="34" ry="38" fill="url(#opticDisc_${variant})" />
      <!-- Synthetic macular shadow -->
      <circle cx="172" cy="204" r="42" fill="url(#macula_${variant})" />
      <!-- Stylized procedural vascular arcs -->
      <g fill="none" stroke="#47130b" stroke-linecap="round" stroke-opacity="0.68">
        <path d="M272 194 C244 148, 194 114, 118 118" stroke-width="5.2" />
        <path d="M270 198 C240 248, 188 282, 114 276" stroke-width="5.2" />
        <path d="M275 190 C295 144, 326 116, 362 110" stroke-width="3.6" />
        <path d="M276 202 C298 244, 328 274, 360 286" stroke-width="3.6" />
        <path d="M222 142 C196 146, 168 158, 134 152" stroke-width="2.5" />
        <path d="M214 252 C188 246, 162 238, 128 248" stroke-width="2.4" />
        <path d="M244 166 C220 174, 200 180, 182 184" stroke-width="1.8" />
        <path d="M244 226 C218 220, 198 218, 182 216" stroke-width="1.8" />
      </g>
      ${secondarySpot}
    </g>
    <circle cx="200" cy="200" r="168" fill="none" stroke="#2c3a47" stroke-width="2" />
  `;
}

function buildHeatmapLayer(cx: number, cy: number, rx: number, ry: number, secondaryCx: number, secondaryCy: number): string {
  return `
    <defs>
      <radialGradient id="camHot" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#ff3b30" stop-opacity="0.88" />
        <stop offset="32%" stop-color="#ff9f1c" stop-opacity="0.72" />
        <stop offset="62%" stop-color="#2ec4b6" stop-opacity="0.42" />
        <stop offset="100%" stop-color="#1d3557" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="camWarm" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#ffb703" stop-opacity="0.62" />
        <stop offset="50%" stop-color="#38a3a5" stop-opacity="0.32" />
        <stop offset="100%" stop-color="#1d3557" stop-opacity="0" />
      </radialGradient>
      <clipPath id="camClip">
        <circle cx="200" cy="200" r="168" />
      </clipPath>
    </defs>
    <g clip-path="url(#camClip)">
      <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#camHot)" />
      <circle cx="${secondaryCx}" cy="${secondaryCy}" r="66" fill="url(#camWarm)" />
    </g>
  `;
}

function createSyntheticAssetSet(
  variant: "clear" | "moderate" | "uncertain",
  cam: { cx: number; cy: number; rx: number; ry: number; secondaryCx: number; secondaryCy: number },
): SyntheticAssetSet {
  const fundus = buildFundusCore(variant);
  const heatLayer = buildHeatmapLayer(
    cam.cx,
    cam.cy,
    cam.rx,
    cam.ry,
    cam.secondaryCx,
    cam.secondaryCy,
  );

  const originalSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" role="img" aria-label="Synthetic Retinal Fundus Placeholder">
    ${fundus}
    <text x="200" y="388" text-anchor="middle" fill="#8ea3b5" font-family="system-ui, sans-serif" font-size="11">SYNTHETIC RETINAL PLACEHOLDER · DEMO ONLY</text>
  </svg>`;

  const heatmapSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" role="img" aria-label="Synthetic Grad-CAM Heatmap">
    <rect width="400" height="400" fill="#0d1729" />
    <circle cx="200" cy="200" r="168" fill="#132544" stroke="#2c3a47" stroke-width="2" />
    ${heatLayer}
    <text x="200" y="388" text-anchor="middle" fill="#8ea3b5" font-family="system-ui, sans-serif" font-size="11">SIMULATED GRAD-CAM HEATMAP · DEMO ONLY</text>
  </svg>`;

  const overlaySvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" role="img" aria-label="Synthetic Grad-CAM Overlay">
    ${fundus}
    ${heatLayer}
    <text x="200" y="388" text-anchor="middle" fill="#9fb6c9" font-family="system-ui, sans-serif" font-size="11">SIMULATED GRAD-CAM OVERLAY · DEMO ONLY</text>
  </svg>`;

  return {
    originalUrl: toSvgDataUri(originalSvg),
    gradcamHeatmapUrl: toSvgDataUri(heatmapSvg),
    gradcamOverlayUrl: toSvgDataUri(overlaySvg),
  };
}

export const SYNTHETIC_ASSETS = {
  clear: createSyntheticAssetSet("clear", {
    cx: 262,
    cy: 196,
    rx: 76,
    ry: 72,
    secondaryCx: 175,
    secondaryCy: 204,
  }),
  moderate: createSyntheticAssetSet("moderate", {
    cx: 186,
    cy: 182,
    rx: 88,
    ry: 78,
    secondaryCx: 244,
    secondaryCy: 232,
  }),
  uncertain: createSyntheticAssetSet("uncertain", {
    cx: 218,
    cy: 194,
    rx: 102,
    ry: 92,
    secondaryCx: 158,
    secondaryCy: 224,
  }),
} as const;
