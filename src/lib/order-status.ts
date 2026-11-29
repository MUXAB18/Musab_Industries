// Order stages, in the order work happens. Safe to import anywhere.
export const ORDER_STAGES = ["quoted", "confirmed", "in_production", "quality_check", "shipped", "delivered"] as const;
export const ORDER_STATUSES = [...ORDER_STAGES, "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export const ORDER_LABELS: Record<OrderStatus, string> = {
  quoted: "Quoted", confirmed: "Confirmed", in_production: "In production", quality_check: "Quality check", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled",
};
export const isOrderStatus = (s: string): s is OrderStatus => (ORDER_STATUSES as readonly string[]).includes(s);
export const orderLabel = (s: string) => (isOrderStatus(s) ? ORDER_LABELS[s] : s);
/** Still being worked on: not yet delivered and not cancelled. */
export const isOpen = (s: string) => s !== "delivered" && s !== "cancelled";
export const nextStage = (s: string): OrderStatus | null => {
  const i = (ORDER_STAGES as readonly string[]).indexOf(s);
  return i >= 0 && i < ORDER_STAGES.length - 1 ? ORDER_STAGES[i + 1] : null;
};
export const orderNo = (id: number) => `MI-${String(id).padStart(4, "0")}`;
export const money = (n: number | string | null | undefined, currency = "USD") =>
  n == null || n === "" ? "-" : `${currency} ${Number(n).toLocaleString("en-GB", { maximumFractionDigits: 2 })}`;
export const paymentState = (total: string | null, paid: string) =>
  !total || !Number(total) ? (Number(paid) ? "Part paid" : "No amount") : Number(paid) >= Number(total) ? "Paid" : Number(paid) > 0 ? "Part paid" : "Not paid";
