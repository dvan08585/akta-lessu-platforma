// Kartki do druku: składa kartkę biblioteczną z aktualnej treści sprawy 1 i drukuje wszystkie docs/do-druku/*.html do PDF (A4).
//   node scripts/druk.mjs
// Wymaga Playwrighta z Chromium (jak test dymny). Niczego nie wysyła.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const DIR = "docs/do-druku";
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// 1. Kartka biblioteczna: szablon + dokumenty sprawy 1 dostępne bez wyjazdu i bez pory dnia.
const tplPath = `${DIR}/biblioteka-sprawa-1.szablon.html`;
if (existsSync(tplPath)) {
  const c = JSON.parse(readFileSync("src/content/cases/01-staromiejskie.json", "utf8"));
  const docs = c.docs.filter((d) => !d.requiresPlace && !d.requiresDawn && !d.requiresNoon);
  const q = c.questions.find((x) => x.kind === "fill");
  const docsHtml = docs.map((d) => `<article class="doc"><h3>${esc(d.title)}</h3><div class="src">${esc(d.source ?? "")}</div>${d.paragraphs.map((p) => `<p>${esc(p)}</p>`).join("")}</article>`).join("\n");
  const form = esc(q.text).replace(/___/g, '<span class="gap"></span>');
  let i = 0; const solved = esc(q.text).replace(/___/g, () => `<strong>${esc(q.answerWords[i++])}</strong>`);
  const bank = [...q.bank].sort((a, b) => a.localeCompare(b, "pl")).map((w) => `<span>${esc(w)}</span>`).join("");
  const out = readFileSync(tplPath, "utf8")
    .replaceAll("{{TYTUL}}", esc(c.title)).replaceAll("{{EPIGRAF}}", esc(c.epigraph ?? ""))
    .replaceAll("{{DOKUMENTY}}", docsHtml).replaceAll("{{FORMULARZ}}", form).replaceAll("{{BANK}}", bank).replaceAll("{{ROZWIAZANIE}}", solved)
    .replaceAll("{{ZAMKNIECIE}}", `<article class="doc"><h3>${esc(c.solutionDoc.title)}</h3><div class="src">${esc(c.solutionDoc.source)}</div>${c.solution.map((p) => `<p>${esc(p)}</p>`).join("")}</article>`)
    .replaceAll("{{ZAMKNIECIE_TYTUL}}", esc(c.solutionDoc.title))
    .replaceAll("{{ILE_DOKUMENTOW}}", String(docs.length)).replaceAll("{{ILE_LUK}}", String(q.answerWords.length));
  writeFileSync(`${DIR}/biblioteka-sprawa-1.html`, "<!-- Plik generowany przez scripts/druk.mjs z szablonu i ze sprawy 1. Nie poprawiaj ręcznie. -->\n" + out);
  console.log(`biblioteka-sprawa-1.html: ${docs.length} dokumenty, ${q.answerWords.length} luk`);
}

// 2. PDF.
let chromium;
try { ({ chromium } = createRequire(import.meta.url)("playwright")); } catch { console.error("Brak Playwrighta: HTML złożony, PDF pominięte."); process.exit(0); }
mkdirSync(`${DIR}/pdf`, { recursive: true });
const browser = await chromium.launch(); const page = await browser.newPage();
for (const f of readdirSync(DIR).filter((x) => x.endsWith(".html") && !x.includes(".szablon."))) {
  await page.goto(pathToFileURL(resolve(DIR, f)).href, { waitUntil: "load" });
  const pdf = `${DIR}/pdf/${f.replace(/\.html$/, ".pdf")}`;
  await page.pdf({ path: pdf, format: "A4", preferCSSPageSize: true, printBackground: false });
  const pages = (readFileSync(pdf, "latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length;
  console.log(`${pdf}: stron ${pages}`);
}
await browser.close();
