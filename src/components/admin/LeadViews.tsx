import { Switch } from "./dash";

/** The same leads as a table or as a drag and drop board. */
export default function LeadViews({ current, business }: { current: "list" | "board"; business: string | null }) {
  const q = business ? `?business=${business}` : "";
  return <Switch label="View" items={[{ href: `/admin/leads${q}`, text: "List", on: current === "list" }, { href: `/admin/pipeline${q}`, text: "Board", on: current === "board" }]} />;
}
