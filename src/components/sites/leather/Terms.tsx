import type { Facts } from "@/lib/settings";
import In from "../kit/In";
import { timeline } from "../kit/timeline";
import { Head } from "./parts";

/** Order terms on a belt: a hole for every week, the sample and bulk run stitched along it, a tag for each term. */
export default function Terms({ facts }: { facts: Facts }) {
  const { lo, hi, sample, bulk, timed, weeks, marks, x } = timeline(facts);
  const terms = [
    { big: `${facts.moq}`, text: "pieces minimum per style", at: 0, side: "up" },
    { big: `${facts.sampleDays} days`, text: "to your first sample, once the brief is agreed", at: sample, side: "down" },
    { big: `${facts.leadWeeks} weeks`, text: "for bulk production after you approve the sample", at: bulk, side: "up" },
  ];
  return (
    <section className="ls-sec ls-terms" aria-labelledby="terms-h">
      <div className="wrap">
        <Head id="terms-h" title="Minimums and lead times">One product can have its own minimum. Its page shows it.</Head>
        <In className="ls-timeline">
          <div className="ls-belt-box">
            <div className="ls-belt" aria-hidden="true">
              <span className="ls-strap-band" />
              <span className="ls-buckle"><i /></span>
              <span className="ls-scale">
                {timed && (
                  <>
                    <span className="ls-run ls-run-sample" style={{ left: 0, width: x(sample) }} />
                    <span className="ls-run ls-run-bulk" style={{ left: x(sample), width: x(lo) }} />
                    {hi > lo && <span className="ls-run ls-run-extra" style={{ left: x(sample + lo), width: `calc(${x(sample + hi)} - ${x(sample + lo)})` }} />}
                  </>
                )}
                {marks.map((w) => <span key={w} className="ls-hole" style={{ left: x(w), "--w": w / weeks } as React.CSSProperties}><b>{w}</b></span>)}
              </span>
              <span className="ls-unit">weeks</span>
            </div>
            <ul className="ls-tags">
              {terms.map((t, i) => (
                <li key={t.text} className={`ls-term ${t.side} ${t.at / weeks > 0.62 ? "flip" : ""}`} style={{ "--x": x(t.at), "--i": i } as React.CSSProperties}>
                  <div className="ls-term-tag"><b>{t.big}</b><span>{t.text}</span></div>
                </li>
              ))}
            </ul>
          </div>
          {timed && <p className="ls-key">Weeks run from the agreed brief and assume the sample is approved as soon as it arrives.</p>}
        </In>
      </div>
    </section>
  );
}
