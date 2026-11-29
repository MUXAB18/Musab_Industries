export type Drawing = { line: string[]; stitch: string[] };

/**
 * A line drawing that can draw itself: every outline is measured as 1 long, so CSS can unroll it.
 * `p` is the website's class prefix.
 */
export default function Draw({ art, label, p }: { art: Drawing; label?: string; p: string }) {
  return (
    <svg className={`${p}-draw`} viewBox="0 0 160 160" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      {art.line.map((d, i) => <path key={d} className={`${p}-draw-line`} d={d} pathLength={1} style={{ "--k": i } as React.CSSProperties} />)}
      {art.stitch.map((d) => <path key={d} className={`${p}-draw-stitch`} d={d} />)}
    </svg>
  );
}
