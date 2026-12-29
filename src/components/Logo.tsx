import icon from "@/app/icon.svg";

/** The ticket mark with the name beside it. The words take the colour around them. */
export function Logo({ className = "", words = "" }: { className?: string; words?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display leading-none font-extrabold tracking-[-0.02em] whitespace-nowrap ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={icon.src} alt="" width={64} height={64} className="size-[1.9em]" />
      <span className={words}>Save the Date</span>
    </span>
  );
}
