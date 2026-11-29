import Link from "next/link";
import { to } from "@/config/businesses";
import In from "../kit/In";
import Draw from "../kit/Draw";
import { STAGES } from "./drawings";
import { Arrow, Head } from "./parts";

/** The order process on one line: it is drawn from left to right, and each stage closes its ring as the line arrives. */
export default function Stages({ steps }: { steps: { title: string; text: string }[] }) {
  return (
    <section className="ss-sec ss-deep" aria-labelledby="how-h">
      <div className="wrap">
        <Head id="how-h" title="How an order moves" side={<Link className="ss-pill" href={to("surgical", "/process")}>See the full process <Arrow /></Link>}>
          Nothing goes into a bulk run until you have approved a sample.
        </Head>
        <In as="ol" className="ss-stages" style={{ "--c": steps.length } as React.CSSProperties}>
          {steps.map((s, i) => (
            <li key={s.title} style={{ "--i": i } as React.CSSProperties}>
              <span className="ss-rivet" aria-hidden="true">{i + 1}</span>
              <div className="ss-stage-card">
                <h3>{s.title}</h3>
                <p>{s.text}</p>
                <Draw p="ss" art={STAGES[i % STAGES.length]} />
              </div>
            </li>
          ))}
        </In>
      </div>
    </section>
  );
}
