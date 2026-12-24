import { h, back } from "./dom";
import { topbar, crumb } from "./views";
import data from "../content/sprostowanie.json";
import type { App } from "../app";

type Kind = keyof typeof data.kinds;

/**
 * Sprostowanie: ostatni dokument po finale. Co w aktach stoi na źródłach, co na tradycji, co zmyślono.
 * SZKIC: do czasu akceptacji autora i lektury historyka widoczny tylko w trybie biegłego (kod testowy).
 * Nie mówi nic o fabule aktu III: dotyczy historii miasta i nauki, nie rozwiązania powieści.
 */
export function viewSprostowanie(app: App): HTMLElement {
  const sec = h("section", { class: "fade-in" }, topbar(app, "#/akta"), crumb("Sprostowanie", "#/akta", "Akta"), h("h2", {}, data.title));
  if (!app.state.testMode) { sec.append(h("p", { class: "muted" }, "Ten dokument dołącza się do akt po ostatniej sprawie."), h("div", { class: "verdict" }, back("Wróć do akt", "#/akta"))); return sec; }
  sec.append(h("div", { class: "callout" }, h("p", {}, data.status)));
  const name = `${app.cfg.fundacjaNazwa}`;
  const doc = h("article", { class: "doc" }, h("h4", { "aria-level": "3" }, "Do akt: wykaz"), h("p", {}, app.state.address === "f" ? data.leadF : data.lead));
  for (const kind of Object.keys(data.kinds) as Kind[]) {
    const items = data.items.filter((i) => i.kind === kind); if (!items.length) continue;
    doc.append(h("h4", { "aria-level": "3", style: "margin-top:1.4rem" }, data.kinds[kind]));
    for (const i of items) doc.append(h("p", {}, h("b", {}, i.what + ". "), i.text.replace("{FUNDACJA}", name)));
  }
  doc.append(h("p", { class: "quote", style: "margin-top:1.4rem" }, data.closing));
  sec.append(doc, h("div", { class: "verdict" }, back("Wróć do akt", "#/akta")));
  return sec;
}
