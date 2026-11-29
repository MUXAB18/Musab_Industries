"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { addNote, businessId } from "@/lib/leads";
import * as O from "@/lib/orders";
import { isOrderStatus, orderNo } from "@/lib/order-status";
import { isSlug } from "@/config/businesses";
import { errText } from "@/lib/log";
import { attempt } from "./attempt";
import { done, num, str } from "./util";

const page = (id: number) => `/admin/orders/${id}`;

async function detailsFrom(form: FormData): Promise<O.OrderDetails> {
  const slug = str(form, "business");
  if (!isSlug(slug)) throw new Error("Choose a category.");
  const names = form.getAll("item:name"), quantities = form.getAll("item:qty"), prices = form.getAll("item:price");
  const items = names.map((n, i) => ({ name: String(n).trim().slice(0, 200), quantity: String(quantities[i] ?? "").trim(), price: String(prices[i] ?? "").trim() }))
    .filter((x) => x.name || x.quantity || x.price) // untouched rows
    .map((x) => ({ name: x.name, quantity: Number(x.quantity), unitPrice: x.price === "" ? null : Number(x.price) }));
  const due = str(form, "dueDate");
  if (due && (!/^\d{4}-\d{2}-\d{2}$/.test(due) || Number.isNaN(Date.parse(due)))) throw new Error("The due date is not a real date.");
  const text = (k: string, max = 200) => str(form, k).slice(0, max) || null;
  return {
    businessId: await businessId(slug), customerName: text("customerName"), company: text("company"), email: text("email"), phone: text("phone", 60), country: text("country", 80),
    items, amount: num(form, "amount"), currency: str(form, "currency").toUpperCase() || "USD", dueDate: due || null,
    courier: text("courier", 100), trackingNumber: text("trackingNumber", 120), shippingAddress: text("shippingAddress", 600), notes: text("notes", 4000),
  };
}

export async function addOrder(form: FormData) {
  const user = await requireUser();
  return attempt(async () => {
    const leadId = Number(form.get("leadId")) || null, status = str(form, "status");
    const o = await O.createOrder(await detailsFrom(form), { leadId, status: isOrderStatus(status) ? status : "confirmed", actor: user.email });
    if (leadId) await addNote(leadId, "system", "internal", `Order ${orderNo(o.id)} created`);
    return [page(o.id), `Order ${orderNo(o.id)} created.`];
  });
}

export async function saveOrder(form: FormData) {
  const user = await requireUser();
  const id = Number(form.get("id"));
  return attempt(async () => {
    await O.updateOrder(id, await detailsFrom(form), user.email);
    return [page(id), "Order saved."];
  });
}

async function run(id: number, work: () => Promise<string>): Promise<never> {
  let message: string, bad = false;
  try { message = await work(); } catch (e) { message = errText(e).startsWith("Failed query") ? "The database refused that. Try again." : errText(e); bad = true; }
  revalidatePath("/admin", "layout");
  done(page(id), message, bad);
}

export async function changeStage(form: FormData) {
  const user = await requireUser();
  const id = Number(form.get("id"));
  await run(id, async () => { await O.moveOrder(id, str(form, "status"), str(form, "note"), user.email); return "Order updated."; });
}

export async function addPayment(form: FormData) {
  const user = await requireUser();
  const id = Number(form.get("id"));
  await run(id, async () => { await O.recordPayment(id, num(form, "amount") ?? 0, str(form, "note"), user.email); return "Payment recorded."; });
}

export async function removeOrder(form: FormData) {
  await requireUser("owner");
  const id = Number(form.get("id"));
  if (str(form, "confirm") !== "DELETE") done(page(id), "Type DELETE to confirm.", true);
  try { await O.deleteOrder(id); } catch (e) { done(page(id), errText(e), true); }
  revalidatePath("/admin", "layout");
  done("/admin/orders", "Order deleted.");
}
