import Link from "next/link";
import Submit from "@/components/admin/Submit";
import { Flash, Title } from "@/components/admin/ui";
import { importCsv } from "@/app/admin/actions/social";
import { addDays, pkDay } from "@/lib/social-time";
import { gate, type Query } from "../data";

export default async function Import({ searchParams }: { searchParams: Promise<Query> }) {
  await gate("/automation/import");
  const day = addDays(pkDay(new Date()), 7);
  const example = `category,platforms,date,time,text,image,title\nleather,facebook;instagram,${day},10:00,"Full grain bifold wallets, made to your brand.",https://example.com/wallet.jpg,Wallet spotlight\nclothing,linkedin,,,"Heavyweight hoodies for private label orders.",,Hoodies`;
  return (
    <>
      <Link href="/automation/posts" className="a-muted">← All posts</Link>
      <Title>Import many posts</Title>
      <Flash q={await searchParams} />
      <section className="a-card">
        <p>Plan a month in a spreadsheet, save it as CSV and import it. Every post waits for approval; nothing is sent from an import alone.</p>
        <dl className="a-dl">
          <div><dt>category</dt><dd>clothing, leather or surgical (required)</dd></div>
          <div><dt>text</dt><dd>The post (required)</dd></div>
          <div><dt>platforms</dt><dd>facebook, instagram, linkedin, gbp separated by “;”. Empty means every account.</dd></div>
          <div><dt>date, time</dt><dd>YYYY-MM-DD and HH:MM, Pakistan time. Leave both empty to use the next free posting time.</dd></div>
          <div><dt>image</dt><dd>A public https picture address</dd></div>
          <div><dt>title</dt><dd>Internal name</dd></div>
        </dl>
        <form action={importCsv} className="a-form">
          <label>CSV file<input type="file" name="file" accept=".csv,text/csv" /></label>
          <label>Or paste the CSV<textarea name="csv" rows={8} placeholder={example} spellCheck={false} /></label>
          <Submit>Import posts</Submit>
        </form>
      </section>
    </>
  );
}
