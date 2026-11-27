import { safeEqual } from "./crypto";
/** Bearer-secret check for machine endpoints. Refuses everything if the secret is unset. */
export function authorized(req: Request, secret: string | undefined) {
  return !!secret && safeEqual(req.headers.get("authorization") ?? "", `Bearer ${secret}`);
}
export const unauthorized = () => Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
