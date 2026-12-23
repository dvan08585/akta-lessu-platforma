/**
 * Kody gościa: pula kodów jednorazowych dla „sprawy dla przyjezdnych” (gra bez książki).
 * Serwer nie zna kodów, tylko ich skróty (sha256 liczony w przeglądarce i w skrypcie, który kody losuje).
 * Kod zużywa pierwsze urządzenie, które go poda; to samo urządzenie może go podać ponownie (np. po wyczyszczeniu przeglądarki
 * z kodem powrotu). Dopóki pula jest pusta, każda próba kończy się „nie ma takiego kodu”.
 * Czysta logika na interfejsie magazynu, żeby dało się ją testować bez Cloudflare.
 */
export interface Store { get<T>(key: string): Promise<T | undefined>; put(key: string, value: unknown): Promise<void> }

export interface PoolInfo { total: number; used: number }
interface Entry { by?: string; at?: number }
interface Fails { n: number; since: number }

export const HASH_RE = /^[0-9a-f]{64}$/;
const WHO_RE = /^[0-9a-f]{8,16}$/;
/** Bezpiecznik: tyle nietrafionych prób na godzinę łącznie. Zgadywanie i tak jest beznadziejne (30^8 kodów), to tylko higiena. */
export const MAX_FAILS_PER_HOUR = 300;
export const MAX_ADD = 2000;

export async function poolInfo(s: Store): Promise<PoolInfo> { return (await s.get<PoolInfo>("goscie")) ?? { total: 0, used: 0 }; }

/** Dopisuje skróty do puli. Istniejących nie rusza (zużyty kod zostaje zużyty). */
export async function addCodes(s: Store, hashes: unknown): Promise<{ status: number; body: PoolInfo & { added: number } | { error: string } }> {
  if (!Array.isArray(hashes) || hashes.length > MAX_ADD || !hashes.every((h) => typeof h === "string" && HASH_RE.test(h))) return { status: 400, body: { error: "zły wpis" } };
  const info = await poolInfo(s); let added = 0;
  for (const h of new Set(hashes as string[])) {
    if (await s.get<Entry>(`gosc:${h}`)) continue;
    await s.put(`gosc:${h}`, {}); added++;
  }
  info.total += added; await s.put("goscie", info);
  return { status: 200, body: { ...info, added } };
}

export async function redeem(s: Store, who: unknown, hash: unknown, now: number): Promise<{ status: number; body: { ok: boolean; again?: boolean; error?: string } }> {
  if (typeof who !== "string" || !WHO_RE.test(who) || typeof hash !== "string" || !HASH_RE.test(hash)) return { status: 400, body: { ok: false, error: "zły wpis" } };
  const fails = (await s.get<Fails>("goscie:fails")) ?? { n: 0, since: now };
  if (now - fails.since > 3600000) { fails.n = 0; fails.since = now; }
  if (fails.n >= MAX_FAILS_PER_HOUR) return { status: 429, body: { ok: false, error: "za dużo prób, wróć za godzinę" } };
  const e = await s.get<Entry>(`gosc:${hash}`);
  if (!e) { fails.n++; await s.put("goscie:fails", fails); return { status: 404, body: { ok: false, error: "nie ma takiego kodu" } }; }
  if (e.by === who) return { status: 200, body: { ok: true, again: true } };
  if (e.by) return { status: 409, body: { ok: false, error: "kod już użyty" } };
  await s.put(`gosc:${hash}`, { by: who, at: now });
  const info = await poolInfo(s); info.used++; await s.put("goscie", info);
  return { status: 200, body: { ok: true } };
}
