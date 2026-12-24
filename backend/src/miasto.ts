/**
 * Pośrednik „miasto”: pogoda (open-meteo) i stan Wisły w Sandomierzu (IMGW) pobierane przez serwer gry, nie przez telefon gracza.
 * Po co: obce serwery widzą wtedy adres Cloudflare, a nie adres gracza, i gracz dostaje 100 bajtów zamiast całej listy wodowskazów.
 * Czysta logika bez Durable Object, żeby dało się ją testować; pamięć (30 minut) trzyma obiekt Stats.
 */
export interface Miasto { tempC: number | null; snowing: boolean | null; wislaCm: number | null; at: string }
export const MIASTO_TTL_MS = 30 * 60 * 1000;
const POGODA_URL = "https://api.open-meteo.com/v1/forecast?latitude=50.68&longitude=21.75&current=temperature_2m,snowfall,weather_code&timezone=Europe%2FWarsaw";
const WISLA_URL = "https://danepubliczne.imgw.pl/api/data/hydro";

export function parsePogoda(j: unknown): { tempC: number; snowing: boolean } | null {
  const cur = (j as { current?: { temperature_2m?: unknown; snowfall?: unknown; weather_code?: unknown } } | null)?.current;
  if (!cur || typeof cur.temperature_2m !== "number") return null;
  const code = typeof cur.weather_code === "number" ? cur.weather_code : 0; const snow = typeof cur.snowfall === "number" ? cur.snowfall : 0;
  return { tempC: cur.temperature_2m, snowing: snow > 0 || (code >= 71 && code <= 77) || code === 85 || code === 86 };
}

export function parseWisla(rows: unknown): number | null {
  if (!Array.isArray(rows)) return null;
  const row = (rows as { stacja?: unknown; stan_wody?: unknown }[]).find((r) => typeof r?.stacja === "string" && r.stacja.toLowerCase().startsWith("sandomierz"));
  const cm = Number(row?.stan_wody);
  return row && row.stan_wody != null && Number.isFinite(cm) && cm > 0 && cm < 2000 ? cm : null; // rekord z 2010 r. to 844 cm; wartości spoza zakresu to błąd źródła
}

type Fetcher = (url: string, init?: { signal?: AbortSignal }) => Promise<{ ok: boolean; json(): Promise<unknown> }>;
async function getJson(fetcher: Fetcher, url: string): Promise<unknown> {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 5000);
  try { const r = await fetcher(url, { signal: ctl.signal }); return r.ok ? await r.json() : null; } catch { return null; } finally { clearTimeout(t); }
}

/** Świeży odczyt; gdy jedno ze źródeł milczy, zostaje poprzednia wartość (albo null, jeśli jej nie było). */
export async function fetchMiasto(prev: Miasto | null, fetcher: Fetcher, now: Date): Promise<Miasto> {
  const [p, w] = await Promise.all([getJson(fetcher, POGODA_URL).then(parsePogoda), getJson(fetcher, WISLA_URL).then(parseWisla)]);
  return { tempC: p ? p.tempC : prev?.tempC ?? null, snowing: p ? p.snowing : prev?.snowing ?? null, wislaCm: w ?? prev?.wislaCm ?? null, at: now.toISOString() };
}
