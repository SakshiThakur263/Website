export interface DemoArtSpec {
  bg1: string;
  bg2: string;
  accent: string;
  label: string;
  sublabel: string;
}

const DEMO_ART_MAP: Record<string, DemoArtSpec> = {
  "velvet-sheer-20-tights": {
    bg1: "#2B211E",
    bg2: "#44322D",
    accent: "#E8C5B8",
    label: "Velvet Sheer 20D",
    sublabel: "Italian-Knit Tights",
  },
  "french-lace-stay-ups": {
    bg1: "#3C1523",
    bg2: "#6D1D36",
    accent: "#F4D5DF",
    label: "Chantilly Lace",
    sublabel: "Silicone Stay-Ups",
  },
  "cashmere-ribbed-tights": {
    bg1: "#2A2421",
    bg2: "#4A3F3A",
    accent: "#E5D3C0",
    label: "Cashmere Blend",
    sublabel: "Winter Legwear",
  },
  "seamless-sculpt-shorts": {
    bg1: "#352623",
    bg2: "#523B36",
    accent: "#F1D4CA",
    label: "Sculpt Seamless",
    sublabel: "High-Waist Intimate",
  },
  "bridal-pearl-stockings": {
    bg1: "#45232E",
    bg2: "#6D1D36",
    accent: "#FAF0E6",
    label: "Bridal Pearl",
    sublabel: "Satin & Lace",
  },
  "merino-fleece-leggings": {
    bg1: "#1F1A18",
    bg2: "#3B302C",
    accent: "#DEC5B2",
    label: "Thermal Merino",
    sublabel: "Fleece Lined",
  },
  "modal-lace-camisole": {
    bg1: "#3B222A",
    bg2: "#5E2B3B",
    accent: "#F3D9E0",
    label: "Modal & Lace",
    sublabel: "Everyday Camisole",
  },
  "silk-touch-ankle-socks": {
    bg1: "#2E2522",
    bg2: "#4A3C37",
    accent: "#EAD8CC",
    label: "Silk Touch",
    sublabel: "3-Pair Gift Box",
  },
};

export function renderDemoArtSvg(slug: string): string {
  const spec = DEMO_ART_MAP[slug] ?? {
    bg1: "#2B211E",
    bg2: "#44322D",
    accent: "#E8C5B8",
    label: "Arihant Hosiery",
    sublabel: "Luxury Showcase",
  };

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 600" width="480" height="600">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${spec.bg1}"/>
      <stop offset="100%" stop-color="${spec.bg2}"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="42%" r="48%">
      <stop offset="0%" stop-color="${spec.accent}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="${spec.accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="480" height="600" fill="url(#bg)"/>
  <rect x="20" y="20" width="440" height="560" rx="18" fill="none" stroke="${spec.accent}" stroke-opacity="0.2" stroke-width="1.5"/>
  <circle cx="240" cy="245" r="170" fill="url(#glow)"/>
  <path d="M240 135 C270 185, 295 215, 240 285 C185 215, 210 185, 240 135 Z" fill="none" stroke="${spec.accent}" stroke-width="3" opacity="0.85"/>
  <path d="M240 165 C258 198, 274 220, 240 262 C206 220, 222 198, 240 165 Z" fill="${spec.accent}" opacity="0.18"/>
  <line x1="175" y1="320" x2="305" y2="320" stroke="${spec.accent}" stroke-opacity="0.35" stroke-width="1"/>
  <text x="240" y="455" text-anchor="middle" fill="#FAF6F2" font-family="Georgia, 'Times New Roman', serif" font-size="28" font-weight="600">${spec.label}</text>
  <text x="240" y="490" text-anchor="middle" fill="${spec.accent}" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="600" letter-spacing="3">${spec.sublabel.toUpperCase()}</text>
  <text x="240" y="545" text-anchor="middle" fill="${spec.accent}" opacity="0.55" font-family="system-ui, -apple-system, sans-serif" font-size="10" font-weight="600" letter-spacing="2.5">ARIHANT HOSIERY</text>
</svg>`;
}
