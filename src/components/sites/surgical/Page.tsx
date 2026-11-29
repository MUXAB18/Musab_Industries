import { Barlow_Condensed } from "next/font/google";

const condensed = Barlow_Condensed({ weight: "700", subsets: ["latin"], variable: "--font-condensed", display: "swap" });

/** Wraps every surgical page below the menu bar, so the opening screen's display lettering is available to it. */
export default function SurgicalPage({ children }: { children: React.ReactNode }) {
  return <div className={`ss ${condensed.variable}`}>{children}</div>;
}
