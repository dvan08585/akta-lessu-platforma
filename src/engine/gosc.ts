/**
 * Kod gościa: jednorazowy kod do „sprawy dla przyjezdnych” (gra bez książki). Pula żyje na serwerze, tu jest tylko klient.
 * Wyłączone, dopóki config.guest.enabled nie jest true: wtedy żaden kod gościa nie jest nawet wysyłany.
 * Format: osiem znaków z alfabetu bez znaków mylących (bez 0, O, 1, I, Q, V), zawsze co najmniej jedna cyfra,
 * dzięki czemu nie da się go pomylić z kodem z książki (słowo bez cyfr). Pisany zwykle jako XXXX-XXXX.
 */
import { normalizeCode } from "./unlock";
import { playerId } from "./wspolny";
import type { SaveState } from "./types";

export const GUEST_ALPHABET = "ABCDEFGHJKLMNPRSTUWXYZ23456789";
export interface GuestConfig { enabled: boolean; unlockChapters: number[] }
export type GuestResult = "ok" | "used" | "unknown" | "busy" | "offline";

export function looksLikeGuestCode(input: string): boolean {
  const c = normalizeCode(input);
  return c.length === 8 && /\d/.test(c) && [...c].every((ch) => GUEST_ALPHABET.includes(ch));
}

export async function guestHash(input: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("akta-lessu:gosc:" + normalizeCode(input)));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function redeemGuest(url: string, s: SaveState, input: string): Promise<GuestResult> {
  if (!url) return "offline";
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 8000);
    const r = await fetch(url.replace(/\/$/, "") + "/gosc", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ who: await playerId(s), code: await guestHash(input) }), signal: ctl.signal });
    clearTimeout(t);
    return r.status === 200 ? "ok" : r.status === 409 ? "used" : r.status === 429 ? "busy" : r.status === 404 ? "unknown" : "offline";
  } catch { return "offline"; }
}
