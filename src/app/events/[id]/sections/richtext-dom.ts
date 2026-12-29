/** Between the editable box and the stored blocks. Runs only in the browser. */

import { ALIGNS, type Block, type Run } from "@/lib/richtext";

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Our own markup from already-checked blocks, for the box to start with. */
export function toHtml(blocks: Block[]) {
  let list = "";
  let html = "";
  const close = () => { if (list) html += `</${list}>`; list = ""; };
  for (const b of blocks) {
    const inner = b.runs.map((r) => {
      let out = escape(r.t).replace(/\n/g, "<br>");
      if (r.b) out = `<b>${out}</b>`;
      if (r.i) out = `<i>${out}</i>`;
      if (r.u) out = `<u>${out}</u>`;
      if (r.s) out = `<s>${out}</s>`;
      if (r.c) out = `<font color="${r.c}">${out}</font>`;
      if (r.href) out = `<a href="${escape(r.href)}">${out}</a>`;
      return out;
    }).join("");
    const attrs = `${b.align ? ` style="text-align:${b.align}"` : ""}${b.size ? ` data-size="${b.size}"` : ""}${b.font ? ` data-font="${b.font}"` : ""}`;
    if (b.kind === "ul" || b.kind === "ol") {
      if (list !== b.kind) { close(); list = b.kind; html += `<${list}>`; }
      html += `<li${attrs}>${inner}</li>`;
    } else {
      close();
      const tag = b.kind === "h" ? "h3" : b.kind === "quote" ? "blockquote" : "p";
      html += `<${tag}${attrs}>${inner}</${tag}>`;
    }
  }
  close();
  return html;
}

const hex = (colour: string) => {
  if (/^#[0-9a-f]{6}$/i.test(colour)) return colour.toLowerCase();
  const parts = colour.match(/\d+/g);
  return parts && parts.length >= 3 ? `#${parts.slice(0, 3).map((n) => Number(n).toString(16).padStart(2, "0")).join("")}` : undefined;
};

type Marks = Omit<Run, "t">;
type Shape = Omit<Block, "runs">;

/** Reads whatever the browser made of the typing into plain blocks. Unknown tags keep only their text. */
export function toBlocks(root: HTMLElement): Block[] {
  const blocks: Block[] = [];
  let open: Block | null = null;
  const finish = () => {
    if (open) {
      // A trailing line break is only the browser holding an empty line open.
      const last = open.runs.at(-1);
      if (last) last.t = last.t.replace(/\n$/, "");
      open.runs = open.runs.filter((r) => r.t);
      if (open.runs.some((r) => r.t.trim())) blocks.push(open);
    }
    open = null;
  };

  const walk = (node: Node, shape: Shape, marks: Marks) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const t = (node.textContent ?? "").replace(/\u00a0/g, " ");
      if (t) (open ??= { ...shape, runs: [] }).runs.push({ t, ...marks });
      return;
    }
    if (!(node instanceof HTMLElement)) return;
    const tag = node.tagName;
    if (tag === "BR") {
      (open ??= { ...shape, runs: [] }).runs.push({ t: "\n", ...marks });
      return;
    }
    const next = { ...marks };
    const { style } = node;
    if (tag === "B" || tag === "STRONG" || Number(style.fontWeight) >= 600 || style.fontWeight === "bold") next.b = true;
    if (tag === "I" || tag === "EM" || style.fontStyle === "italic") next.i = true;
    if (tag === "U" || style.textDecoration.includes("underline")) next.u = true;
    if (tag === "S" || tag === "STRIKE" || style.textDecoration.includes("line-through")) next.s = true;
    const colour = hex(style.color || node.getAttribute("color") || "");
    if (colour) next.c = colour;
    if (tag === "A") next.href = node.getAttribute("href") ?? undefined;

    const block = /^(P|DIV|LI|H[1-6]|BLOCKQUOTE|UL|OL)$/.test(tag);
    const inner: Shape = { ...shape };
    const align = style.textAlign as Block["align"];
    if (ALIGNS.includes(align!)) inner.align = align;
    if (node.dataset.size) inner.size = node.dataset.size as Block["size"];
    if (node.dataset.font) inner.font = node.dataset.font as Block["font"];
    if (/^H/.test(tag)) inner.kind = "h";
    if (tag === "BLOCKQUOTE") inner.kind = "quote";
    if (tag === "UL") inner.kind = "ul";
    if (tag === "OL") inner.kind = "ol";
    if (block) finish();
    node.childNodes.forEach((child) => walk(child, inner, next));
    if (block) finish();
  };

  root.childNodes.forEach((child) => walk(child, { kind: "p" }, {}));
  finish();
  return blocks;
}
