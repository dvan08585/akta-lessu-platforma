/**
 * Seria ze źródeł (nazwa robocza): sprawy oparte na prawdziwych źródłach, bez postaci powieści.
 * Dwie zasady, których pilnuje kod, nie dobra wola:
 *  1. Każdy dokument ma stopkę jednego z dwóch rodzajów:
 *     „Źródło: …” (tekst jest dosłownym cytatem z podanej publikacji) albo
 *     „Rekonstrukcja redakcji na podstawie: …” (tekst napisała redakcja i nie udaje niczyjego głosu).
 *  2. „Nie ustalono” jest pełnoprawną odpowiedzią i każdy odcinek ma co najmniej jedno takie rozstrzygnięcie.
 */
export type BasisKind = "zrodlo" | "rekonstrukcja";
export type ClaimVerdict = "ustalono" | "wykluczono" | "nie-ustalono";

export interface SeriaDoc { id: string; title: string; paragraphs: string[]; basis: { kind: BasisKind; text: string } }
export interface SeriaClaim { id: string; text: string; verdict: ClaimVerdict; why: string; doc: string }
export interface SeriaEpisode {
  id: string; status: string; kicker: string; title: string; lead: string; place: string;
  docs: SeriaDoc[]; claims: SeriaClaim[]; closing: string[]; todo: string[];
}

export const BASIS_LABEL: Record<BasisKind, string> = { zrodlo: "Źródło", rekonstrukcja: "Rekonstrukcja redakcji na podstawie" };
export const VERDICT_LABEL: Record<ClaimVerdict, string> = { ustalono: "Ustalono", wykluczono: "Wykluczono", "nie-ustalono": "Nie ustalono" };
export const VERDICTS = Object.keys(VERDICT_LABEL) as ClaimVerdict[];

export function basisLine(d: SeriaDoc): string { return `${BASIS_LABEL[d.basis.kind]}: ${d.basis.text}`; }

/** Lista usterek odcinka; pusta = odcinek spełnia zasady serii. */
export function validateEpisode(ep: SeriaEpisode): string[] {
  const out: string[] = []; const ids = new Set(ep.docs.map((d) => d.id));
  if (ids.size !== ep.docs.length) out.push("powtórzony identyfikator dokumentu");
  for (const d of ep.docs) {
    if (!(d.basis && d.basis.kind in BASIS_LABEL)) { out.push(`${d.id}: brak stopki źródłowej`); continue; }
    if (d.basis.text.trim().length < 20) out.push(`${d.id}: stopka za krótka, żeby dało się znaleźć źródło`);
    if (!/\d{4}/.test(d.basis.text)) out.push(`${d.id}: stopka bez roku publikacji`);
    if (!d.paragraphs.length) out.push(`${d.id}: pusty dokument`);
    // Dosłowny cytat stoi w cudzysłowie; rekonstrukcja nie może go udawać w całości.
    if (d.basis.kind === "zrodlo" && !d.paragraphs.every((p) => p.startsWith("„") && p.endsWith("”"))) out.push(`${d.id}: źródło musi być dosłownym cytatem w cudzysłowie`);
  }
  for (const c of ep.claims) {
    if (!VERDICTS.includes(c.verdict)) out.push(`${c.id}: nieznane rozstrzygnięcie`);
    if (!ids.has(c.doc)) out.push(`${c.id}: wskazuje dokument, którego nie ma`);
    if (c.why.trim().length < 20) out.push(`${c.id}: brak uzasadnienia`);
  }
  if (!ep.claims.some((c) => c.verdict === "nie-ustalono")) out.push("żadne twierdzenie nie kończy się na „nie ustalono”");
  if (ep.claims.length > 7) out.push("więcej niż siedem twierdzeń");
  return out;
}

export function scoreClaims(ep: SeriaEpisode, answers: Record<string, ClaimVerdict | undefined>): { correct: number; total: number; per: Record<string, boolean> } {
  const per: Record<string, boolean> = {}; let correct = 0;
  for (const c of ep.claims) { per[c.id] = answers[c.id] === c.verdict; if (per[c.id]) correct++; }
  return { correct, total: ep.claims.length, per };
}
