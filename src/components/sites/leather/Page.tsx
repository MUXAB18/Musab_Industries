import { Anton } from "next/font/google";

const anton = Anton({ weight: "400", subsets: ["latin"], variable: "--font-anton", display: "swap" });

/** Wraps every leather page below the menu bar, so the opening screen's display lettering is available to it. */
export default function LeatherPage({ children }: { children: React.ReactNode }) {
  return <div className={`ls ${anton.variable}`}>{children}</div>;
}
