import Link from "next/link";
import Composer from "@/components/automation/Composer";
import { Title } from "@/components/admin/ui";
import { composerProps } from "../composer-data";
import { gate, pickBusiness } from "../data";
import { fromPk } from "@/lib/social-time";

export default async function Compose({ searchParams }: { searchParams: Promise<{ business?: string; date?: string }> }) {
  const user = await gate("/automation/compose");
  const q = await searchParams, props = await composerProps(user);
  const day = fromPk(q.date ?? "", "10:00") ? q.date! : null;
  return (
    <>
      <Title actions={<Link href="/automation/import" className="a-btn ghost">Import many posts</Link>}>New post</Title>
      <Composer {...props} key={`${q.business}-${day}`} initial={{ business: pickBusiness(q.business) ?? "clothing", title: "", body: "", variants: {}, media: [], addLink: true, accounts: [], mode: day ? "at" : "none", at: day ? `${day}T10:00` : "" }} />
    </>
  );
}
