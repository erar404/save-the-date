/** Formatted text kept as plain data, never as HTML, so nothing typed or pasted can run on a guest's page. Pure. */

import { FONTS, type Font } from "./themes.ts";

export const MAX_TEXT = 3000;
const MAX_BLOCKS = 80;
const MAX_RUNS = 400;

export const BLOCK_KINDS = { p: "Paragraph", h: "Heading", quote: "Quote", ul: "Bulleted list", ol: "Numbered list" } as const;
export const SIZES = { s: "Small", m: "Normal", l: "Large", xl: "Extra large" } as const;
export const ALIGNS = ["left", "center", "right"] as const;

export type Run = { t: string; b?: true; i?: true; u?: true; s?: true; c?: string; href?: string };
export type Block = {
  kind: keyof typeof BLOCK_KINDS;
  align?: (typeof ALIGNS)[number];
  size?: keyof typeof SIZES;
  font?: Font;
  runs: Run[];
};

/** Web and email addresses only; anything else, such as "javascript:", is refused. */
export function safeLink(value: unknown) {
  if (typeof value !== "string" || value.length > 500) return null;
  try {
    const url = new URL(value);
    return ["https:", "http:", "mailto:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

export const textLength = (blocks: Block[]) => blocks.reduce((sum, b) => sum + b.runs.reduce((n, r) => n + r.t.length, 0), 0);

/** Older sections stored one plain string; a blank line started a paragraph. */
const fromPlain = (text: string): Block[] =>
  text.slice(0, MAX_TEXT).split(/\n{2,}/).filter((p) => p.trim()).map((t) => ({ kind: "p", runs: [{ t }] }));

/** Reads stored or submitted text, keeping only what is known and allowed. */
export function parseBlocks(raw: unknown): Block[] {
  if (typeof raw === "string") return fromPlain(raw);
  if (!Array.isArray(raw)) return [];
  let room = MAX_TEXT;
  let runsLeft = MAX_RUNS;
  return raw.slice(0, MAX_BLOCKS).flatMap((item): Block[] => {
    const b = (item ?? {}) as Record<string, unknown>;
    if (!Array.isArray(b.runs)) return [];
    const runs = b.runs.flatMap((value): Run[] => {
      const r = (value ?? {}) as Record<string, unknown>;
      if (typeof r.t !== "string" || !r.t || room <= 0 || runsLeft <= 0) return [];
      const t = r.t.slice(0, room);
      room -= t.length;
      runsLeft--;
      const href = safeLink(r.href);
      return [{
        t,
        ...(r.b === true && { b: true as const }),
        ...(r.i === true && { i: true as const }),
        ...(r.u === true && { u: true as const }),
        ...(r.s === true && { s: true as const }),
        ...(typeof r.c === "string" && /^#[0-9a-f]{6}$/.test(r.c) && { c: r.c }),
        ...(href && { href }),
      }];
    });
    if (runs.length === 0) return [];
    return [{
      kind: Object.hasOwn(BLOCK_KINDS, String(b.kind)) ? (b.kind as Block["kind"]) : "p",
      ...(ALIGNS.includes(b.align as never) && { align: b.align as Block["align"] }),
      ...(Object.hasOwn(SIZES, String(b.size)) && b.size !== "m" && { size: b.size as Block["size"] }),
      ...(Object.hasOwn(FONTS, String(b.font)) && { font: b.font as Font }),
      runs,
    }];
  });
}
