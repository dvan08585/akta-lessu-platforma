import { h, back } from "./dom";
import { topbar, crumb } from "./views";
import { basisLine, scoreClaims, VERDICTS, VERDICT_LABEL, type ClaimVerdict, type SeriaEpisode } from "../engine/seria";
import type { App } from "../app";

const episodes = Object.values(import.meta.glob("../content/seria/*.json", { eager: true, import: "default" })) as SeriaEpisode[];

/**
 * Odcinek serii ze źródeł: kartki ze stopką („Źródło” albo „Rekonstrukcja redakcji”), potem twierdzenia do trzech szuflad.
 * ODCINEK PRÓBNY: tylko w trybie biegłego. Nic nie zapisuje w stanie gry i nic nie wysyła na serwer.
 */
export function viewSeria(app: App, id: string): HTMLElement {
  const ep = episodes.find((e) => e.id === id);
  const sec = h("section", { class: "fade-in seria" }, topbar(app, "#/akta"), crumb(app.state.testMode && ep ? ep.title : "Akta ze źródeł", "#/akta", "Akta"));
  if (!app.state.testMode || !ep) { sec.append(h("p", { class: "muted" }, ep ? "Tylko w trybie biegłego." : "Nie ma takiego odcinka."), h("div", { class: "verdict" }, back("Wróć do akt", "#/akta"))); return sec; }

  sec.append(h("p", { class: "kicker" }, `${ep.kicker} · ${ep.place}`), h("h2", {}, ep.title), h("p", {}, ep.lead), h("div", { class: "callout" }, h("p", {}, ep.status)));
  sec.append(h("h3", {}, "Kartki"));
  for (const d of ep.docs) {
    sec.append(h("article", { class: `doc ${d.basis.kind === "zrodlo" ? "cytat" : ""}`, id: `kartka-${d.id}` }, h("h4", { "aria-level": "3" }, d.title), ...d.paragraphs.map((p) => h("p", {}, p)), h("div", { class: `basis ${d.basis.kind}` }, basisLine(d))));
  }

  sec.append(h("h3", {}, "Trzy szuflady"));
  const answers: Record<string, ClaimVerdict | undefined> = {};
  const grid = h("div", { class: "grid" }); const rows: { id: string; row: HTMLElement; btns: HTMLButtonElement[]; note: HTMLElement }[] = [];
  const result = h("div", { role: "status", "aria-live": "polite" });
  const closeBtn = h("button", { class: "primary", disabled: true, onclick: close }, "Zamknij ustalenia") as HTMLButtonElement;
  ep.claims.forEach((c, i) => {
    const note = h("p", { class: "faint", style: "margin:0.5rem 0 0" });
    const btns = VERDICTS.map((v) => h("button", { type: "button", "aria-pressed": "false", onclick: () => {
      answers[c.id] = v; btns.forEach((b, j) => b.setAttribute("aria-pressed", String(VERDICTS[j] === v)));
      closeBtn.disabled = ep.claims.some((x) => !answers[x.id]);
    } }, VERDICT_LABEL[v]) as HTMLButtonElement);
    const row = h("div", { class: "q" }, h("div", { class: "qt" }, `${i + 1}. ${c.text}`), h("div", { class: "szuflady", role: "group", "aria-label": c.text }, ...btns), note);
    rows.push({ id: c.id, row, btns, note }); grid.append(row);
  });
  sec.append(grid, h("div", { class: "verdict" }, back("Wróć do akt", "#/akta"), closeBtn), result);

  function close(): void {
    const s = scoreClaims(ep!, answers);
    for (const r of rows) {
      const c = ep!.claims.find((x) => x.id === r.id)!; const title = ep!.docs.find((d) => d.id === c.doc)!.title;
      r.row.classList.toggle("ok", s.per[r.id]); r.btns.forEach((b) => (b.disabled = true));
      r.note.replaceChildren(h("b", {}, `${s.per[r.id] ? "Zgadza się" : "Akta mówią inaczej"}: ${VERDICT_LABEL[c.verdict].toLowerCase()}. `), c.why + " ", h("a", { href: `#kartka-${c.doc}`, onclick: (e: Event) => { e.preventDefault(); document.getElementById(`kartka-${c.doc}`)?.scrollIntoView({ behavior: "smooth", block: "start" }); } }, `(${title})`));
    }
    closeBtn.remove();
    result.replaceChildren(h("article", { class: "doc" }, h("h4", { "aria-level": "3" }, `Zamknięto: ${s.correct} z ${s.total}`), ...ep!.closing.map((p) => h("p", {}, p))),
      h("div", { class: "callout" }, h("div", {}, h("p", {}, h("b", {}, "Zanim ktokolwiek to zobaczy:")), h("ul", { style: "margin:0.4rem 0 0; padding-left:1.1rem" }, ...ep!.todo.map((t) => h("li", {}, t))))));
    result.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  return sec;
}
