import type { Block, Run } from "@/lib/richtext";
import { readable } from "@/lib/palette";

const SIZE = { s: "text-[0.9375rem]", m: "", l: "text-[1.375rem]", xl: "text-[1.875rem] leading-tight" };

function Piece({ run, on }: { run: Run; on: string }) {
  let node: React.ReactNode = run.t;
  if (run.b) node = <strong>{node}</strong>;
  if (run.i) node = <em>{node}</em>;
  if (run.u) node = <u>{node}</u>;
  if (run.s) node = <s>{node}</s>;
  // A chosen colour is darkened or lightened just enough to stay readable where it lands.
  if (run.c) node = <span style={{ color: readable(on, run.c) }}>{node}</span>;
  // The guest's address carries their code, so links never pass it on.
  return run.href ? <a href={run.href} target="_blank" rel="noreferrer" className="underline underline-offset-3">{node}</a> : node;
}

export function RichText({ blocks, on }: { blocks: Block[]; on: string }) {
  // Neighbouring list items belong to one list.
  const groups = blocks.reduce<Block[][]>((all, block) => {
    const last = all.at(-1);
    if (last && (block.kind === "ul" || block.kind === "ol") && last[0].kind === block.kind) last.push(block);
    else all.push([block]);
    return all;
  }, []);

  const props = (b: Block, extra = "") => ({
    "data-font": b.font,
    className: `${SIZE[b.size ?? "m"]} ${b.font ? "poster-type" : ""} ${extra} break-words whitespace-pre-line`,
    style: b.align ? { textAlign: b.align } : undefined,
  });
  const runs = (b: Block) => b.runs.map((run, i) => <Piece key={i} run={run} on={on} />);

  return (
    <div className="grid min-w-0 gap-3">
      {groups.map((group, g) => {
        const [first] = group;
        if (first.kind === "ul" || first.kind === "ol") {
          const List = first.kind;
          return (
            <List key={g} className={`grid list-inside gap-1 ${first.kind === "ul" ? "list-disc" : "list-decimal"}`}>
              {group.map((b, i) => <li key={i} {...props(b)}>{runs(b)}</li>)}
            </List>
          );
        }
        if (first.kind === "h") return <p key={g} {...props(first, first.size ? "font-display font-bold" : "font-display text-xl font-bold")}>{runs(first)}</p>;
        if (first.kind === "quote") return <blockquote key={g} {...props(first, "rounded-md border-2 border-current px-4 py-3 italic")}>{runs(first)}</blockquote>;
        return <p key={g} {...props(first)}>{runs(first)}</p>;
      })}
    </div>
  );
}
