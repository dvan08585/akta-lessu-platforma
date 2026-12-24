/**
 * Pośrednik pogody i stanu Wisły. Domyślnie wyłączony (config.cityRelay): gra pyta wtedy open-meteo i IMGW wprost z telefonu.
 * Po włączeniu pyta wyłącznie własny serwer (GET /miasto), więc obce serwery nie widzą adresu gracza.
 */
export interface MiastoOdczyt { tempC: number | null; snowing: boolean | null; wislaCm: number | null }
let relay: string | null = null;
let pending: Promise<MiastoOdczyt | null> | null = null;
export function setCityRelay(backendUrl: string | null): void { relay = backendUrl ? backendUrl.replace(/\/$/, "") : null; pending = null; }
export const relayOn = (): boolean => relay !== null;
/** Jedno żądanie na wejście do gry, wspólne dla pogody i Wisły. Bez sieci: null. */
export function fetchRelay(): Promise<MiastoOdczyt | null> {
  if (!relay) return Promise.resolve(null);
  pending ??= (async () => {
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 6000);
      const res = await fetch(relay + "/miasto", { signal: ctl.signal }); clearTimeout(t);
      if (!res.ok) return null;
      const j = (await res.json()) as Partial<MiastoOdczyt>;
      return { tempC: typeof j.tempC === "number" ? j.tempC : null, snowing: typeof j.snowing === "boolean" ? j.snowing : null, wislaCm: typeof j.wislaCm === "number" ? j.wislaCm : null };
    } catch { return null; }
  })();
  return pending;
}
