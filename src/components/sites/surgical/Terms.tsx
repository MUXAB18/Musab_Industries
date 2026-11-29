import type { Facts } from "@/lib/settings";
import In from "../kit/In";
import { timeline } from "../kit/timeline";
import { Head } from "./parts";

/** Order terms on a steel rule marked in weeks: a slider runs out to each term and carries its card with it. */
export default function Terms({ facts }: { facts: Facts }) {
  const { lo, hi, sample, bulk, timed, weeks, marks, x } = timeline(facts);
  const terms = [
    { big: `${facts.moq}`, text: "pieces minimum per style", at: 0, side: "up" },
    { big: `${facts.sampleDays} days`, text: "to your first sample, once the specification is agreed", at: sample, side: "down" },
    { big: `${facts.leadWeeks} weeks`, text: "for bulk production after you approve the sample", at: bulk, side: "up" },
  ];
  return (
    <section className="ss-sec ss-white" aria-labelledby="terms-h">
      <div className="wrap">
        <Head id="terms-h" title="Minimums and lead times">One product can have its own minimum. Its page shows it.</Head>
        <In className="ss-timeline">
          <div className="ss-rule-box">
            <div className="ss-rule" aria-hidden="true">
              <span className="ss-scale" style={{ "--weeks": weeks } as React.CSSProperties}>
                <span className="ss-ticks" />
                {timed && (
                  <>
                    <span className="ss-run ss-run-sample" style={{ left: 0, width: x(sample) }} />
                    <span className="ss-run ss-run-bulk" style={{ left: x(sample), width: x(lo) }} />
                    {hi > lo && <span className="ss-run ss-run-extra" style={{ left: x(sample + lo), width: `calc(${x(sample + hi)} - ${x(sample + lo)})` }} />}
                  </>
                )}
                {marks.map((w) => <b key={w} style={{ left: x(w) }}>{w}</b>)}
              </span>
              <span className="ss-unit">weeks</span>
            </div>
            <ul className="ss-tags">
              {terms.map((t, i) => (
                <li key={t.text} className={`ss-term ${t.side} ${t.at / weeks > 0.74 ? "flip" : ""}`} style={{ "--x": x(t.at), "--i": i } as React.CSSProperties}>
                  <div className="ss-term-tag"><b>{t.big}</b><span>{t.text}</span></div>
                </li>
              ))}
            </ul>
          </div>
          {timed && <p className="ss-key">Weeks run from the agreed specification and assume the sample is approved as soon as it arrives.</p>}
        </In>
      </div>
    </section>
  );
}
