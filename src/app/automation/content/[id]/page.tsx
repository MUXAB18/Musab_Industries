import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, contentItems, businesses } from "@/db";
import { findClaims } from "@/lib/claims";
import { getVerifiedClaims } from "@/lib/settings";
import { reviewContent } from "../../../admin/actions/content";
import Submit from "@/components/admin/Submit";
import { categoryName } from "@/lib/categories";
import { Flash, Title, fmt } from "@/components/admin/ui";
import { Status } from "@/components/automation/ui";
import { gate } from "../../data";

export default async function Item({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ msg?: string; error?: string }> }) {
  await gate("/automation/content");
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [row] = await db.select({ item: contentItems, business: businesses.slug }).from(contentItems).innerJoin(businesses, eq(businesses.id, contentItems.businessId)).where(eq(contentItems.id, id));
  if (!row) notFound();
  const { item } = row;
  if (item.kind === "social_post") redirect(`/automation/posts/${id}`);
  const claims = findClaims(`${item.title}\n${item.excerpt ?? ""}\n${item.body}`, await getVerifiedClaims());
  return (
    <>
      <Link href="/automation/content" className="a-muted">← All content</Link>
      <Title actions={<Status status={item.status} />}>{item.title}</Title>
      <p className="a-muted">{categoryName(row.business)} · {item.platform ?? item.kind.replace("_", " ")} · {item.aiGenerated ? "AI draft" : "written by hand"} · {fmt(item.createdAt)}{item.status === "scheduled" ? ` · scheduled ${fmt(item.scheduledAt)}` : ""}</p>
      <Flash q={await searchParams} />
      {claims.length > 0 && <p className="a-flash bad">Contains unverified claims ({claims.join(", ")}). It cannot be approved until they are removed.</p>}
      <form action={reviewContent} className="a-card a-form" key={`${item.status}-${item.body.length}`}>
        <input type="hidden" name="id" value={id} />
        <label>Title<input name="title" defaultValue={item.title} required /></label>
        <label>Search description (under 155 characters)<input name="excerpt" defaultValue={item.excerpt ?? ""} maxLength={200} /></label>
        <label>Text<textarea name="body" rows={16} defaultValue={item.body} required /></label>
        <label>Publish later (optional, Pakistan time)<input type="datetime-local" name="publishAt" /></label>
        <div className="a-row">
          <Submit name="intent" value="approve">Approve and publish</Submit>
          <Submit className="a-btn ghost" name="intent" value="save">Save changes</Submit>
          <Submit className="a-btn danger" name="intent" value="reject" confirm="Reject this item?">Reject</Submit>
        </div>
      </form>
    </>
  );
}
