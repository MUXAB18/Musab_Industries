import Link from "next/link";
import { to } from "@/config/businesses";
import In from "../kit/In";
import Draw from "../kit/Draw";
import { STAGES } from "./drawings";
import { Arrow, Head } from "./parts";

/** The order process as one seam: it is stitched from left to right, and each stage is riveted on as it passes. */
export default function Stages({ steps }: { steps: { title: string; text: string }[] }) {
  return (
    <section className="ls-sec ls-light" aria-labelledby="how-h">
      <div className="wrap">
        <Head id="how-h" title="How an order moves" side={<Link className="ls-pill" href={to("leather", "/process")}>See the full process <Arrow /></Link>}>
          Nothing goes into a bulk run until you have approved a sample.
        </Head>
        <In as="ol" className="ls-stages" style={{ "--c": steps.length } as React.CSSProperties}>
          {steps.map((s, i) => (
            <li key={s.title} style={{ "--i": i } as React.CSSProperties}>
              <span className="ls-rivet" aria-hidden="true">{i + 1}</span>
              <div className="ls-stage-card">
                <h3>{s.title}</h3>
                <p>{s.text}</p>
                <Draw p="ls" art={STAGES[i % STAGES.length]} />
              </div>
            </li>
          ))}
        </In>
      </div>
    </section>
  );
}
