import { Poppins } from "next/font/google";
import SignInForm from "./SignInForm";
import "./sign-in.css";

const poppins = Poppins({ weight: ["400", "500", "600"], subsets: ["latin"], variable: "--font-poppins", display: "swap" });

/** The words and example picture that differ between the panels. */
export type Showcase = { account: string; lede: string; chart: string; series: [string, string]; ring: string; parts: string[]; shares: number[] };

// Heights of an example chart, in percent: [coloured part, whole bar]. These are not business figures.
const BARS = [[48, 96], [40, 70], [45, 81], [34, 60], [25, 63], [31, 67], [25, 70], [42, 56], [32, 58], [43, 66]];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct"];

/** One sign-in design for the admin panel, social automation and the SEO panel. */
export default function SignInScreen({ show: v, next, signIn }: { show: Showcase; next: string; signIn: React.ComponentProps<typeof SignInForm>["signIn"] }) {
  let from = 0;
  return (
    <div className={`gate ${poppins.variable}`}>
      <SignInForm next={next} signIn={signIn} />
      <aside className="gate-show">
        <h2>Welcome back! Please sign in to your <span>{v.account}</span></h2>
        <p>{v.lede}</p>
        <div className="gate-demo" aria-hidden="true">
          <div className="gate-chart">
            <header>
              <b>{v.chart}</b><small>Example</small>
              <ul><li>{v.series[0]}</li><li>{v.series[1]}</li></ul>
            </header>
            <ol>
              {BARS.map(([part, whole], i) => (
                <li key={MONTHS[i]} style={{ "--i": i } as React.CSSProperties}>
                  <span><i style={{ height: `${whole}%` }}><i style={{ height: `${(part / whole) * 100}%` }} /></i></span>
                  <em>{MONTHS[i]}</em>
                </li>
              ))}
            </ol>
          </div>
          <div className="gate-ring">
            <b>{v.ring}</b>
            <svg viewBox="0 0 42 42">
              {v.shares.map((share, i) => {
                const offset = -from;
                from += share;
                return <circle key={v.parts[i]} className={`part-${i}`} cx="21" cy="21" r="17" pathLength={100} strokeDasharray={`${share} ${100 - share}`} strokeDashoffset={offset} />;
              })}
            </svg>
            <ul>{v.parts.map((part, i) => <li key={part} className={`part-${i}`}>{part}</li>)}</ul>
          </div>
        </div>
      </aside>
    </div>
  );
}
