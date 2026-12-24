import { describe, it, expect } from "vitest";
import { normalizeCode, unlockDate, isTimeUnlocked, placeFromUrl } from "../src/engine/unlock";
import { evaluate } from "../src/engine/cases";
import { shareCard } from "../src/engine/share";
import { emptyState, exportCode, importCode, touchStreak } from "../src/engine/state";
import type { CaseData } from "../src/engine/types";
import case01 from "../src/content/cases/01-staromiejskie.json";
import letters from "../src/content/wiadomosci.json";

const cfg = { premiereDate: "2027-10-15T00:00:00+02:00", timeline: { chapterOffsets: { "0": -60, "1": -53 } } };

describe("kody z książki", () => {
  it("normalizuje polskie znaki, spacje i wielkość liter", () => {
    expect(normalizeCode(" gołąb ")).toBe("GOLAB");
    expect(normalizeCode("Słyszę")).toBe("SLYSZE");
    expect(normalizeCode("rtęć!")).toBe("RTEC");
  });
});

describe("odblokowanie czasem", () => {
  it("liczy datę od premiery", () => {
    const d = unlockDate(cfg, 0)!;
    expect(d.toISOString().slice(0, 10)).toBe("2027-08-15");
    expect(isTimeUnlocked(cfg, 0, new Date("2027-08-14T00:00:00Z"))).toBe(false);
    expect(isTimeUnlocked(cfg, 0, new Date("2027-08-16T00:00:00Z"))).toBe(true);
  });
  it("rozdział bez offsetu nigdy nie otwiera się czasem", () => {
    expect(unlockDate(cfg, 18)).toBeNull();
    expect(isTimeUnlocked(cfg, 18, new Date("2099-01-01"))).toBe(false);
  });
});

describe("klucz miejsca", () => {
  it("czyta ?qr=", () => {
    expect(placeFromUrl("?qr=Opatowska")).toBe("opatowska");
    expect(placeFromUrl("?x=1")).toBeNull();
  });
});

describe("sprawa: zawieszka", () => {
  const c = { n: 1, id: "t", gate: 4, title: "", subtitle: "", epigraph: "", requires: {}, docs: [], solution: [],
    questions: [{ id: "a", text: "", options: ["x", "y"], answer: 1 }, { id: "b", text: "", options: ["x", "y"], answer: 0 }] } as CaseData;
  it("ciepło rośnie z trafieniami, nie zdradza których", () => {
    expect(evaluate(c, [0, 1]).heat).toBe(0);
    expect(evaluate(c, [1, 1]).heat).toBe(2);
    expect(evaluate(c, [1, 0]).solved).toBe(true);
    expect(evaluate(c, [1, 0]).heat).toBe(4);
  });
});

describe("karta do udostępnienia", () => {
  it("nie zawiera rozwiązania, tylko siedem wzgórz", () => {
    const card = shareCard({ solved: [4], attempts: 1, url: "u", hashtag: "#A", passed: 1, readings: ["4abc123"] });
    expect(card).toContain("○ ○ ○ ● ○ ○ ○");
    expect(card).toContain("Akta Lessu · 1/7");
    expect(card).toContain("za pierwszym razem");
    expect(card.indexOf("odczyt:")).toBeGreaterThan(card.indexOf("#A"));
  });
});

describe("stan: kod wznowienia i seria", () => {
  it("eksport/import zachowuje postęp", () => {
    const s = emptyState(); s.unlockedChapters = [0, 1]; s.solvedCases = [1]; s.chapterCursor = 1; s.interludesDone = ["ogien"]; s.placeVisits = ["katedra"]; s.onboarded = true;
    s.inbox = { scheduled: { "w-wanda-1": 1800000000000 }, read: ["w-wanda-1"], replies: { "w-wanda-1": 2 } };
    s.notebook = [{ at: 1800000000000, text: "Brama 4: rozpoznana.", meta: "sprawa" }];
    const code = exportCode(s); const back = importCode(code)!;
    expect(back.unlockedChapters).toEqual([0, 1]); expect(back.solvedCases).toEqual([1]); expect(back.chapterCursor).toBe(1);
    expect(back.interludesDone).toEqual(["ogien"]); expect(back.placeVisits).toEqual(["katedra"]); expect(back.onboarded).toBe(true);
    expect(back.inbox!.scheduled["w-wanda-1"]).toBe(1800000000000); expect(back.inbox!.replies["w-wanda-1"]).toBe(2);
    expect(back.notebook[0].text).toBe("Brama 4: rozpoznana."); expect(back.notebook[0].meta).toBe("sprawa");
    expect(importCode(code.slice(0, -1) + (code.endsWith("0") ? "1" : "0"))).toBeNull(); // literówka w sumie kontrolnej
  });
  it("seria rośnie dzień po dniu i wybacza jedną przerwę w tygodniu", () => {
    const s = emptyState();
    touchStreak(s, new Date("2027-03-01T10:00:00Z")); expect(s.streak.days).toBe(1);
    touchStreak(s, new Date("2027-03-02T10:00:00Z")); expect(s.streak.days).toBe(2);
    touchStreak(s, new Date("2027-03-04T10:00:00Z")); expect(s.streak.days).toBe(3); // zamrożenie
    touchStreak(s, new Date("2027-03-06T10:00:00Z")); expect(s.streak.days).toBe(1); // drugie w tym tygodniu: reset
  });
});

describe("nowe typy spraw", () => {
  it("pytanie month liczy się jako trafione przy podanym miesiącu", () => {
    const c = { n: 3, id: "m", gate: 2, title: "", subtitle: "", epigraph: "", requires: {}, docs: [], solution: [],
      questions: [{ id: "q0", kind: "month", text: "", options: [], answer: -1 }, { id: "q1", text: "", options: ["a", "b"], answer: 0 }] } as CaseData;
    expect(evaluate(c, [0, 0]).solved).toBe(false);
    expect(evaluate(c, [11, 0]).solved).toBe(true);
  });
  it("karta zaznacza bramę niestabilną trójkątem i dodaje połowę klucza", () => {
    const card = shareCard({ solved: [4, 3], unstable: [1], attempts: 2, streak: 0, url: "u", hashtag: "#A", halfKey: "kabc123" });
    expect(card).toContain("▲ ○ ● ● ○ ○ ○");
    expect(card).toContain("klucz: kabc123");
  });
});

import { halfKey, verifyCheck, silentHills, readingToken, parseReading, looksLikeHalfKey, expertCode, parseExpertCode } from "../src/engine/pair";

describe("listy po odpowiedzi", () => {
  it("odpowiedź na list jest zdarzeniem dla kolejnego listu", () => {
    const s = emptyState(); s.solvedCases = [1, 2]; s.inbox = { scheduled: {}, read: [], replies: { "w-x": 1 } };
    const rules = [{ id: "w-x", after: "case:2", delayMin: 0, from: "A", text: "?" , reply: ["a", "b"] }, { id: "w-x-b", after: "reply:w-x:1", delayMin: 0, from: "A", text: "b!" }, { id: "w-x-a", after: "reply:w-x:0", delayMin: 0, from: "A", text: "a!" }];
    schedule(s, rules); expect(s.inbox.scheduled["w-x-b"]).toBeDefined(); expect(s.inbox.scheduled["w-x-a"]).toBeUndefined();
  });
});

describe("kod biegłego", () => {
  it("niesie datę z dokładnością do dnia i wykrywa literówkę", async () => {
    const at = Date.UTC(2027, 9, 25, 14, 30); const c = await expertCode("seed-z", at);
    expect(c).toMatch(/^b[0-9a-f]{4}[0-9a-z]{3}[0-9a-f]{2}$/);
    const p = await parseExpertCode(c); expect(p).not.toBeNull(); expect(p!.at.toISOString().slice(0, 10)).toBe("2027-10-25");
    expect(await parseExpertCode(c.slice(0, -1) + (c.endsWith("0") ? "1" : "0"))).toBeNull();
  });
});
describe("klucze między ludźmi", () => {
  it("połowa klucza ma sumę kontrolną, losowy hex jej nie ma", async () => {
    const k = await halfKey("seed-a");
    expect(k).toMatch(/^k[0-9a-f]{6}$/); expect(await verifyCheck(await readingToken("seed-a", 3))).toBe(true); expect(looksLikeHalfKey(await readingToken("seed-a", 3))).toBe(false); // odczyt wzgórza nie jest połową klucza
    expect(await verifyCheck(k)).toBe(true);
    expect(await verifyCheck("abcdef0")).toBe(false);
    expect(await halfKey("seed-a")).toBe(k);
    expect(await halfKey("seed-b")).not.toBe(k);
  });
  it("milczące wzgórza: dwa różne, nigdy 4 ani 7, deterministyczne", async () => {
    for (const seed of ["a", "b", "c", "d", "e", "f", "g", "h"]) {
      const [x, y] = await silentHills(seed);
      expect(x).not.toBe(y); expect([4, 7]).not.toContain(x); expect([4, 7]).not.toContain(y);
      expect(await silentHills(seed)).toEqual([x, y]);
    }
  });
  it("odczyt niesie numer wzgórza i sumę kontrolną", async () => {
    const t = await readingToken("seed-a", 3);
    expect(parseReading(t)?.hill).toBe(3);
    expect(await verifyCheck(t)).toBe(true);
    expect(parseReading("3zzzzzz")).toBeNull();
    expect(await verifyCheck("3abcdef")).toBe(false);
  });
});

import { pickDaily, dayIndex } from "../src/engine/daily";
describe("mikro-akta", () => {
  it("ten sam dzień = ten sam dokument dla wszystkich; kolejny dzień = następny", () => {
    const pool = Array.from({ length: 5 }, (_, i) => ({ id: "m" + i, title: "", doc: "", q: "", options: [], answer: 0 }));
    const a = pickDaily(pool, new Date("2027-01-01T08:00:00Z")), b = pickDaily(pool, new Date("2027-01-01T22:00:00Z")), c = pickDaily(pool, new Date("2027-01-02T08:00:00Z"));
    expect(a.id).toBe(b.id); expect(c.id).not.toBe(a.id);
    expect(dayIndex(new Date("2027-01-02T00:00:00Z")) - dayIndex(new Date("2027-01-01T00:00:00Z"))).toBe(1);
  });
});

import { detectPitch, PitchSmoother } from "../src/engine/pitch";
describe("wysokość dźwięku bez błędu oktawy", () => {
  const sr = 44100;
  const tone = (hz: number, n = 4096) => Float32Array.from({ length: n }, (_, i) => 0.5 * Math.sin((2 * Math.PI * hz * i) / sr));
  it.each([64, 128, 136, 196, 261.6, 440])("czysty ton %s Hz daje właściwą oktawę", (hz) => {
    const got = detectPitch(tone(hz), sr)!;
    expect(Math.abs(got - hz) / hz).toBeLessThan(0.02);
  });
  it("mediana tłumi pojedynczy przeskok", () => {
    const s = new PitchSmoother(5);
    [136, 136, 68, 136, 136].forEach((v) => s.push(v));
    expect(s.push(136)).toBe(136);
  });
});

import { encodeFill, expectedAnswer, passedCount, GESTURE_OF } from "../src/engine/cases";
describe("luki z bankiem słów i bramy przebyte gestem", () => {
  it("koduje wybór słów jednoznacznie i rozpoznaje poprawny", () => {
    const bank = ["a", "b", "c", "d"];
    expect(encodeFill(bank, ["a", "c"])).not.toBe(encodeFill(bank, ["c", "a"]));
    const q = { kind: "fill", answer: -1, bank, answerWords: ["b", "d"] };
    expect(expectedAnswer(q)).toBe(encodeFill(bank, ["b", "d"]));
    expect(encodeFill(bank, ["b", ""])).not.toBe(expectedAnswer(q));
  });
  it("sprawa rozpoznana bez gestu nie liczy się jako przebyta", () => {
    const s = emptyState(); s.solvedCases = [1]; const gateOf = (n: number) => (n === 1 ? 4 : undefined);
    expect(passedCount(s, gateOf)).toBe(0);
    s.interludesDone.push(GESTURE_OF[4]); expect(passedCount(s, gateOf)).toBe(1);
    s.unstableGates.push(1); expect(passedCount(s, gateOf)).toBe(2);
  });
});

import { sunrise, isDawn } from "../src/engine/sun";
import { schedule, due, pending, unreadCount } from "../src/engine/messages";
describe("świt i listy", () => {
  it("wschód słońca w Sandomierzu: grudzień ok. 7:30, czerwiec ok. 4:20 czasu lokalnego PL", () => {
    const dec = sunrise(new Date("2026-12-21T12:00:00Z")); const jun = sunrise(new Date("2026-06-21T12:00:00Z"));
    const hDec = dec.getUTCHours() + dec.getUTCMinutes() / 60 + 1; const hJun = jun.getUTCHours() + jun.getUTCMinutes() / 60 + 2; // CET / CEST
    expect(hDec).toBeGreaterThan(7.2); expect(hDec).toBeLessThan(7.8);
    expect(hJun).toBeGreaterThan(4.1); expect(hJun).toBeLessThan(4.6);
    expect(isDawn(new Date(dec.getTime() + 20 * 60000))).toBe(true);
    expect(isDawn(new Date(dec.getTime() + 90 * 60000))).toBe(false);
  });
  it("listy planują się po zdarzeniu i przychodzą po opóźnieniu", () => {
    const s = emptyState(); const rules = [{ id: "a", after: "case:1", delayMin: 30, from: "W", text: "t" }, { id: "b", after: "start", delayMin: 0, from: "Z", text: "u" }];
    const t0 = 1_000_000;
    schedule(s, rules, t0); expect(due(s, rules, t0).map((r) => r.id)).toEqual(["b"]); expect(pending(s, rules, t0)).toHaveLength(0);
    s.solvedCases.push(1); schedule(s, rules, t0); expect(pending(s, rules, t0).map((r) => r.id)).toEqual(["a"]);
    expect(due(s, rules, t0 + 31 * 60000).map((r) => r.id)).toEqual(["b", "a"]); expect(unreadCount(s, rules, t0 + 31 * 60000)).toBe(2);
  });
});

describe("trzymanie oktawy", () => {
  it("odczyt o połowę niższy od stabilnego tonu jest poprawiany do tej samej oktawy", () => {
    const s = new PitchSmoother(5);
    [200, 201, 199, 200].forEach((v) => s.push(v));
    expect(s.push(100)).toBeGreaterThan(190);
    expect(s.push(400)).toBeLessThan(210);
  });
});

import { detectDuet } from "../src/engine/duet";
describe("dwa głosy: analiza widma", () => {
  const sr = 44100, N = 8192, binHz = sr / N;
  // syntetyczne widmo w dB: harmoniczne podanych tonów z malejącą energią, tło -90 dB
  const spectrum = (tones: number[]) => { const s = new Float32Array(N / 2).fill(-90); for (const f of tones) for (let k = 1; k <= 5; k++) { const b = Math.round((f * k) / binHz); if (b < s.length) s[b] = Math.max(s[b], -10 - k * 6); } return s; };
  it("jeden głos: f1 bez f2", () => { const r = detectDuet(spectrum([196]), binHz); expect(Math.abs(r.f1! - 196)).toBeLessThan(4); expect(r.f2).toBeNull(); expect(r.fifth).toBe(false); });
  it("kwinta G–D: oba głosy i warunek spełniony", () => { const r = detectDuet(spectrum([196, 294]), binHz); expect(Math.abs(r.f1! - 196)).toBeLessThan(4); expect(Math.abs(r.f2! - 294)).toBeLessThan(5); expect(r.fifth).toBe(true); });
  it("oktawa to nie drugi głos", () => { const r = detectDuet(spectrum([196, 392]), binHz); expect(r.f2).toBeNull(); });
  it("tercja to dwa głosy, ale nie kwinta", () => { const r = detectDuet(spectrum([196, 247]), binHz); expect(r.f2).not.toBeNull(); expect(r.fifth).toBe(false); });
  it("cisza", () => { expect(detectDuet(new Float32Array(N / 2).fill(-100), binHz).f1).toBeNull(); });
});

import { plural } from "../src/ui/views";
describe("odmiana", () => {
  it("po 1 bramie, po 2 bramach, 5 bram, 22 bramy", () => {
    expect(plural(1, "bramie", "bramach", "bramach")).toBe("bramie");
    expect(plural(2, "brama", "bramy", "bram")).toBe("bramy");
    expect(plural(5, "brama", "bramy", "bram")).toBe("bram");
    expect(plural(12, "brama", "bramy", "bram")).toBe("bram");
    expect(plural(22, "brama", "bramy", "bram")).toBe("bramy");
  });
});

import { fillGaps, encodeFill as enc2 } from "../src/engine/cases";
describe("ustalenie z lukami", () => {
  it("ciepło liczy luki, nie pytania", () => {
    const bank = ["a", "b", "c", "d", "e", "f"]; const q = { bank, answerWords: ["a", "c", "e"] };
    expect(fillGaps(q, enc2(bank, ["a", "c", "e"]))).toEqual({ ok: 3, total: 3 });
    expect(fillGaps(q, enc2(bank, ["a", "d", "e"]))).toEqual({ ok: 2, total: 3 });
    expect(fillGaps(q, enc2(bank, ["b", "d", "f"]))).toEqual({ ok: 0, total: 3 });
  });
});

import { sunrise as sr2, sunset as ss2, isNight } from "../src/engine/sun";
describe("słońce nad Sandomierzem", () => {
  it("zachód po wschodzie, noc o północy, dzień w południe", () => {
    const d = new Date("2026-11-16T12:00:00+01:00");
    expect(ss2(d).getTime()).toBeGreaterThan(sr2(d).getTime());
    expect(isNight(new Date("2026-11-16T00:30:00+01:00"))).toBe(true);
    expect(isNight(new Date("2026-11-16T12:00:00+01:00"))).toBe(false);
    expect(isNight(new Date("2026-06-21T20:30:00+02:00"))).toBe(false); // czerwiec: zachód po 20:40
  });
});


describe("list komisarza z cytatem", () => {
  it("cytuje wypełnione ustalenie sprawy 1 z dokładnie jednym słowem z banku zamienionym", () => {
    const c = case01 as unknown as CaseData;
    const q = c.questions.find((x) => x.kind === "fill" && x.bank && x.answerWords)!;
    const parts = q.text.split("___");
    const filled = parts.map((t, i) => t + (i < parts.length - 1 ? q.answerWords![i] : "")).join("");
    const first = filled.split(". ")[0] + ".";
    const letter = (letters as { id: string; text: string }[]).find((l) => l.id === "w-ziel-cyt")!;
    const quote = /„([^”]+)”/.exec(letter.text)![1];
    const swaps = q.answerWords!.flatMap((w) => q.bank!.filter((b) => b !== w).map((b) => [w, b] as const)).filter(([w, b]) => first.replace(w, b) === quote);
    expect(swaps.length).toBe(1);
    expect(swaps[0][0]).toBe("od spodu"); expect(swaps[0][1]).toBe("od góry");
  });
});

// Nazwa fikcyjnej fundacji: jedno źródło (config.fundacjaNazwa). Zmiana: scripts/nazwa-fundacji.mjs.
import cfgJson from "../src/content/config.json";
describe("nazwa fundacji", () => {
  const raw = (g: Record<string, unknown>) => Object.entries(g) as [string, string][];
  const code = raw(import.meta.glob(["../src/ui/*.ts", "../src/engine/*.ts", "../src/app.ts", "../src/main.ts"], { query: "?raw", import: "default", eager: true }));
  const content = raw(import.meta.glob(["../src/content/**/*.json", "../public/fundacja/*.html", "../public/live/rejestr.json"], { query: "?raw", import: "default", eager: true }));
  const name = (cfgJson as { fundacjaNazwa: string }).fundacjaNazwa;
  it("w kodzie widoków nie jest wpisana na sztywno", () => {
    expect(code.length).toBeGreaterThan(10);
    for (const [p, text] of code) expect(text.includes(name), p).toBe(false);
  });
  it("w treści każde „Fundacja + Nazwa Własna” to nazwa z konfiguracji", () => {
    const re = /Fundacj[a-ząćęłńóśźż]+ ((?:[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]+ ?){2,3})/g; let seen = 0;
    for (const [p, text] of content) for (const m of text.matchAll(re)) { seen++; expect(m[1].trim().startsWith(name), `${p}: „${m[0]}”`).toBe(true); }
    expect(seen).toBeGreaterThan(10);
  });
});

// Sprostowanie: szkic po finale. Nie może zdradzać aktu III ani łączyć żyjących badaczy z fikcją.
import sprostowanie from "../src/content/sprostowanie.json";
describe("sprostowanie", () => {
  const all = JSON.stringify(sprostowanie);
  it("każda pozycja ma znany rodzaj i treść", () => {
    for (const i of sprostowanie.items) { expect(Object.keys(sprostowanie.kinds)).toContain(i.kind); expect(i.what.length).toBeGreaterThan(3); expect(i.text.length).toBeGreaterThan(40); }
  });
  it("nie zdradza aktu III i nie wymienia żyjących osób", () => {
    for (const word of ["Walewski", "Kassij", "heptagram", "ojciec", "ojcem", "Florek", "Łutowicz", "2040"]) expect(all.includes(word), word).toBe(false);
  });
  it("nazwa fundacji jest podstawiana, nie wpisana", () => { expect(all.includes("{FUNDACJA}")).toBe(true); });
});

// Seria ze źródeł: zasady pilnuje kod. Każdy odcinek w src/content/seria przechodzi walidację.
import { validateEpisode, scoreClaims, basisLine, type SeriaEpisode } from "../src/engine/seria";
describe("seria ze źródeł", () => {
  const eps = Object.values(import.meta.glob("../src/content/seria/*.json", { eager: true, import: "default" })) as SeriaEpisode[];
  it("każdy odcinek spełnia zasady serii", () => { expect(eps.length).toBeGreaterThan(0); for (const ep of eps) expect(validateEpisode(ep), ep.id).toEqual([]); });
  it("walidacja łapie brak stopki, cytat bez cudzysłowu i brak „nie ustalono”", () => {
    const ep: SeriaEpisode = JSON.parse(JSON.stringify(eps[0]));
    (ep.docs[0] as unknown as { basis?: unknown }).basis = undefined;
    const q = ep.docs.find((d) => d.basis?.kind === "zrodlo")!; q.paragraphs = ["Bez cudzysłowu."];
    ep.claims = ep.claims.filter((c) => c.verdict !== "nie-ustalono");
    const errs = validateEpisode(ep).join(" | ");
    expect(errs).toContain("brak stopki źródłowej"); expect(errs).toContain("dosłownym cytatem"); expect(errs).toContain("nie ustalono");
  });
  it("stopka ma jeden z dwóch początków, a punktacja liczy trafienia", () => {
    const ep = eps[0];
    for (const d of ep.docs) expect(/^(Źródło|Rekonstrukcja redakcji na podstawie): /.test(basisLine(d)), d.id).toBe(true);
    expect(scoreClaims(ep, Object.fromEntries(ep.claims.map((c) => [c.id, c.verdict]))).correct).toBe(ep.claims.length);
    expect(scoreClaims(ep, {}).correct).toBe(0);
  });
  it("odcinki nie używają świata powieści", () => {
    const all = JSON.stringify(eps.map((e) => ({ ...e, status: "" }))); // status mówi o trybie biegłego; treść nie może
    for (const w of ["Aneta", "Zieliński", "Sarama", "Memoria", "biegł", "zawieszk", "Lessu", "Ojciec Mateusz", "Ziarno prawdy"]) expect(all.includes(w), w).toBe(false);
  });
});

// Kody gościa: klient (format, skrót) i pula na serwerze (czysta logika z backend/src/goscie.ts na magazynie w pamięci).
import { looksLikeGuestCode, guestHash, GUEST_ALPHABET } from "../src/engine/gosc";
import { addCodes, redeem, poolInfo, MAX_FAILS_PER_HOUR, type Store } from "../backend/src/goscie";
import chaptersJson from "../src/content/chapters.json";
describe("kody gościa", () => {
  const mem = (): Store & { m: Map<string, unknown> } => { const m = new Map<string, unknown>(); return { m, get: async <T,>(k: string) => m.get(k) as T | undefined, put: async (k, v) => { m.set(k, JSON.parse(JSON.stringify(v))); } }; };
  const A = "a1b2c3d4e5f6", B = "0f0e0d0c0b0a";
  it("format: osiem znaków z cyfrą; słowa z książki nim nie są", () => {
    expect(looksLikeGuestCode("abcd-2345")).toBe(true); expect(looksLikeGuestCode("ABCD 2345")).toBe(true);
    for (const w of ["GOŁĄB", "KRAWĘDŹ", "SIEDMIOBOK", "BIEGŁY", "ABCDEFGH", "ABCD-234", "ABCD-2340", "ABCD-234O"]) expect(looksLikeGuestCode(w), w).toBe(false);
    expect(GUEST_ALPHABET).not.toMatch(/[01OIQV]/);
  });
  it("skrót zgadza się z wektorem kontrolnym skryptu, który kody losuje", async () => {
    expect(await guestHash("abcd-2345")).toBe("df6e5f01dc569f132bd1706d62402f0c0c4a11ee42f93de50391453c101108ae");
  });
  it("jest wyłączone w konfiguracji i otwiera tylko istniejące rozdziały", () => {
    const g = (cfgJson as unknown as { guest: { enabled: boolean; unlockChapters: number[] } }).guest;
    expect(g.enabled).toBe(false);
    for (const n of g.unlockChapters) expect((chaptersJson as { n: number }[]).some((c) => c.n === n)).toBe(true);
  });
  it("pusta pula: każdy kod jest nieznany", async () => {
    const s = mem(); const h = await guestHash("ABCD-2345");
    expect((await redeem(s, A, h, 1000)).status).toBe(404); expect(await poolInfo(s)).toEqual({ total: 0, used: 0 });
  });
  it("kod zużywa pierwsze urządzenie; to samo może wrócić, inne nie", async () => {
    const s = mem(); const h = await guestHash("ABCD-2345"); const h2 = await guestHash("WXYZ-7892");
    expect((await addCodes(s, [h, h2, h])).body).toEqual({ total: 2, used: 0, added: 2 });
    expect((await redeem(s, A, h, 1000)).body).toEqual({ ok: true });
    expect((await redeem(s, A, h, 2000)).body).toEqual({ ok: true, again: true });
    expect((await redeem(s, B, h, 3000)).status).toBe(409);
    expect(await poolInfo(s)).toEqual({ total: 2, used: 1 });
    expect((await addCodes(s, [h])).body).toMatchObject({ total: 2, used: 1, added: 0 }); // ponowne dopisanie nie odświeża zużytego kodu
    expect((await redeem(s, B, h, 4000)).status).toBe(409);
    expect((await redeem(s, B, h2, 5000)).body).toEqual({ ok: true });
  });
  it("odrzuca złe wpisy i ma bezpiecznik na zgadywanie", async () => {
    const s = mem(); const h = await guestHash("ABCD-2345"); await addCodes(s, [h]);
    expect((await redeem(s, "nie-hex", h, 1)).status).toBe(400); expect((await redeem(s, A, "ABCD2345", 1)).status).toBe(400);
    expect((await addCodes(s, ["krótki"])).status).toBe(400); expect((await addCodes(s, "x")).status).toBe(400);
    const wrong = await guestHash("ZZZZ-9999");
    for (let i = 0; i < MAX_FAILS_PER_HOUR; i++) expect((await redeem(s, A, wrong, 10)).status).toBe(404);
    expect((await redeem(s, A, h, 20)).status).toBe(429);            // bezpiecznik trzyma także dobre kody
    expect((await redeem(s, A, h, 20 + 3600001)).body).toEqual({ ok: true }); // po godzinie puszcza
  });
});

import { parsePogoda, parseWisla, fetchMiasto } from "../backend/src/miasto";
describe("pośrednik pogody i Wisły (serwer)", () => {
  const pogoda = { current: { temperature_2m: -3.4, snowfall: 0.2, weather_code: 71 } };
  const wisla = [{ stacja: "Zawichost", stan_wody: "250" }, { stacja: "Sandomierz", stan_wody: "231" }];
  const fetcher = (odp: Record<string, unknown>) => async (url: string) => { const k = Object.keys(odp).find((x) => url.includes(x)); if (!k) throw new Error("brak sieci"); return { ok: true, json: async () => odp[k] }; };
  it("czyta temperaturę, śnieg i wodowskaz Sandomierz", () => {
    expect(parsePogoda(pogoda)).toEqual({ tempC: -3.4, snowing: true });
    expect(parsePogoda({ current: { temperature_2m: 12, snowfall: 0, weather_code: 3 } })).toEqual({ tempC: 12, snowing: false });
    expect(parseWisla(wisla)).toBe(231);
  });
  it("odrzuca odpowiedzi w złym kształcie i wartości spoza zakresu", () => {
    expect(parsePogoda(null)).toBeNull(); expect(parsePogoda({ current: {} })).toBeNull(); expect(parsePogoda("<html>")).toBeNull();
    expect(parseWisla({})).toBeNull(); expect(parseWisla([{ stacja: "Sandomierz", stan_wody: null }])).toBeNull(); expect(parseWisla([{ stacja: "Sandomierz", stan_wody: "99999" }])).toBeNull();
  });
  it("gdy jedno źródło milczy, zostaje poprzednia wartość; gdy milczą oba i nie ma poprzedniej, są puste pola", async () => {
    const now = new Date("2027-01-10T12:00:00Z");
    const oba = await fetchMiasto(null, fetcher({ "open-meteo": pogoda, imgw: wisla }), now);
    expect(oba).toEqual({ tempC: -3.4, snowing: true, wislaCm: 231, at: now.toISOString() });
    const bezWisly = await fetchMiasto(oba, fetcher({ "open-meteo": { current: { temperature_2m: 1, snowfall: 0, weather_code: 0 } } }), now);
    expect(bezWisly).toMatchObject({ tempC: 1, snowing: false, wislaCm: 231 });
    expect(await fetchMiasto(null, fetcher({}), now)).toMatchObject({ tempC: null, snowing: null, wislaCm: null });
  });
});
