// Fixed-window rate limits kept in the app's own table (no extra service); counters expire via TTL.
// CORE FILE — changed on purpose for BP-032.
import { createHash } from "node:crypto";
import { db } from "./db.js";
import { HttpError } from "./http.js";
import { t } from "./i18n.js";

const WINDOW = { hour: 13, day: 10 } as const; // ISO timestamp prefix length: "2026-12-09T14" / "2026-12-09"
const TTL_S = { hour: 2 * 3600, day: 2 * 86400 } as const;

/**
 * Counts one hit and throws 429 once `max` hits were already counted in this window.
 * `pk` is whose counter it is: `USER#<id>` for a user's own limits (removed with the account),
 * or `ipKey(ip)` for anonymous ones.
 */
export async function rateLimit(
  pk: string,
  name: string,
  max: number,
  window: keyof typeof WINDOW,
  message = t("rate_limited"),
) {
  const sk = `RATE#${name}#${new Date().toISOString().slice(0, WINDOW[window])}`;
  const item = await db().get(pk, sk);
  if (((item?.hits as number) ?? 0) >= max) throw new HttpError(429, message, "rate_limited");
  await db().increment(pk, sk, { hits: 1 });
  if (!item) await db().patch(pk, sk, { ttl: Math.floor(Date.now() / 1000) + TTL_S[window] });
}

/** Anonymous counters key on a hash of the client IP, so the table never stores the address itself. */
export const ipKey = (ip: string) => `IP#${createHash("sha256").update(ip).digest("hex").slice(0, 32)}`;
