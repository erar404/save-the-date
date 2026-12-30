/**
 * Premade invitation themes. Pure data and drawing, so the page, the editor,
 * the email and the tests can all use it. The artwork is flat shapes only, so it prints the same
 * in the browser and when turned into a picture for email.
 */

import { parsePalette } from "./palette.ts";

export const OCCASIONS = {
  wedding: "Wedding",
  birthday: "Birthday",
  anniversary: "Anniversary",
  outing: "Outing",
  corporate: "Corporate event",
} as const;
export type Occasion = keyof typeof OCCASIONS;

/** How the name and date are composed on the page. */
export type Layout = "poster" | "center" | "frame" | "arch" | "band" | "ticket";

export const FONTS = {
  poster: "Gig poster",
  serif: "Storybook serif",
  tall: "Tall headline",
  round: "Soft and round",
  script: "Flowing script",
  didone: "Fine serif",
  deco: "Art deco",
  swash: "Party swash",
  slab: "Heavy slab",
  wide: "Wide modern",
} as const;
export type Font = keyof typeof FONTS;

/** For everything that isn't the name, date or venue. All stay readable in long paragraphs. */
export const TEXT_FONTS = {
  clear: "Clear sans",
  book: "Book serif",
  classic: "Classic serif",
  soft: "Soft rounded",
  slim: "Slim and elegant",
  typewriter: "Typewriter",
  hand: "Neat handwriting",
} as const;
export type TextFont = keyof typeof TEXT_FONTS;

/** Email clients can't load web fonts reliably, so each lettering has a close system stand-in. */
export const EMAIL_FONTS: Record<Font, string> = {
  poster: "'Trebuchet MS', Arial, sans-serif",
  serif: "Georgia, 'Times New Roman', serif",
  tall: "Impact, 'Arial Narrow', sans-serif",
  round: "'Trebuchet MS', Verdana, sans-serif",
  script: "'Segoe Script', 'Snell Roundhand', Georgia, cursive",
  didone: "Didot, 'Bodoni MT', Georgia, serif",
  deco: "'Palatino Linotype', Palatino, Georgia, serif",
  swash: "Georgia, serif",
  slab: "Rockwell, 'Courier New', Georgia, serif",
  wide: "Verdana, Geneva, sans-serif",
};

export type Theme = {
  occasion: Occasion;
  name: string;
  /** Background, text and ornament colours. Text on background meets 4.5:1. */
  bg: string;
  fg: string;
  accent: string;
  font: Font;
  layout: Layout;
  art: (fg: string, accent: string, bg: string) => string;
};

// ---- drawing helpers, on a 600 by 140 canvas ----

export const each = (n: number, draw: (i: number) => string) => Array.from({ length: n }, (_, i) => draw(i)).join("");
/** A repeatable scatter: the same numbers every time. */
const noise = (i: number, seed: number) => {
  const v = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
  return v - Math.floor(v);
};
export const dot = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
export const ring = (x: number, y: number, r: number, stroke: string, width = 3) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${stroke}" stroke-width="${width}"/>`;
export const line = (d: string, stroke: string, width = 3, extra = "") =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" ${extra}/>`;
export const shape = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`;
export const leaf = (x: number, y: number, angle: number, size: number, fill: string) =>
  `<ellipse cx="${x + size}" cy="${y}" rx="${size}" ry="${size * 0.45}" fill="${fill}" transform="rotate(${angle} ${x} ${y})"/>`;
export const flower = (x: number, y: number, r: number, petal: string, heart: string) =>
  each(5, (i) => {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    return dot(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), r * 0.72, petal);
  }) + dot(x, y, r * 0.55, heart);
export const star = (x: number, y: number, r: number, fill: string, points = 5, inner = 0.42) =>
  `<polygon fill="${fill}" points="${Array.from({ length: points * 2 }, (_, i) => {
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const d = i % 2 ? r * inner : r;
    return `${(x + Math.cos(a) * d).toFixed(1)},${(y + Math.sin(a) * d).toFixed(1)}`;
  }).join(" ")}"/>`;
export const heartPath = (x: number, y: number, s: number) =>
  `M${x} ${y + s * 0.9}C${x - s * 1.4} ${y} ${x - s} ${y - s} ${x} ${y - s * 0.3}C${x + s} ${y - s} ${x + s * 1.4} ${y} ${x} ${y + s * 0.9}Z`;

/** Wraps each shape so it can be animated, numbered by its place in the drawing. */
const frame = (body: string) => {
  const total = body.match(/\/>/g)?.length ?? 1;
  let n = 0;
  const pieces = body.replace(
    /<(circle|path|rect|ellipse|polygon)\b([^>]*)\/>/g,
    // pathLength lets a line be drawn on; dashed lines keep their real length.
    (_, tag, attrs) =>
      `<g class="p" style="--t:${(n++ / total).toFixed(3)}"><g class="i"><${tag}${attrs}${tag === "path" && !attrs.includes("dasharray") ? ' pathLength="1"' : ""}/></g></g>`,
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 140" width="1200" height="280" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${pieces}</svg>`;
};

// ---- the themes ----

export const THEMES: Record<string, Theme> = {
  "wedding-garden": {
    occasion: "wedding", name: "Garden vows", bg: "#eef1e6", fg: "#24452f", accent: "#c4675c", font: "script", layout: "arch",
    art: (fg, accent) =>
      line("M-10 80C60 20 120 130 200 75S340 20 410 75S540 130 610 55", fg, 3) +
      each(22, (i) => {
        const x = i * 28 + 8;
        const y = 75 + Math.sin(i * 0.85) * 34;
        return leaf(x, y, i % 2 ? -55 : 50, 13, fg);
      }) +
      each(5, (i) => flower(70 + i * 118, 70 + (i % 2 ? 22 : -18), 13, accent, fg)),
  },
  "wedding-midnight": {
    occasion: "wedding", name: "Midnight gold", bg: "#14213d", fg: "#f5efe0", accent: "#d4af5a", font: "deco", layout: "frame",
    art: (_, accent) =>
      each(5, (i) => {
        const x = 60 + i * 120;
        return (
          each(4, (r) => line(`M${x - 56 + r * 14} 138A${56 - r * 14} ${56 - r * 14} 0 0 1 ${x + 56 - r * 14} 138`, accent, 2)) +
          each(7, (k) => {
            const a = Math.PI + (Math.PI * (k + 1)) / 8;
            return line(`M${x + Math.cos(a) * 62} ${138 + Math.sin(a) * 62}L${x + Math.cos(a) * 100} ${138 + Math.sin(a) * 100}`, accent, 2);
          })
        );
      }) + line("M0 138H600", accent, 3),
  },
  "wedding-terracotta": {
    occasion: "wedding", name: "Terracotta sun", bg: "#a0432a", fg: "#fff4e8", accent: "#f2bd86", font: "didone", layout: "center",
    art: (fg, accent) =>
      dot(300, 72, 34, accent) +
      each(9, (i) => {
        if (i === 4) return line("M262 140V72a38 38 0 0 1 76 0V140", fg, 4);
        const x = 10 + i * 66;
        const h = 34 + Math.abs(4 - i) * 10;
        return i % 2 ? shape(`M${x} 140V${h + 26}a26 26 0 0 1 52 0V140Z`, accent) : line(`M${x} 140V${h + 26}a26 26 0 0 1 52 0V140`, fg, 3);
      }),
  },
  "wedding-blossom": {
    occasion: "wedding", name: "Cherry blossom", bg: "#f7dade", fg: "#57182f", accent: "#b4486a", font: "script", layout: "center",
    art: (fg, accent) =>
      line("M-10 14C110 50 180 0 290 40", fg, 4) +
      line("M610 6C520 60 440 10 330 58", fg, 4) +
      each(11, (i) => flower(20 + i * 56 + noise(i, 3) * 20, 24 + noise(i, 4) * 34, 8 + noise(i, 5) * 7, accent, fg)) +
      each(30, (i) => leaf(noise(i, 1) * 580, 70 + noise(i, 2) * 66, noise(i, 6) * 360, 6, accent)),
  },
  "wedding-rings": {
    occasion: "wedding", name: "Two rings", bg: "#d9ebe6", fg: "#11403d", accent: "#2f7f76", font: "deco", layout: "frame",
    art: (fg, accent) =>
      line("M0 70H150M450 70H600", fg, 2) +
      ring(272, 70, 46, fg, 7) +
      ring(328, 70, 46, accent, 7) +
      star(272, 16, 14, accent, 4, 0.3) +
      each(5, (i) => dot(24 + i * 30, 70, 5, accent) + dot(456 + i * 30, 70, 5, accent)),
  },

  "birthday-confetti": {
    occasion: "birthday", name: "Confetti pop", bg: "#fff0c2", fg: "#3a1450", accent: "#d93a45", font: "swash", layout: "poster",
    art: (fg, accent) =>
      each(90, (i) => {
        const x = noise(i, 1) * 600;
        const y = noise(i, 2) * 140;
        const colour = [fg, accent, "#0f8a8f", "#e58a00"][i % 4];
        if (i % 3 === 0) return dot(x, y, 5, colour);
        if (i % 3 === 1) return `<rect x="${x}" y="${y}" width="16" height="6" fill="${colour}" transform="rotate(${noise(i, 3) * 180} ${x} ${y})"/>`;
        return line(`M${x} ${y}q8 -10 16 0t16 0`, colour, 3);
      }),
  },
  "birthday-balloons": {
    occasion: "birthday", name: "Balloon lift", bg: "#2f3fc4", fg: "#f7f5fa", accent: "#ffb81f", font: "round", layout: "center",
    art: (fg, accent) =>
      each(10, (i) => {
        const x = 32 + i * 60;
        const y = 38 + noise(i, 7) * 30;
        const colour = [accent, fg, "#ff8fb1"][i % 3];
        return (
          line(`M${x} ${y + 30}q-12 22 0 40t0 40`, fg, 1.5) +
          `<ellipse cx="${x}" cy="${y}" rx="23" ry="29" fill="${colour}"/>` +
          shape(`M${x - 6} ${y + 34}L${x} ${y + 27}L${x + 6} ${y + 34}Z`, colour)
        );
      }),
  },
  "birthday-candles": {
    occasion: "birthday", name: "Make a wish", bg: "#3b1d4a", fg: "#fdeef6", accent: "#ff8fb1", font: "round", layout: "band",
    art: (fg, accent) =>
      each(11, (i) => {
        const x = 26 + i * 53;
        const top = 52 + (i % 3) * 12;
        return (
          `<rect x="${x}" y="${top}" width="16" height="${140 - top}" rx="3" fill="${i % 2 ? accent : fg}"/>` +
          each(4, (k) => line(`M${x} ${top + 14 + k * 20}l16 -9`, i % 2 ? fg : accent, 4)) +
          line(`M${x + 8} ${top}v-7`, fg, 2) +
          shape(`M${x + 8} ${top - 34}C${x + 24} ${top - 14} ${x + 14} ${top - 6} ${x + 8} ${top - 6}S${x - 8} ${top - 14} ${x + 8} ${top - 34}Z`, "#ffc54d")
        );
      }),
  },
  "birthday-disco": {
    occasion: "birthday", name: "Disco night", bg: "#120f2b", fg: "#eef0ff", accent: "#ff4fd8", font: "wide", layout: "poster",
    art: (fg, accent) =>
      line("M300 0V14", fg, 2) +
      each(7, (row) =>
        each(9, (col) => {
          const x = 244 + col * 13;
          const y = 16 + row * 16;
          const dx = x + 5 - 300;
          const dy = y + 6 - 68;
          if (dx * dx + dy * dy > 56 * 56) return "";
          return `<rect x="${x}" y="${y}" width="11" height="14" fill="${[fg, accent, "#4fd8ff"][(row * 2 + col) % 3]}"/>`;
        }),
      ) +
      each(18, (i) => {
        const x = noise(i, 8) * 210 + (i % 2 ? 380 : 10);
        return star(x, 10 + noise(i, 9) * 120, 6 + noise(i, 10) * 11, i % 3 ? fg : accent, 4, 0.2);
      }),
  },
  "birthday-cake": {
    occasion: "birthday", name: "Sprinkle cake", bg: "#ffc4d2", fg: "#3d1130", accent: "#0c6f79", font: "swash", layout: "arch",
    art: (fg, accent) =>
      shape(
        "M0 0H600V34" +
          each(12, (i) => {
            const drop = 46 + noise(i, 11) * 42;
            return `q-6 0 -12 0V${drop}a11 11 0 0 1 -22 0V34q-8 -6 -16 0`;
          }) +
          "Z",
        fg,
      ) +
      each(46, (i) => {
        const x = noise(i, 12) * 590;
        const y = 96 + noise(i, 13) * 40;
        return line(`M${x} ${y}l${noise(i, 14) * 12 - 6} 9`, [fg, accent, "#c2331f"][i % 3], 5);
      }),
  },

  "anniversary-silver": {
    occasion: "anniversary", name: "Silver years", bg: "#e4e6ea", fg: "#22283a", accent: "#6b748a", font: "didone", layout: "frame",
    art: (fg, accent) =>
      ring(300, 70, 52, fg, 2) + ring(300, 70, 42, accent, 6) + star(300, 70, 20, fg, 8, 0.45) +
      each(2, (side) => {
        const dir = side ? 1 : -1;
        return (
          line(`M${300 + dir * 66} 108Q${300 + dir * 170} 120 ${300 + dir * 250} 40`, fg, 2) +
          each(9, (i) => {
            const t = (i + 1) / 10;
            const x = 300 + dir * (66 * (1 - t) ** 2 + 170 * 2 * t * (1 - t) + 250 * t * t);
            const y = 108 * (1 - t) ** 2 + 120 * 2 * t * (1 - t) + 40 * t * t;
            return leaf(x, y, (side ? 0 : 180) + dir * -75, 11, accent) + leaf(x, y, (side ? 0 : 180) + dir * 15, 11, fg);
          })
        );
      }),
  },
  "anniversary-ruby": {
    occasion: "anniversary", name: "Ruby", bg: "#740e2a", fg: "#fdeef0", accent: "#eaa1ab", font: "didone", layout: "center",
    art: (fg, accent, bg) =>
      each(7, (i) => {
        const x = 48 + i * 84;
        const s = i === 3 ? 1.5 : i % 2 ? 0.75 : 1;
        const p = (dx: number, dy: number) => `${x + dx * s} ${70 + dy * s}`;
        return (
          shape(`M${p(-30, -12)}L${p(-16, -30)}H${x + 16 * s}L${p(30, -12)}L${p(0, 32)}Z`, i % 2 ? fg : accent) +
          line(`M${p(-30, -12)}H${x + 30 * s}M${p(-16, -30)}L${p(-8, -12)}L${p(0, 32)}L${p(8, -12)}L${p(16, -30)}`, bg, 2)
        );
      }) + each(12, (i) => star(noise(i, 15) * 600, i % 2 ? 14 : 126, 8, fg, 4, 0.2)),
  },
  "anniversary-golden": {
    occasion: "anniversary", name: "Golden hour", bg: "#f2c14e", fg: "#38220a", accent: "#8a460b", font: "deco", layout: "arch",
    art: (fg, accent) =>
      each(19, (i) => {
        const a = Math.PI + (Math.PI * i) / 18;
        const far = i % 2 ? 300 : 190;
        return line(`M${300 + Math.cos(a) * 82} ${140 + Math.sin(a) * 82}L${300 + Math.cos(a) * far} ${140 + Math.sin(a) * far}`, i % 2 ? accent : fg, i % 2 ? 5 : 3);
      }) + shape("M232 140a68 68 0 0 1 136 0Z", accent),
  },
  "anniversary-vinyl": {
    occasion: "anniversary", name: "Our song", bg: "#1f1a17", fg: "#f4e9dc", accent: "#e06a45", font: "slab", layout: "poster",
    art: (fg, accent, bg) =>
      each(5, (i) => {
        const x = 70 + i * 115;
        const y = i % 2 ? 84 : 58;
        return (
          dot(x, y, 64, bg) + ring(x, y, 63, fg, 2) + ring(x, y, 52, fg, 1) + ring(x, y, 42, fg, 1) + ring(x, y, 32, fg, 1) +
          dot(x, y, 21, i % 2 ? fg : accent) + dot(x, y, 3, bg)
        );
      }),
  },
  "anniversary-hearts": {
    occasion: "anniversary", name: "Two hearts", bg: "#a81c38", fg: "#fff3f0", accent: "#ffb7b7", font: "script", layout: "center",
    art: (fg, accent) =>
      line(heartPath(272, 68, 48), fg, 6) +
      line(heartPath(332, 76, 48), accent, 6) +
      each(5, (i) => shape(heartPath(24 + i * 38, 72 + (i % 2 ? 24 : -20), 9 + i * 2), i % 2 ? fg : accent)) +
      each(5, (i) => shape(heartPath(576 - i * 38, 72 + (i % 2 ? 24 : -20), 9 + i * 2), i % 2 ? fg : accent)),
  },

  "outing-beach": {
    occasion: "outing", name: "Beach day", bg: "#bfe2f7", fg: "#10324a", accent: "#e2711d", font: "swash", layout: "poster",
    art: (fg, accent) =>
      dot(500, 52, 34, accent) +
      each(10, (i) => {
        const a = (i / 10) * Math.PI * 2;
        return line(`M${500 + Math.cos(a) * 42} ${52 + Math.sin(a) * 42}L${500 + Math.cos(a) * 55} ${52 + Math.sin(a) * 55}`, accent, 4);
      }) +
      shape("M70 76Q120 16 176 66Q160 58 142 68Q126 56 108 70Q90 62 70 76Z", accent) +
      line("M121 46L146 126", fg, 4) +
      each(3, (row) => line(`M-20 ${100 + row * 16}${each(9, () => "q20 -16 40 0t40 0")}`, fg, 5 - row)),
  },
  "outing-camp": {
    occasion: "outing", name: "Campfire", bg: "#1d3b2f", fg: "#f3ecd8", accent: "#f2a541", font: "slab", layout: "band",
    art: (fg, accent, bg) =>
      dot(486, 34, 22, fg) + dot(497, 27, 20, bg) +
      each(14, (i) => dot(noise(i, 16) * 600, noise(i, 17) * 60, 1.8, fg)) +
      shape("M0 140L120 46L190 100L290 30L420 140Z", accent) +
      each(15, (i) => {
        const x = 14 + i * 42;
        const h = 34 + noise(i, 18) * 34;
        if (i > 6 && i < 9) return "";
        return shape(`M${x} ${140 - h}l18 ${h * 0.5}h-9l15 ${h * 0.5}h-48l15 -${h * 0.5}h-9Z`, fg);
      }) +
      shape("M338 134C318 110 340 100 338 84C352 96 348 104 356 108C362 102 362 94 360 90C378 108 374 128 356 134Z", accent),
  },
  "outing-picnic": {
    occasion: "outing", name: "Picnic", bg: "#f9f4ea", fg: "#861a12", accent: "#d13c30", font: "round", layout: "ticket",
    art: (_, accent) =>
      each(16, (i) => `<rect x="${i * 40}" y="0" width="20" height="140" fill="${accent}" opacity="0.45"/>`) +
      each(4, (i) => `<rect x="0" y="${i * 40}" width="600" height="20" fill="${accent}" opacity="0.45"/>`),
  },
  "outing-trail": {
    occasion: "outing", name: "Trail map", bg: "#e8ddc2", fg: "#3b3420", accent: "#4f6d2f", font: "tall", layout: "frame",
    art: (fg, accent) =>
      each(6, (i) => line(`M${-20} ${20 + i * 22}C90 ${-30 + i * 30} 170 ${90 + i * 12} 280 ${30 + i * 20}S470 ${-10 + i * 30} 620 ${40 + i * 18}`, accent, 1.8)) +
      line("M30 118C110 130 130 60 220 72S330 128 410 88S500 40 556 46", fg, 5, 'stroke-dasharray="2 14"') +
      dot(30, 118, 9, fg) +
      line("M544 34l24 24M568 34l-24 24", fg, 6),
  },
  "outing-road": {
    occasion: "outing", name: "Road trip", bg: "#e8682f", fg: "#1f0f06", accent: "#fff0d6", font: "tall", layout: "poster",
    art: (fg, accent) =>
      dot(300, 92, 56, accent) +
      shape("M0 140V96Q90 56 190 100T300 92Q420 60 600 104V140Z", fg) +
      shape("M290 90L310 90L420 140H180Z", accent) +
      line("M300 96V104M300 112V124M300 132V142", fg, 6) +
      each(3, (i) => line(`M${40 + i * 70} ${26 + (i % 2) * 18}q10 -10 20 0q10 -10 20 0`, fg, 3)),
  },

  "corporate-summit": {
    occasion: "corporate", name: "Summit", bg: "#0f2a43", fg: "#eef4fa", accent: "#4cc3ff", font: "wide", layout: "band",
    art: (fg, accent) =>
      each(15, (i) => {
        const h = 16 + i * 7 + noise(i, 19) * 14;
        return `<rect x="${8 + i * 40}" y="${140 - h}" width="24" height="${h}" fill="${accent}"/>`;
      }) +
      line("M8 112L128 92L208 98L328 56L408 62L588 8", fg, 4) +
      line("M560 8h28v28", fg, 4),
  },
  "corporate-boardroom": {
    occasion: "corporate", name: "Boardroom", bg: "#f3f3f0", fg: "#1a1d21", accent: "#0b6e4f", font: "poster", layout: "frame",
    art: (fg, accent) =>
      each(4, (row) =>
        each(17, (col) => {
          const x = 4 + col * 35;
          const y = 4 + row * 35;
          const v = noise(row * 17 + col, 20);
          if (v > 0.78) return `<rect x="${x}" y="${y}" width="31" height="31" fill="${accent}"/>`;
          if (v > 0.66) return `<rect x="${x}" y="${y}" width="31" height="31" fill="${fg}"/>`;
          return `<rect x="${x + 1}" y="${y + 1}" width="29" height="29" fill="none" stroke="${fg}" stroke-width="1" opacity="0.45"/>`;
        }),
      ),
  },
  "corporate-gala": {
    occasion: "corporate", name: "Awards night", bg: "#17131c", fg: "#f6ecd2", accent: "#d0a845", font: "deco", layout: "center",
    art: (fg, accent) =>
      star(300, 62, 38, accent) + star(226, 76, 17, fg) + star(374, 76, 17, fg) +
      each(2, (side) => {
        const dir = side ? 1 : -1;
        return (
          line(`M${300 + dir * 26} 126Q${300 + dir * 150} 132 ${300 + dir * 148} 24`, accent, 2) +
          each(8, (i) => {
            const t = (i + 1) / 9;
            const x = 300 + dir * (26 * (1 - t) ** 2 + 150 * 2 * t * (1 - t) + 148 * t * t);
            const y = 126 * (1 - t) ** 2 + 132 * 2 * t * (1 - t) + 24 * t * t;
            return leaf(x, y, (side ? 0 : 180) + dir * -40, 12, accent) + leaf(x, y, (side ? 0 : 180) + dir * -125, 12, accent);
          })
        );
      }) +
      line("M20 70H110M490 70H580", accent, 2),
  },
  "corporate-launch": {
    occasion: "corporate", name: "Product launch", bg: "#46189f", fg: "#f7f5fa", accent: "#b9ff45", font: "wide", layout: "poster",
    art: (fg, accent, bg) =>
      each(6, (i) => ring(470, 140, 34 + i * 30, i % 2 ? fg : accent, i % 2 ? 1.5 : 4)) +
      line("M30 132C190 128 340 104 452 36", accent, 6, 'stroke-dasharray="1 16"') +
      shape("M510 8C478 18 460 40 456 58L474 74C494 70 512 48 510 8Z", fg) +
      dot(490, 36, 7, bg) +
      shape("M456 58L436 58L450 40ZM474 74L474 96L492 80Z", accent),
  },
  "corporate-team": {
    occasion: "corporate", name: "Team day", bg: "#0b6b6a", fg: "#f3fffe", accent: "#ffd166", font: "tall", layout: "ticket",
    art: (fg, accent) =>
      each(9, (i) => {
        const x = 44 + i * 64;
        const y = i % 2 ? 84 : 56;
        return i % 3 === 0 ? dot(x, y, 44, accent) : ring(x, y, 42, i % 3 === 1 ? fg : accent, 7);
      }),
  },
};

// ---- the plain colour themes ----

export const INK_COLOURS = {
  marigold: { bg: "#ffb81f", fg: "#24122e" },
  cobalt: { bg: "#2f3fc4", fg: "#f7f5fa" },
  tomato: { bg: "#c2331f", fg: "#f7f5fa" },
  forest: { bg: "#1d5a43", fg: "#f7f5fa" },
  night: { bg: "#24122e", fg: "#f7f5fa" },
  blush: { bg: "#ffc4d2", fg: "#24122e" },
  sky: { bg: "#bfe2f7", fg: "#24122e" },
} as const;

type Chosen = { ink?: string | null; theme?: string | null; palette?: string | null };

export const themeOf = (event: Chosen): Theme | undefined =>
  event.theme && Object.hasOwn(THEMES, event.theme) ? THEMES[event.theme] : undefined;

const inkOf = (event: Chosen) =>
  event.ink && Object.hasOwn(INK_COLOURS, event.ink) ? (event.ink as keyof typeof INK_COLOURS) : "marigold";

/** Everything needed to draw an event's colours and artwork, for premade and plain themes alike. */
export function lookOf(event: Chosen) {
  const theme = themeOf(event);
  const chosen = parsePalette(event.palette);
  const art = theme ? event.theme! : "plain";
  const plain = INK_COLOURS[inkOf(event)];
  const { bg, fg, accent } = chosen ?? theme ?? { ...plain, accent: plain.fg };
  const drawing = theme ? theme.art(fg, accent, bg) : each(21, (i) => dot(i * 30, 70, 8, accent));
  // The id covers colours too, because the email picture is cached by it.
  const id = [theme ? art : inkOf(event), chosen && event.palette].filter(Boolean).join(":");
  return { id, art: frame(drawing), motif: art, bg, fg, accent, layout: theme?.layout ?? ("poster" as Layout) };
}

/** Attributes that colour an element and everything in it. */
export function colourProps(event: Chosen) {
  const theme = themeOf(event);
  const colours = parsePalette(event.palette) ?? theme;
  return {
    ...(!theme && { "data-ink": event.ink ?? "marigold" }),
    ...(colours && {
      style: { "--event-ink": colours.bg, "--event-text": colours.fg, "--event-accent": colours.accent } as Record<string, string>,
    }),
  };
}
