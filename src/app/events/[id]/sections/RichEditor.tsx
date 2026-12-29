"use client";

import { useRef, useState } from "react";
import { BLOCK_KINDS, MAX_TEXT, safeLink, SIZES, textLength, type Block } from "@/lib/richtext";
import { FONTS } from "@/lib/themes";
import { toBlocks, toHtml } from "./richtext-dom";

const STYLES = [["bold", "Bold", "B", "font-extrabold"], ["italic", "Italic", "I", "italic"], ["underline", "Underline", "U", "underline"], ["strikeThrough", "Strikethrough", "S", "line-through"]] as const;
const ALIGNMENT = [["justifyLeft", "Align left", "M3 6h18M3 12h12M3 18h16"], ["justifyCenter", "Centre", "M3 6h18M6 12h12M4 18h16"], ["justifyRight", "Align right", "M3 6h18M9 12h12M5 18h16"]] as const;
const TAGS = { p: "p", h: "h3", quote: "blockquote" } as const;

/** A small formatter. What it saves is read back into plain blocks, so no markup is ever stored. */
export function RichEditor({ initial, name, onChange }: { initial: Block[]; name: string; onChange: (blocks: Block[]) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const picked = useRef<Range | null>(null);
  const [start] = useState(() => ({ __html: toHtml(initial) }));
  const [value, setValue] = useState(initial);
  const [link, setLink] = useState<string | null>(null);

  const read = () => {
    const next = toBlocks(box.current!);
    setValue(next);
    onChange(next);
  };
  /** Remembered so that choosing from a list or a colour well doesn't lose the selected words. */
  const remember = () => {
    const selection = getSelection();
    if (selection?.rangeCount && box.current!.contains(selection.anchorNode)) picked.current = selection.getRangeAt(0).cloneRange();
  };
  const restore = () => {
    box.current!.focus();
    if (!picked.current) return;
    const selection = getSelection()!;
    selection.removeAllRanges();
    selection.addRange(picked.current);
  };
  // Deprecated on paper, but still the one editing command every browser carries out.
  const run = (command: string, argument?: string) => {
    restore();
    document.execCommand("styleWithCSS", false, "false");
    document.execCommand(command, false, argument);
    remember();
    read();
  };

  /** Size and lettering belong to whole paragraphs, so they are marked on each one that is selected. */
  const mark = (key: "size" | "font", choice: string) => {
    restore();
    const root = box.current!;
    const selection = getSelection()!;
    if (!root.querySelector("p,h3,blockquote,li,div")) document.execCommand("formatBlock", false, "p");
    const touched = Array.from(root.querySelectorAll<HTMLElement>("p,h3,blockquote,li,div")).filter((el) => selection.containsNode(el, true));
    for (const el of touched) {
      if (choice) el.dataset[key] = choice;
      else delete el.dataset[key];
    }
    remember();
    read();
  };

  const addLink = () => {
    const typed = (link ?? "").trim();
    const href = safeLink(/^[a-z]+:/i.test(typed) ? typed : typed.includes("@") ? `mailto:${typed}` : `https://${typed}`);
    if (!typed || !href) return;
    run("createLink", href);
    setLink(null);
  };

  const used = textLength(value);
  const keep = (e: React.MouseEvent) => e.preventDefault();

  return (
    <div className="grid gap-2">
      <span aria-hidden className="text-[0.9375rem] font-bold">Text</span>
      <div role="toolbar" aria-label="Formatting" className="flex flex-wrap items-center gap-2 rounded-md bg-mist p-2">
        <select aria-label="Paragraph style" className="tool w-40" value="" onChange={(e) => {
          const kind = e.target.value as keyof typeof BLOCK_KINDS;
          if (kind === "ul") run("insertUnorderedList");
          else if (kind === "ol") run("insertOrderedList");
          else run("formatBlock", TAGS[kind]);
        }}>
          <option value="" disabled>Style</option>
          {Object.entries(BLOCK_KINDS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
        <select aria-label="Text size" className="tool w-32" value="" onChange={(e) => mark("size", e.target.value === "m" ? "" : e.target.value)}>
          <option value="" disabled>Size</option>
          {Object.entries(SIZES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
        <select aria-label="Lettering of the text" className="tool w-40" value="" onChange={(e) => mark("font", e.target.value === "body" ? "" : e.target.value)}>
          <option value="" disabled>Lettering</option>
          <option value="body">Easy reading</option>
          {Object.entries(FONTS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
        {STYLES.map(([command, label, letter, look]) => (
          <button key={command} type="button" className={`tool w-11 ${look}`} aria-label={label} title={label} onMouseDown={keep} onClick={() => run(command)}>
            {letter}
          </button>
        ))}
        {ALIGNMENT.map(([command, label, path]) => (
          <button key={command} type="button" className="tool grid w-11 place-items-center" aria-label={label} title={label} onMouseDown={keep} onClick={() => run(command)}>
            <svg aria-hidden viewBox="0 0 24 24" className="size-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d={path} /></svg>
          </button>
        ))}
        <label className="tool flex items-center gap-2 px-3">
          Colour
          <input type="color" className="h-11 w-11 cursor-pointer" defaultValue="#c2331f" onChange={(e) => run("foreColor", e.target.value)} />
        </label>
        <button type="button" className="tool px-3" aria-expanded={link !== null} onMouseDown={keep} onClick={() => setLink(link === null ? "" : null)}>Link</button>
        <button type="button" className="tool px-3" onMouseDown={keep} onClick={() => run("removeFormat")}>Clear style</button>
      </div>
      {link !== null && (
        <div className="flex flex-wrap items-end gap-2">
          <label className="field min-w-0 flex-1">
            Web or email address for the selected words
            <input className="input" value={link} autoFocus onChange={(e) => setLink(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addLink(); } }} />
          </label>
          <button type="button" className="btn btn-secondary" onClick={addLink}>Add link</button>
        </div>
      )}
      <div
        ref={box}
        role="textbox"
        aria-multiline="true"
        aria-label="Text"
        contentEditable
        suppressContentEditableWarning
        className="input rich min-h-40 py-3"
        dangerouslySetInnerHTML={start}
        onInput={() => { remember(); read(); }}
        onKeyUp={remember}
        onMouseUp={remember}
        onBlur={remember}
        onPaste={(e) => {
          // Words only: styles carried over from other pages would fight the invitation's own.
          e.preventDefault();
          document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
        }}
        onDrop={(e) => e.preventDefault()}
      />
      <span className={used > MAX_TEXT ? "font-bold text-error" : "hint"}>{used} of {MAX_TEXT} characters</span>
      <input type="hidden" name={name} value={JSON.stringify(value)} />
    </div>
  );
}
