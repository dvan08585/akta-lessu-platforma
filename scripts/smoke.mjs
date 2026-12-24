// Test dymny: buduje nic, uruchamia podgląd gotowej kompilacji i przechodzi grę w przeglądarce jak nowy gracz i jak biegły.
// Łapie to, czego nie łapią testy jednostkowe: błąd na ekranie, poziome przewijanie, żądanie do obcego serwera, rozjechany lejek.
//
//   npm run build && npm run smoke
//
// Wymaga Playwrighta z przeglądarką Chromium (npm i -D playwright && npx playwright install chromium).
// Niczego nie wysyła na serwer gry: żądania do niego są w teście blokowane i tylko liczone.
// Część druga używa kodu testowego. Gdy przed premierą kody testowe znikną z config.json, usunąć ją albo przepiąć na kody z rozdziałów.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync } from "node:fs";

let chromium;
try { ({ chromium } = createRequire(import.meta.url)("playwright")); }
catch { console.error("Brak Playwrighta. Zainstaluj: npm i -D playwright && npx playwright install chromium"); process.exit(2); }
if (!existsSync("dist/index.html")) { console.error("Brak dist/. Najpierw: npm run build"); process.exit(2); }

const PORT = 4179, BASE = `http://localhost:${PORT}/akta-lessu-platforma/`;
// Jedyni obcy, do których gra ma prawo się odezwać: własny serwer, pogoda i stan Wisły.
const ALLOWED = [/\.workers\.dev$/, /^api\.open-meteo\.com$/, /^danepubliczne\.imgw\.pl$/];
const fails = []; const ok = (cond, what) => { console.log(`${cond ? "  ok " : "BŁĄD "} ${what}`); if (!cond) fails.push(what); };

// Vite uruchamiany wprost przez node, nie przez npx: inaczej kill() zamyka tylko npx, a serwer podglądu zostaje i trzyma port.
const server = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "preview", "--port", String(PORT), "--strictPort"], { stdio: "ignore" });
const stop = () => { try { server.kill(); } catch { /* już nie żyje */ } };
process.on("exit", stop);
for (let i = 0; i < 40; i++) { try { if ((await fetch(BASE)).ok) break; } catch { /* jeszcze wstaje */ } await new Promise((r) => setTimeout(r, 250)); }

const browser = await chromium.launch();
async function session() {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, locale: "pl-PL", hasTouch: true });
  const page = await ctx.newPage(); const errors = [], foreign = new Set(); let toBackend = 0;
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(m.text().slice(0, 160)); });
  await page.route((u) => u.hostname !== "localhost", (route) => {
    const host = new URL(route.request().url()).hostname;
    if (/\.workers\.dev$/.test(host)) toBackend++;
    if (!ALLOWED.some((re) => re.test(host))) foreign.add(host);
    return route.abort();
  });
  const noScroll = async () => !(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1));
  return { ctx, page, errors, foreign, noScroll, backend: () => toBackend };
}

// 1. Nowy gracz: wejście, pismo, pierwszy dokument, rozwiązanie sprawy 1.
console.log("Nowy gracz");
{
  const s = await session(); const p = s.page; const t0 = Date.now(); let taps = 0;
  await p.goto(BASE, { waitUntil: "load" });
  ok(await p.getByRole("button", { name: "Pomiń" }).isVisible(), "„Pomiń” widoczne od razu");
  await p.getByRole("button", { name: /usłyszeć miasto/ }).click({ timeout: 15000 }); taps++;
  const zone = p.locator(".holdzone"); await zone.waitFor({ timeout: 15000 });
  const box = await zone.boundingBox(); await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.down(); taps++;
  await p.getByRole("button", { name: /Szanowna Pani/ }).waitFor({ timeout: 25000 }); await p.mouse.up();
  await p.getByRole("button", { name: /Szanowna Pani/ }).click(); taps++;
  await p.getByRole("button", { name: "Otwórz akta" }).or(p.getByRole("link", { name: "Otwórz akta" })).first().click(); taps++;
  await p.locator("article.doc").first().waitFor({ timeout: 5000 });
  const secs = (Date.now() - t0) / 1000;
  ok(taps === 4, `pierwszy dokument po 4 stuknięciach (było ${taps})`);
  ok(secs < 40, `pierwszy dokument w mniej niż 40 s (było ${secs.toFixed(1)} s)`);
  ok(await p.getByLabel("Kod z książki").count() === 0, "przed pierwszym dokumentem nikt nie pyta o kod");
  ok(await s.noScroll(), "sprawa 1 bez poziomego przewijania");
  for (const w of ["poniżej 6,1 m", "od spodu", "Halinę", "przed", "biały gołąb z gołębnika grodu", "spod ziemi", "zamknęła ich pod sobą"]) await p.locator(".bank button", { hasText: w }).first().click();
  await p.getByRole("button", { name: "Sprawdź zawieszką" }).click(); await p.waitForTimeout(800);
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem("akta-lessu:v1")));
  ok(Array.isArray(st.solvedCases) && st.solvedCases.includes(1), "sprawa 1 rozwiązana poprawnymi lukami");
  for (const r of ["#/mapa", "#/zeszyt", "#/akta", "#/wiadomosci", "#/ustawienia"]) {
    await p.goto(BASE + r); await p.waitForTimeout(500);
    ok((await p.locator("#tresc").innerText()).trim().length > 40 && (await s.noScroll()), `ekran ${r} ma treść i mieści się w szerokości`);
  }
  for (const r of ["#/sprostowanie", "#/seria/pochodnia", "#/seria/szachy", "#/seria/zamek1656", "#/liczby"]) {
    await p.goto(BASE + r); await p.waitForTimeout(700);
    ok(await p.locator("article.doc, .gatebox").count() === 0, `ekran ${r} zamknięty dla gracza`);
  }
  await p.goto(BASE + "#/akta"); await p.getByLabel("Kod z książki").fill("ABCD-2345"); await p.getByRole("button", { name: "Otwórz" }).first().click(); await p.waitForTimeout(800);
  ok(s.foreign.size === 0, `żadnych żądań do obcych serwerów (${[...s.foreign].join(", ") || "brak"})`);
  ok(s.errors.length === 0, `żadnych błędów na stronie (${s.errors[0] ?? "brak"})`);
  await s.ctx.close();
}

// 2. Tryb biegłego: wszystkie bramy, obrzęd, ekrany testowe.
console.log("Tryb biegłego");
{
  const s = await session(); const p = s.page;
  await p.goto(BASE + "#/akta", { waitUntil: "load" });
  await p.getByLabel("Kod z książki").fill("BIEGŁY"); await p.getByRole("button", { name: "Otwórz" }).first().click(); await p.waitForTimeout(500);
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem("akta-lessu:v1")));
  ok(st.testMode === true, "kod testowy włącza tryb biegłego");
  for (let g = 1; g <= 7; g++) {
    await p.goto(BASE + `#/brama/${g}`); await p.waitForTimeout(600);
    ok((await p.locator("#tresc h2").count()) > 0 && (await s.noScroll()), `brama ${g} otwiera się i mieści w szerokości`);
  }
  for (const [r, sel, min] of [["#/sprostowanie", "article.doc p b", 10], ["#/seria/pochodnia", ".basis", 4], ["#/seria/szachy", ".basis", 4], ["#/seria/zamek1656", ".basis", 4], ["#/protokol", "#tresc h2", 1], ["#/paszport", ".pp-row", 7], ["#/miedzy/siedem-palcow", "#tresc button", 1]]) {
    await p.goto(BASE + r); await p.waitForTimeout(900);
    ok((await p.locator(sel).count()) >= min && (await s.noScroll()), `ekran ${r} kompletny`);
  }
  ok(s.foreign.size === 0, `żadnych żądań do obcych serwerów (${[...s.foreign].join(", ") || "brak"})`);
  ok(s.errors.length === 0, `żadnych błędów na stronie (${s.errors[0] ?? "brak"})`);
  await s.ctx.close();
}

// 3. Bez sieci: jedna wizyta w sieci ma wystarczyć, żeby grę otworzyć i przejść sprawę 1 pod ziemią.
console.log("Bez sieci");
{
  const s = await session(); let p = s.page;
  await p.goto(BASE, { waitUntil: "load" });
  const warmed = await p.waitForFunction(() => localStorage.getItem("akta-lessu:cache"), null, { timeout: 40000 }).then(() => true, () => false);
  ok(warmed, "po pierwszej wizycie pliki gry są w pamięci telefonu");
  await p.close(); await s.ctx.setOffline(true);
  p = await s.ctx.newPage(); const failed = [];
  p.on("requestfailed", (r) => { const u = new URL(r.url()); if (u.hostname === "localhost" && !/version\.json|precache\.json/.test(u.pathname)) failed.push(u.pathname); });
  p.on("pageerror", (e) => failed.push(String(e).slice(0, 120)));
  const opened = await p.goto(BASE, { waitUntil: "load", timeout: 10000 }).then(() => true, () => false);
  ok(opened && await p.getByRole("button", { name: "Pomiń" }).isVisible().catch(() => false), "gra otwiera się bez sieci");
  if (opened) {
    await p.getByRole("button", { name: "Pomiń" }).click();
    await p.getByRole("button", { name: "Otwórz akta" }).or(p.getByRole("link", { name: "Otwórz akta" })).first().click();
    await p.locator("article.doc").first().waitFor({ timeout: 5000 });
    const tabs = p.locator(".doc-nav button:not(.locked)"); for (let i = 1; i < await tabs.count(); i++) await tabs.nth(i).click();
    for (const w of ["poniżej 6,1 m", "od spodu", "Halinę", "przed", "biały gołąb z gołębnika grodu", "spod ziemi", "zamknęła ich pod sobą"]) await p.locator(".bank button", { hasText: w }).first().click();
    await p.getByRole("button", { name: "Sprawdź zawieszką" }).click(); await p.waitForTimeout(800);
    const st = await p.evaluate(() => JSON.parse(localStorage.getItem("akta-lessu:v1")));
    ok(Array.isArray(st.solvedCases) && st.solvedCases.includes(1), "sprawa 1 rozwiązana bez sieci");
    for (const r of ["#/miedzy/ogien", "#/mapa", "#/zeszyt"]) { await p.evaluate((h) => { location.hash = h; }, r); await p.waitForTimeout(700); ok((await p.locator("#tresc").innerText()).trim().length > 40, `ekran ${r} działa bez sieci`); }
    const fonts = await p.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter((f) => f.status === "error").length; });
    ok(fonts === 0, "czcionki dokumentów wczytane z pamięci");
    const reloaded = await p.reload({ waitUntil: "load", timeout: 10000 }).then(() => true, () => false); await p.waitForTimeout(600);
    ok(reloaded && (await p.locator("#tresc").innerText().catch(() => "")).trim().length > 40, "przeładowanie bez sieci nie gubi gry");
  }
  ok(failed.length === 0, `żadnych nieudanych pobrań własnych plików (${failed.slice(0, 3).join(", ") || "brak"})`);
  await s.ctx.close();
}

await browser.close(); stop();
console.log(fails.length ? `\nNIE PRZESZŁO: ${fails.length}\n- ${fails.join("\n- ")}` : "\nTest dymny przeszedł.");
process.exit(fails.length ? 1 : 0);
