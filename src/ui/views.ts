import { h, go, toast, back, next, arrow, isIOS, isStandalone } from "./dom";
import { looksLikeGuestCode, redeemGuest } from "../engine/gosc";
import { renderMap, statusLabel } from "./map";
import { interludesFor } from "./interludes";
import { icon, flint, flintSeed, seal } from "./icons";
import { elementIcon } from "./icons";
import { fetchWisla, monthlyMean, isSnowSeason } from "../engine/wisla";
import { pickDaily, dayKey } from "../engine/daily";
import { track } from "../engine/track";
import { sendEvent, fetchStats, fetchRejestr, sendHum } from "../engine/wspolny";
import { isDawn, nextDawnLabel, sunrise } from "../engine/sun";
import { fetchPogoda } from "../engine/pogoda";
import { due, pending, unreadCount, ensureInbox, schedule } from "../engine/messages";
import type { App } from "../app";
import type { CaseData, Doc } from "../engine/types";
import { evaluate, heatLabel, recordAttempt, encodeFill, GESTURE_OF } from "../engine/cases";
import { halfKey, looksLikeHalfKey, verifyCheck, readingToken, parseReading, expertCode } from "../engine/pair";
import { shareCard, shareText } from "../engine/share";
import { codeMatches, placeFromUrl, releaseDate } from "../engine/unlock";
import { exportCode, importCode, save, reset } from "../engine/state";

export function pendant(heat: 0 | 1 | 2 | 3 | 4, label?: string, seed = 7): HTMLElement {
  return h("span", { class: "pendant", "data-heat": String(heat), "aria-live": "polite" }, flint(44, seed), h("span", { class: "pstate" }, (label ?? `zawieszka: ${heatLabel[heat]}`).replace(/^zawieszka:\s*/, "")));
}

/** Zwrot do biegłego według wybranej formy; bez wyboru: obie formy, jak w piśmie urzędowym. */
export function addr(app: App, f: string, m: string, both = `${f}/${m}`): string { return app.state.address === "f" ? f : app.state.address === "m" ? m : both; }
/** Znacznik rodzaju w treściach JSON: `{forma żeńska|forma męska}` → wybrana forma (bez wyboru: obie, jak w piśmie urzędowym). */
export function fmtWhen(d: Date): string { return `${d.toLocaleDateString("pl-PL", { day: "numeric", month: "long" })}, ${d.toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" })}`; }
/** Wiersz powrotu pod nawigacją: „← Mapa · Brama 4”. Pierwsze wyjście jest na górze, nie po przewinięciu całej sprawy. */
/** Forma zwracania się nieustalona (wejście kodem albo stary zapis): jedna ramka z dwoma przyciskami, znika po wyborze. Bez niej listy drukują obie formy. */
export function addressPrompt(app: App): HTMLElement | null {
  if (app.state.address) return null;
  const pick = (f: "f" | "m") => { app.state.address = f; save(app.state); go(location.hash || "#/mapa"); };
  return h("div", { class: "callout address-ask", role: "note" }, h("span", { class: "ico" }, icon("talk")),
    h("div", {}, h("p", {}, "Komenda musi wiedzieć, jak pisać. Nic poza tym nie zapisujemy."),
      h("div", { class: "verdict choice seg", role: "group", "aria-label": "Forma" }, h("button", { onclick: () => pick("f") }, "Szanowna Pani"), h("button", { onclick: () => pick("m") }, "Szanowny Panie"))));
}
export function crumb(label: string, to = "#/mapa", toLabel = "Mapa"): HTMLElement { return h("p", { class: "crumb" }, h("a", { href: to }, arrow("l"), " " + toLabel), label ? h("span", {}, " · " + label) : null); }
export function addrText(app: App, t: string): string { return t.replace(/\{([^|}]*)\|([^}]*)\}/g, (_, f, m) => addr(app, f, m)); }

export function topbar(app: App, active: string): HTMLElement {
  const nav = h("nav");
  const unread = unreadCount(app.state, app.messages);
  // Ikona z podpisem pod spodem; nieprzeczytane jako plakietka przy ikonie, nigdy w tekście.
  for (const [hash, name, ic] of [["#/mapa", "Mapa", "nav-mapa"], ["#/wiadomosci", "Listy", "nav-listy"], ["#/zeszyt", "Zeszyt", "nav-zeszyt"], ["#/akta", "Akta", "nav-akta"]]) {
    const badge = hash === "#/wiadomosci" && unread ? h("span", { class: "nbadge", "aria-label": `${unread} nieprzeczytane` }, String(unread)) : null;
    nav.append(h("button", { class: "tab" + (active === hash ? " on" : ""), onclick: () => go(hash), "aria-current": active === hash ? "page" : "false" }, h("span", { class: "ico" }, icon(ic), badge), h("span", { class: "lbl" }, name)));
  }
  return h("header", { class: "topbar" }, h("a", { class: "skip-link", href: "#tresc" }, "Do treści"), h("a", { class: "brand", href: "#/" }, app.cfg.title), nav);
}

/** Datownik: miasto żyje, zanim cokolwiek klikniesz. Data, pogoda, Wisła, wschód. Dane dochodzą, gdy są; bez nich zostaje data. */
export function dateline(riverNote?: (cm: number) => string | null): HTMLElement {
  const now = new Date();
  const date = now.toLocaleDateString("pl-PL", { weekday: "long", day: "numeric", month: "long" });
  const sr = sunrise(now).toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" });
  const item = (type: string | null, text: string, cls = "") => h("span", { class: `dl ${cls}` }, type ? icon(type) : null, text);
  const el = h("div", { class: "dateline", role: "group", "aria-label": "Sandomierz dziś" }, item(null, `Sandomierz · ${date}`, "date"), item("sunrise", `wschód ${sr}`));
  fetchPogoda().then((w) => { if (w) el.append(item("temp", `${w.tempC.toFixed(0)}°C${w.snowing ? ", śnieg" : ""}`, "live")); });
  fetchWisla().then((w) => { if (w.live || riverNote) el.append(item("river", `Wisła ${w.cm} cm${w.live ? "" : " (średnia)"}`, "live")); const note = riverNote?.(w.cm); if (note) el.append(h("span", { class: "dl note" }, note)); });
  return el;
}

export function viewIntro(app: App): HTMLElement {
  const solved = app.state.solvedCases.length;
  const letter = h("article", { class: "doc mono letter" },
    h("h4", { "aria-level": "2" }, "Komenda Powiatowa Policji w Sandomierzu"),
    h("div", { class: "src" }, "Zlecenie nr 7/G. Do rąk własnych. Biegły z zakresu geologii, Kraków."),
    h("p", {}, addr(app, "Szanowna Pani,", "Szanowny Panie,", "Szanowna Pani, Szanowny Panie,")),
    h("p", {}, "w związku z postępowaniem w sprawie śmierci prof. W. oraz częściowego zawalenia korytarza pod Wzgórzem Miejskim zwracam się z prośbą o sporządzenie opinii o stabilności podziemi pod siedmioma wzgórzami miasta. Dotychczasowy biegły został wyłączony ze sprawy z powodu konfliktu interesów."),
    h("p", {}, "Materiały źródłowe (odpisy kronik, protokoły, inwentarze, pomiary) będą przekazywane partiami, w kopertach, za pośrednictwem miejskiego programu edukacyjnego, który dysponuje archiwum. Proszę o wnioski w formie ustrukturyzowanej, wzgórze po wzgórzu."),
    h("p", {}, `Nikt w mieście nie ma ${addr(app, "Pani", "Pana")} kwalifikacji.`),
    h("p", {}, "Z poważaniem,"),
    h("p", {}, "kom. Zieliński"),
    h("div", { class: "footer" }, `Przekazano przez: Program edukacyjny „Sandomierz Pod Spodem”. Partner: Fundacja ${app.cfg.fundacjaNazwa}.`));
  return h("section", { class: "intro fade-in" },
    dateline(),
    h("h1", {}, "Akta Lessu"),
    h("p", { class: "quote" }, "Less nie był pyłem. Less był materią, która pamięta. ", h("em", {}, "Jak skóra okładki, jak wosk na pieczęci, jak zapach jabłek w piwnicy.")),
    solved ? null : letter,
    h("p", { class: "muted" }, solved ? "Śledztwo trwa. Mapa pokazuje tylko to, co już wiesz." : app.state.onboarded ? "Zlecenie przyjęte. Pierwsze akta czekają w bramie czwartej." : "Jesteś biegłym. Dostajesz akta. Siedem wzgórz, siedem wniosków."),
    h("div", { class: "cta" },
      solved ? next("Do mapy", "#/mapa") : app.state.onboarded ? next("Otwórz akta", "#/brama/4") : next("Przyjmij zlecenie", "#/brama/4"),
      h("button", { onclick: () => go("#/akta") }, "Mam kod")),
    h("p", { class: "faint colophon" }, "Dodatek do powieści „Siedem Bram Lessu”.", h("br"), "Nic tutaj nie zdradza zakończenia."));
}

export function viewMap(app: App): HTMLElement {
  const sec = h("section", { class: "fade-in" }, topbar(app, "#/mapa"));
  sec.append(h("h2", { class: "sr-only" }, "Mapa"));
  // Nad mapą: rząd odczytów z ikonami (Wisła, pogoda) i jedno zdanie o milczących wzgórzach. Kierunki mówi sama mapa etykietami na krawędziach.
  // Nagłówek mapy mówi tylko o stanie Wisły. Wniosek sprawy 3 (co robi niska woda z kryptami) zostaje w aktach, nie w nagłówku (decyzja autora, 19 XI).
  const wisla = dateline((cm) => { const diff = cm - monthlyMean(); return diff < -40 ? "nisko" : diff > 60 ? "wysoko" : null; });
  // O milczących wzgórzach mapa mówi dopiero, gdy gracz sam tego doświadczył w bramie (odkrycie, nie instrukcja).
  const stillSilent = app.silent.filter((g) => !app.state.readings[String(g)]);
  const legend = app.state.metSilent && stillSilent.length ? h("div", { class: "callout", role: "note" }, h("span", { class: "ico" }, icon("pair")), h("p", {}, `Zawieszka milczy na ${stillSilent.length === 1 ? "wzgórzu" : "wzgórzach"} ${stillSilent.join(" i ")}. Tam dopełnia sprawę cudzy odczyt.`)) : null;
  sec.append(wisla); const ask = addressPrompt(app); if (ask) sec.append(ask); if (legend) sec.append(legend);
  // Dziennik miasta: raz w tygodniu jedno zdanie archiwisty o prawdziwym Sandomierzu trafia do zeszytu (Wisła, temperatura, wschód). Po siedmiu tygodniach gracz ma dziennik pogody miasta, w którym nie był.
  const wk = isoWeek(new Date());
  if (!(app.state.cityWeeks ??= []).includes(wk)) { app.state.cityWeeks.push(wk); save(app.state); Promise.all([fetchWisla(), fetchPogoda()]).then(([w, p]) => {
    if (!w.live && !p) { app.state.cityWeeks = app.state.cityWeeks!.filter((x) => x !== wk); save(app.state); return; }
    const d = new Date(); const date = d.toLocaleDateString("pl-PL", { day: "numeric", month: "long" }); const sr = sunrise(d).toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" });
    app.addNote(`Sandomierz, ${date}: Wisła ${w.cm} cm${w.live ? "" : " (średnia)"}${p ? `, ${p.tempC.toFixed(0)}°C${p.snowing ? ", śnieg" : ""}` : ""}, wschód ${sr}. Zapisano, bo miasto było, zanim ktokolwiek je przeczytał.`, "miasto");
  }).catch(() => { app.state.cityWeeks = app.state.cityWeeks!.filter((x) => x !== wk); save(app.state); }); }
  if (isSnowSeason()) sec.classList.add("snow");
  fetchPogoda().then((w) => { if (w?.snowing) { wisla.append(h("span", { class: "dl note" }, "na Pimpo Limpo są sanki")); sec.classList.add("sanki"); } });
  // Rejestr na żywo (dzień premiery): najpierw backend, potem plik public/live/rejestr.json jako zapas
  const showLive = (j: { active?: boolean; header?: string; lines?: string[]; updatedAt?: string } | null) => {
    if (!j || !j.active || !j.lines) return false;
    const box = h("div", { class: "gatebox live" }, h("h3", {}, j.header ?? "Rejestr na żywo"), h("div", { class: "mono" }, ...j.lines.map((l) => h("p", {}, l))), h("p", { class: "faint" }, `Ostatnia zmiana: ${j.updatedAt ?? "—"}. Rejestr zmienia się co godzinę.`));
    wisla.after(box); return true;
  };
  fetchRejestr(app.cfg.backendUrl).then((j) => { if (!showLive(j)) fetch(import.meta.env.BASE_URL + "live/rejestr.json", { cache: "no-store" }).then((r) => r.json()).then(showLive).catch(() => { /* cisza */ }); });
  // Statystyki społeczności nie stoją na mapie (decyzja autora, 22 XI): jedna linia jest w protokole biegłego.
  sec.append(renderMap({
    map: app.map, chapters: app.chapters, state: app.state,
    isUnlocked: (n) => app.isUnlocked(n), gateStatus: (n) => app.gateStatus(n),
    onCursor: (n) => { app.state.chapterCursor = n; save(app.state); },
  }));
  const list = h("div", { class: "gates-list" });
  for (const g of app.map.gates) { // kolejność jak na mapie, stała: otwarcie bramy nie przestawia listy
    const st = app.gateStatus(g.n);
    const c = app.caseForGate(g.n);
    list.append(h("div", { class: "gate-row", "data-status": st, role: "button", tabindex: "0", onclick: () => go(`#/brama/${g.n}`), onkeydown: (e: Event) => { if ((e as KeyboardEvent).key === "Enter" || (e as KeyboardEvent).key === " ") { e.preventDefault(); go(`#/brama/${g.n}`); } } },
      h("span", { class: "n" }, String(g.n)),
      h("span", { class: "t" }, g.name, h("small", {}, st === "locked" ? (c?.title ?? "") : `${g.element}${c && c.title.toLowerCase() !== g.element ? " · " + c.title : ""}`)),
      h("span", { class: "s" }, st === "locked" && c ? lockedWhy(app, c) : st === "solved" && app.awaitingGesture(g.n) ? "czeka na gest" : statusLabel(st) + (app.state.metSilent && app.isSilentFor(g.n) && st !== "locked" ? " · milczy" : ""))));
  }
  sec.append(app.state.sawFooter ? h("h3", {}, "Rejestr statusów — ", h("a", { href: import.meta.env.BASE_URL + "fundacja/", style: "color:var(--blood)" }, `Fundacja ${app.cfg.fundacjaNazwa}`)) : h("h3", {}, "Rejestr statusów"), list);
  sec.append(dailyBox(app));
  if (app.state.solvedCases.length >= 3) { const nb = newsletterBox(app, "Trzy bramy za tobą. Kolejne akta przyjdą w terminie z kalendarza; jeśli zostawisz adres, dostaniesz je pierwszego dnia, razem z dokumentem, którego nie ma na stronie."); if (nb) sec.append(nb); }
  // Między sprawami zostają tylko rozmowy. Gesty bram są pod rozwiązaniem bramy; apokryfy w zeszycie; laboratorium poza grą.
  const talks = interludesFor(app).filter((i) => i.place === "rozmowa");
  if (talks.length) {
    const il = h("div", { class: "gates-list" });
    for (const i of talks) {
      const done = app.state.interludesDone.includes(i.id);
      il.append(h("div", { class: "gate-row inter", role: "button", tabindex: "0", "data-status": done ? "solved" : "open", onclick: () => go(`#/miedzy/${i.id}`), onkeydown: (e: Event) => { if ((e as KeyboardEvent).key === "Enter" || (e as KeyboardEvent).key === " ") { e.preventDefault(); go(`#/miedzy/${i.id}`); } } },
        h("span", { class: "ico" }, icon(i.type)), h("span", { class: "t" }, i.title, h("small", {}, "rozmowa, jedno kłamstwo")), h("span", { class: "s" }, done ? "rozpoznane" : "")));
    }
    sec.append(h("div", { class: "interludes-group" }, h("h3", {}, "Rozmowy"), il));
  }
  // Poza aktami: Amor, Kompas, Widmo, Lustro, Ton dolny. Zwinięte, żeby mapa nie była menu; otwarte, gdy jest coś nowego.
  const apo = interludesFor(app).filter((i) => i.place === "apokryf");
  if (apo.length) {
    const il = h("div", { class: "gates-list" });
    const row = (id: string, type: string, title: string, sub: string, status: string, done: boolean) => il.append(h("div", { class: "gate-row inter", role: "button", tabindex: "0", "data-status": done ? "solved" : "open", onclick: () => go(`#/miedzy/${id}`), onkeydown: (e: Event) => { if ((e as KeyboardEvent).key === "Enter" || (e as KeyboardEvent).key === " ") { e.preventDefault(); go(`#/miedzy/${id}`); } } }, h("span", { class: "ico" }, icon(type)), h("span", { class: "t" }, title, h("small", {}, sub)), h("span", { class: "s" }, status)));
    // Amor jako jeden wiersz (następne nieprzeczytane spotkanie), reszta po jednym
    const amor = apo.filter((i) => i.type === "amor"); const amorDone = amor.filter((i) => app.state.interludesDone.includes(i.id)).length; const nextAmor = amor.find((i) => !app.state.interludesDone.includes(i.id)) ?? amor[amor.length - 1];
    if (amor.length) row(nextAmor.id, "amor", "Amor", `${amor.length} ${plural(amor.length, "spotkanie", "spotkania", "spotkań")} · pies`, amorDone ? `${amorDone}/${amor.length}` : "", amorDone === amor.length);
    for (const i of apo.filter((i) => i.type !== "amor")) { const done = app.state.interludesDone.includes(i.id); row(i.id, i.type, i.title, i.type === "compass" ? "na miejscu, w Sandomierzu" : i.type === "spectro" ? "patrz, nie słuchaj" : i.type === "mirror" ? "lustro" : "słuchawki", done ? "przebyte" : "", done); }
    const fresh = apo.filter((i) => !app.state.interludesDone.includes(i.id)).length;
    const det = h("details", { class: "interludes-group beyond" }, h("summary", {}, h("h3", {}, "Poza aktami"), h("span", { class: "s" }, fresh ? `${fresh} ${plural(fresh, "nowa", "nowe", "nowych")}` : "")), il);
    if (fresh) det.setAttribute("open", "");
    sec.append(det);
  }
  return sec;
}

/** Polska liczba mnoga: 1 brama, 2–4 bramy, 5+ bram; po 1 bramie, po 2 bramach. */
export function plural(n: number, one: string, few: string, many: string): string {
  const m10 = n % 10, m100 = n % 100;
  if (n === 1) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}
function lockedWhy(app: App, c: CaseData): string {
  const need = c.requires.solvedCases ?? 0;
  if (app.passed() < need) return `po ${need} ${plural(need, "bramie", "bramach", "bramach")}`;
  const rel = c.requires.release ? releaseDate(app.cfg, c.requires.release) : null;
  if (rel && rel.getTime() > Date.now()) return `od ${rel.toLocaleDateString("pl-PL", { day: "numeric", month: "long" })}`;
  return "kod z książki";
}

export function viewGate(app: App, n: number): HTMLElement {
  const g = app.map.gates.find((x) => x.n === n);
  const sec = h("section", { class: "fade-in" }, topbar(app, "#/mapa"));
  if (!g) { sec.append(h("p", {}, "Nie ma takiej bramy.")); return sec; }
  const c = app.caseForGate(n);
  const st = app.gateStatus(n);
  app.archiveFallback(); // pierwszy odczyt z archiwum od razu, nie dopiero po przeładowaniu
  sec.append(crumb(`Brama ${n}`));
  const head = () => h("p", { class: "kicker" }, `Brama ${n} · ${g.name}`); // żywioł odsłania dopiero otwarta sprawa
  const silentHere = !!c && app.isSilentFor(n);
  if (!c) {
    sec.append(head(), h("h2", {}, g.silent ? "Zawieszka milczy." : "Status: nieznany"),
      h("p", { class: "muted" }, g.silent ? "Na tym wzgórzu zawieszka nie reaguje. Nie dlatego, że nie ma tu bramy." : "Ta sprawa otworzy się później. Mapa jest psychograficzna, nie kartograficzna."),
      back());
    return sec;
  }
  if (st === "locked") {
    const rel = c.requires.release ? releaseDate(app.cfg, c.requires.release) : null;
    const need = c.requires.solvedCases !== undefined && app.passed() < c.requires.solvedCases
      ? `Ta sprawa otwiera się po ${c.requires.solvedCases} ${plural(c.requires.solvedCases, "przebytej bramie", "przebytych bramach", "przebytych bramach")}. Masz ${app.passed()}.`
      : rel && rel.getTime() > Date.now()
        ? `Te akta przyjdą ${rel.toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric" })}, za ${Math.ceil((rel.getTime() - Date.now()) / 864e5)} ${plural(Math.ceil((rel.getTime() - Date.now()) / 864e5), "dzień", "dni", "dni")}. Wcześniej otwiera je tylko kod z rozdziału ${c.requires.chapter}.`
        : `Ta sprawa wymaga rozdziału ${c.requires.chapter}.`;
    sec.append(head(), h("h2", {}, c.title), h("p", { class: "muted" }, need),
      h("div", { class: "verdict" }, app.now().getTime() >= new Date(app.cfg.premiereDate).getTime() ? next("Wpisz kod z książki", "#/akta") : null, back())); // każda podstrona kończy się tym samym przyciskiem; okruszek u góry jest skrótem, nie zamiennikiem
    return sec;
  }
  if (c.sealed) {
    const wait = h("p", { class: "muted" }, "Otwieram akta…"); sec.append(head(), h("h2", {}, c.title), wait);
    app.unsealCase(c.n).then((ok) => { if (ok) { go(`#/brama/${n}`); return; } wait.replaceWith(h("p", { class: "muted" }, `Akta są zapieczętowane. Otwiera je kod z rozdziału ${c.requires.chapter} albo dzień publikacji${c.requires.release && releaseDate(app.cfg, c.requires.release) ? ` (${releaseDate(app.cfg, c.requires.release)!.toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric" })})` : ""}.`), h("div", { class: "verdict" }, next("Wpisz kod z książki", "#/akta"), back("Mapa"))); });
    return sec;
  }
  if (silentHere && !app.state.metSilent) { app.state.metSilent = true; save(app.state); }
  if (silentHere) sec.append(h("div", { class: "gatebox silent-box" }, h("p", { class: "kicker" }, "Zawieszka milczy"),
    h("p", { class: "muted" }, "Na tym wzgórzu twoja zawieszka nie reaguje. Dokumenty czytasz i wniosek ustalasz bez niej. Odczyt z karty innego biegłego dopełnia sprawę: dodaje linię, której nie ma w aktach. Pierwszy odczyt przychodzi z archiwum programu od razu; następny, jeśli nikt nie przyjdzie w trzy doby."),
    readingBox(app, n)));
  return viewCase(app, c, sec);
}

/** Zapis na listę: formularz POST do dostawcy (adres w config). Bez adresu nic się nie pokazuje. Nie znamy e-maila, znamy tylko fakt zapisu. */
export function newsletterBox(app: App, why: string): HTMLElement | null {
  const nl = app.cfg.newsletter;
  if (!nl.action || app.state.subscribed) return null;
  const input = h("input", { type: "email", name: nl.fieldName, placeholder: "twój e-mail", required: true, "aria-label": "E-mail", style: "text-transform:none;letter-spacing:0" }) as HTMLInputElement;
  const form = h("form", { action: nl.action, method: nl.method, target: "_blank", class: "row" }, input, h("button", { type: "submit" }, "Zapisz"));
  form.addEventListener("submit", () => { app.state.subscribed = true; save(app.state); track("signup"); toast("Dziękuję. Akta przyjdą pocztą."); });
  return h("div", { class: "gatebox newsletter" }, h("h3", {}, "Akta pocztą"), h("p", { class: "muted" }, why), form, h("p", { class: "faint" }, "Jeden list na nową sprawę. Zero reklam. Wypisanie jednym kliknięciem."));
}

/** Mikro-akta: jeden dokument, jedno pytanie, to samo dla wszystkich tego dnia. */
export function dailyBox(app: App): HTMLElement {
  const m = pickDaily(app.mikro);
  const key = dayKey();
  const done = app.state.daily[key];
  const doc = h("article", { class: "doc hand" }, h("h4", { "aria-level": "3" }, m.title), h("p", {}, addrText(app, m.doc)));
  const box = h("div", { class: "gatebox daily" }, h("h3", {}, "Mikro-akta na dziś"), doc);
  if (done !== undefined) {
    doc.append(h("span", { class: `stamp ${done ? "" : "cold"}`, "aria-label": done ? "rozpoznane" : "nie dziś" }, done ? "Rozpoznane" : "Nie dziś"));
    box.append(h("p", { class: "next-daily" }, "Następne: jutro"));
    return box;
  }
  // Pytanie dopiero po dotknięciu: mapa nie ma wyglądać jak quiz.
  const ask = h("button", { class: "next" }, "Ustal ", arrow("r")); // obrysowany przycisk ze strzałką, nie samo słowo
  ask.addEventListener("click", () => {
    const opts = h("div", { class: "opts", role: "radiogroup" });
    m.options.forEach((o, i) => { const inp = h("input", { type: "radio", name: "daily", value: String(i) }); const lab = h("label", {}, inp, addrText(app, o)); inp.addEventListener("change", () => { opts.querySelectorAll("label").forEach((l) => l.classList.remove("checked")); lab.classList.add("checked"); }); opts.append(lab); });
    const btn = h("button", { class: "primary" }, "Sprawdź");
    btn.addEventListener("click", () => {
      const el = box.querySelector<HTMLInputElement>('input[name="daily"]:checked'); if (!el) { toast("Wybierz odpowiedź."); return; }
      const ok = Number(el.value) === m.answer; app.state.daily[key] = ok; save(app.state); track("daily", { ok: ok ? 1 : 0 });
      box.replaceWith(dailyBox(app)); toast(ok ? "Zawieszka ciepła." : "Zawieszka zimna. Jutro następne.");
    });
    ask.replaceWith(h("div", { class: "q" }, h("div", { class: "qt" }, addrText(app, m.q)), opts), btn);
  });
  box.append(ask);
  return box;
}

export function readingBox(app: App, hill?: number): HTMLElement {
  const input = h("input", { type: "text", placeholder: "odczyt biegłego", "aria-label": "Odczyt cudzej zawieszki", style: "text-transform:none;letter-spacing:0.1em" }) as HTMLInputElement;
  const btn = h("button", { class: "primary" }, "Przyjmij");
  btn.addEventListener("click", async () => {
    const r = parseReading(input.value);
    if (!r || !(await verifyCheck(r.token))) { toast("To nie jest odczyt zawieszki. Siedem znaków, cyfra wzgórza na początku."); return; }
    if (hill && r.hill !== hill) { toast(`Ten odczyt jest z wzgórza ${r.hill}, nie ${hill}.`); return; }
    const own = await readingToken(app.state.seed, r.hill);
    if (own === r.token) { toast("To twoja własna zawieszka. Ona tu milczy."); return; }
    if (!app.silent.includes(r.hill)) { toast(`Na wzgórzu ${r.hill} twoja zawieszka reaguje sama. Odczyt niepotrzebny.`); return; }
    app.state.readings[String(r.hill)] = r.token; save(app.state); sendEvent(app.cfg.backendUrl, app.state, { type: "reading_back", gate: r.hill }); // lejek: odczyt odwzajemniony
    app.addNote(`Odczyt cudzej zawieszki na wzgórzu ${r.hill}: ${r.token}.`, "mapa 5/7");
    toast(`Wzgórze ${r.hill} odpowiada. Cudzym ciepłem.`); go(`#/brama/${r.hill}`);
  });
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") btn.click(); });
  return h("div", { class: "gatebox" }, h("h3", {}, "Odczyt cudzej zawieszki"), h("div", { class: "row" }, input, btn));
}

function docEl(app: App, d: Doc): HTMLElement {
  const el = h("article", { class: `doc ${d.style ?? ""}` }, h("h4", { "aria-level": "3" }, d.title), h("div", { class: "src" }, d.source));
  if (d.requiresNoon && new Date().getHours() !== 12 && !app.state.testMode) {
    el.append(h("p", { class: "dawn-locked" }, "Czytelne tylko między dwunastą a pierwszą, kiedy dzwon Piotr uderza dwanaście razy. Wróć w południe."));
    return el;
  }
  if (d.requiresDawn && !isDawn() && !app.state.testMode) {
    el.append(h("p", { class: "dawn-locked" }, `Litery są na papierze, ale czytelne tylko o świcie: od wschodu słońca przez godzinę. Najbliższy wschód nad Sandomierzem: ${nextDawnLabel()}. Wróć wtedy, z telefonem.`));
    el.append(h("p", { class: "faint" }, "Berbeć zobaczył znak o świcie. W dzień nikt nie uwierzy."));
    return el;
  }
  for (const p of d.paragraphs) el.append(anchored(app, d, addrText(app, p)));
  if (d.audio) {
    const audio = h("audio", { controls: true, preload: "none", src: import.meta.env.BASE_URL + d.audio }) as HTMLAudioElement;
    // Synestezja jako interfejs: ton, którego nie słychać, czuć w dłoni.
    audio.addEventListener("play", () => { try { navigator.vibrate?.([120, 880, 120, 880, 120, 880]); } catch { /* brak API */ } });
    el.append(h("div", { class: "audio" }, audio, h("div", { class: "src" }, "Jeśli nic nie słyszysz, połóż telefon na dłoni.")));
  }
  const footer = d.footer ?? app.cfg.footer;
  if (footer) { el.append(h("div", { class: `footer ${app.state.sawFooter ? "seen" : ""}` }, footer)); el.classList.add("stamped"); } // pieczęć z klasy, nie z :has()
  return el;
}

function visibleDocs(app: App, c: CaseData): Doc[] {
  return c.docs.filter((d) => !d.requiresPlace || app.state.placeVisits.includes(d.requiresPlace));
}

const MONTHS = ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień"];

export function viewCase(app: App, c: CaseData, sec: HTMLElement): HTMLElement {
  const solvedAlready = app.state.solvedCases.includes(c.n);
  const unstable = app.state.unstableGates.includes(c.gate);
  // Nadtytuł (brama i wzgórze) + tytuł + motto. Podtytuł sprawy nie powtarza wzgórza: zostaje tylko to, czego nie ma w nadtytule.
  const g = app.map.gates.find((x) => x.n === c.gate);
  const sub = c.subtitle.split(" · ").filter((part) => !(g && (part.includes(g.name.replace("Wzgórze ", "")) || part.startsWith("żywioł")))).join(" · ");
  sec.append(h("div", { class: "case-head" }, h("div", {}, h("p", { class: "kicker" }, `Brama ${c.gate} · ${g?.name ?? ""}`), h("h2", {}, c.title), h("p", { class: "muted" }, [g ? `żywioł: ${g.element}` : "", sub].filter(Boolean).join(" · "))), g ? h("span", { class: "el-icon", "aria-hidden": "true" }, elementIcon(g.element)) : null));
  sec.append(h("p", { class: "faint epigraph" }, addrText(app, c.epigraph)));
  // Luki przed dokumentami: gracz widzi, czego ma szukać, zanim zacznie czytać (pretesting). Bank i wypełnianie są niżej, po aktach.
  if (!solvedAlready) for (const q of c.questions) if (q.kind === "fill" && q.bank) {
    const parts = q.text.split("___");
    sec.append(h("article", { class: "doc mono formularz" }, h("h4", { "aria-level": "3" }, "Ustalenie biegłego: do wypełnienia"), h("div", { class: "src" }, "Formularz programu. Luki wypełnia biegły po lekturze akt (niżej)."),
      h("p", {}, ...parts.flatMap((t, i) => (i < parts.length - 1 ? [t, h("span", { class: "blank" }, "\u00a0".repeat(9))] : [t]))),
      q.gapNotes ? h("p", { class: "faint" }, Object.entries(q.gapNotes).map(([k, v]) => `luka ${k}: ${v}`).join(" · ")) : null));
  }

  // Dokumenty: nawigacja zakładkami, jeden na ekran (telefon).
  const docs = visibleDocs(app, c);
  const docNav = h("div", { class: "doc-nav", role: "tablist" });
  const docBox = h("div");
  const show = (i: number) => {
    docBox.replaceChildren(docEl(app, docs[i]));
    docNav.querySelectorAll("button:not(:disabled)").forEach((b, j) => b.setAttribute("aria-current", String(i === j)));
  };
  // Zakładki w kolejności akt. Dokument „tylko na miejscu" zostaje na swoim miejscu, ale nieaktywny: pokazuje, nie tłumaczy.
  for (const d of c.docs) {
    const i = docs.indexOf(d);
    // Dokument „tylko na miejscu": zakładka wyblakła, ale dotknięcie tłumaczy, gdzie i jak go otworzyć (kod QR u strażnika / w lokalu), zamiast milczeć.
    docNav.append(i >= 0 ? h("button", { role: "tab", onclick: () => show(i) }, d.title.replace("Dokument ", "")) : h("button", { role: "tab", class: "locked", "aria-disabled": "true", onclick: () => { docBox.replaceChildren(h("article", { class: "doc hand" }, h("h4", { "aria-level": "3" }, d.title), h("div", { class: "src" }, d.source), h("p", {}, "Ta kartka nie przyjdzie pocztą. Leży tam, gdzie została napisana. W Sandomierzu, w tym miejscu, jest kod: zeskanuj go telefonem, a dokument otworzy się tutaj. Nie jest potrzebny do ustalenia. Jest nagrodą za drogę."))); docNav.querySelectorAll("button").forEach((b) => b.setAttribute("aria-current", "false")); } }, d.title.replace("Dokument ", "")));
  }
  show(0);
  sec.append(h("h3", {}, "Dokumenty"), docNav, docBox);

  const solutionBox = h("div");
  if (unstable) { renderBuried(); return sec; }
  if (c.type === "decision") { renderDecision(); if (solvedAlready) renderSolution(1); return sec; }
  if (c.type === "pair") { renderPair(); if (solvedAlready) renderSolution(1); return sec; }

  // Pytania (deduction)
  const saved = app.state.answers[c.id] ?? [];
  const grid = h("div", { class: "grid" });
  c.questions.forEach((q, qi) => {
    const block = h("div", { class: "q", id: `q-${qi}` }, h("div", { class: "qt" }, `${qi + 1}. ${q.text}`));
    if (q.kind === "month") {
      const sel = h("select", { name: q.id, "aria-label": q.text }) as HTMLSelectElement;
      sel.append(h("option", { value: "0" }, "wybierz miesiąc"));
      MONTHS.forEach((m, i) => sel.append(h("option", { value: String(i + 1) }, m)));
      if (saved[qi] >= 1) sel.value = String(saved[qi]);
      const line = h("p", { class: "month-line" });
      const shareBtn = h("button", { class: "ghost", style: "display:none" }, "Udostępnij swój miesiąc");
      const showLine = () => {
        const m = Number(sel.value);
        if (m >= 1 && q.monthLines?.[m - 1]) {
          line.replaceChildren(h("span", {}, q.monthLines[m - 1] + " "), h("em", {}, q.monthClosing ?? ""));
          app.state.month = m; save(app.state); shareBtn.style.display = "";
        } else { line.replaceChildren(); shareBtn.style.display = "none"; }
      };
      shareBtn.addEventListener("click", async () => {
        const m = Number(sel.value);
        const text = `Martyrologium, Sandomierz. Mój miesiąc: ${MONTHS[m - 1]}.\n„${q.monthLines![m - 1]} ${q.monthClosing ?? ""}”\n${app.cfg.share.hashtag} ${app.cfg.share.url}#/brama/2`;
        const r = await shareText(text); toast(r === "shared" ? "Udostępniono." : r === "copied" ? "Skopiowano do schowka." : "Nie udało się.");
      });
      sel.addEventListener("change", showLine); showLine();
      block.append(sel, line, shareBtn);
    } else if (q.kind === "fill" && q.bank) {
      // Zdanie z lukami i bank słów (Golden Idol): stuknij słowo, wchodzi w pierwszą wolną lukę; stuknij lukę, żeby ją opróżnić.
      const parts = q.text.split("___"); const nSlots = parts.length - 1; const chosen: (string | null)[] = Array(nSlots).fill(null);
      // zapisane luki (zakodowane jako jedna liczba) wracają do zdania, np. po rozpoznaniu bramy
      if (saved[qi] > 0) { const N = q.bank.length + 1; let v = saved[qi]; for (let k = 0; k < nSlots; k++) { const i = v % N; v = Math.floor(v / N); chosen[k] = i > 0 ? q.bank[i - 1] : null; } }
      const sentence = h("p", { class: "fill" }); const bank = h("div", { class: "bank" });
      const hidden = h("input", { type: "hidden", name: q.id, value: "0" }) as HTMLInputElement;
      const render = () => {
        sentence.replaceChildren();
        parts.forEach((t, k) => {
          // interpunkcja tuż po luce (przecinek, kropka) zostaje przy niej: luka i znak to jedna niełamliwa jednostka
          const lead = k > 0 ? (t.match(/^[,.;:!?)]+/)?.[0] ?? "") : "";
          if (lead) { sentence.lastElementChild?.append(lead); t = t.slice(lead.length); }
          sentence.append(t);
          if (k < nSlots) { const slot = h("button", { class: `slot ${chosen[k] ? "set" : ""}`, type: "button", "aria-label": chosen[k] ? `Luka ${k + 1}: ${chosen[k]}, dotknij, by wyczyścić` : `Luka ${k + 1}, pusta`, onclick: () => { chosen[k] = null; render(); } }, chosen[k] ?? "\u00a0"); sentence.append(h("span", { class: "nw" }, slot)); }
        });
        bank.querySelectorAll("button").forEach((b) => { (b as HTMLButtonElement).disabled = chosen.includes(b.textContent); });
        hidden.value = String(encodeFill(q.bank!, chosen.map((w) => w ?? "")));
      };
      q.bank.forEach((w) => bank.append(h("button", { type: "button", onclick: () => { const k = chosen.indexOf(null); if (k >= 0) { chosen[k] = w; render(); } } }, w)));
      sentence.prepend(h("span", { class: "qn" }, `${qi + 1}. `));
      block.replaceChildren(sentence, bank, hidden);
      // przywróć zapis
      if (saved[qi] > 0) { let v = saved[qi]; const N = q.bank.length + 1; for (let k = 0; k < nSlots; k++) { const i = v % N; v = Math.floor(v / N); chosen[k] = i ? q.bank[i - 1] : null; } }
      render();
    } else {
      const options = q.kind === "reject" ? docs.map((d) => `${d.title}: ${d.source.length > 90 ? d.source.slice(0, 88) + "…" : d.source}`) : q.options;
      const opts = h("div", { class: "opts", role: "radiogroup", "aria-label": q.text });
      options.forEach((o, oi) => {
        const input = h("input", { type: "radio", name: q.id, value: String(oi) }) as HTMLInputElement;
        if (saved[qi] === oi) input.checked = true;
        const lab = h("label", { class: input.checked ? "checked" : "" }, input, o);
        input.addEventListener("change", () => { opts.querySelectorAll("label").forEach((l) => l.classList.remove("checked")); lab.classList.add("checked"); });
        opts.append(lab);
      });
      block.append(opts);
    }
    grid.append(block);
  });
  sec.append(h("h3", { class: "ustal" }, "Ustal"), grid);

  const fs = flintSeed(app.state.seed); const pend = pendant(0, undefined, fs);
  const verdictText = h("p", { class: "verdict-text muted", "aria-live": "polite" }, "Wypełnij luki i sprawdź. Kamień grzeje od tego, co się zgadza; nie mówi, co nie.");
  // Karta zawieszki: kamień, stan i słowo zawieszki obok, przycisk pod spodem. Jeden element, nie trzy rzucone pod tekstem.
  const result = h("div", { class: "pendant-card" }, h("div", { class: "pc-row" }, pend, h("div", { class: "pc-text" }, h("p", { class: "kicker" }, "Zawieszka"), verdictText)));
  const btn = h("button", { class: "primary" }, "Sprawdź zawieszką") as HTMLButtonElement;
  btn.addEventListener("click", async () => {
    const answers = c.questions.map((q) => {
      if (q.kind === "month") { const el = sec.querySelector<HTMLSelectElement>(`select[name="${q.id}"]`); return el ? Number(el.value) : 0; }
      if (q.kind === "fill") { const el = sec.querySelector<HTMLInputElement>(`input[type="hidden"][name="${q.id}"]`); return el ? Number(el.value) : 0; }
      const el = sec.querySelector<HTMLInputElement>(`input[name="${q.id}"]:checked`); return el ? Number(el.value) : -1;
    });
    const fillIncomplete = c.questions.some((q, i) => q.kind === "fill" && q.bank && (() => { let v = answers[i]; const N = q.bank!.length + 1; const n = q.text.split("___").length - 1; for (let k = 0; k < n; k++) { if (v % N === 0) return true; v = Math.floor(v / N); } return false; })());
    if (answers.some((a) => a < 0) || fillIncomplete || c.questions.some((q, i) => q.kind === "month" && answers[i] < 1)) { toast("Odpowiedz na wszystkie pytania. Zawieszka nie reaguje na puste miejsca."); return; }
    app.state.answers[c.id] = answers;
    // Zawieszka stygnie minutę między próbami: czas na powrót do dokumentów, nie na zgadywanie przez eliminację.
    const last = (app.state.attempts[c.id] ?? []).slice(-1)[0]?.at ?? 0; const wait = 60000 - (Date.now() - last);
    if (wait > 0 && !app.state.testMode) { verdictText.textContent = `Zawieszka jeszcze stygnie. Wróć do dokumentów; spróbuj za ${Math.ceil(wait / 1000)} s.`; return; }
    const v = evaluate(c, answers);
    recordAttempt(app.state, c, v);
    save(app.state);
    const cold = c.gate === 5; // Brama Zamkowa: żywioł zimno. Zawieszka ziębi zamiast grzać.
    pend.replaceWith(pendant(v.heat, cold ? `zawieszka: ${["zimna", "zimniejsza", "lodowata", "parzy zimnem", "zamarza"][v.heat]}` : undefined, fs));
    if (v.solved) { verdictText.textContent = "Pulsuje. Wszystko się zgadza."; lockAnswers(); renderSolution((app.state.attempts[c.id] ?? []).length || 1); }
    else {
      const tries = (app.state.attempts[c.id] ?? []).length;
      const rejectMissed = c.questions.some((q, i) => q.kind === "reject" && !v.perQuestion[i]);
      verdictText.textContent = rejectMissed
        ? "Zawieszka zimna. Z pięcioma stronami nic się nie zgadza. Najpierw odrzuć tę, która kłamie."
        : `Zawieszka ${heatLabel[v.heat]}. Coś się nie zgadza. Zawieszka nie mówi co: wróć do dokumentów.${tries >= 5 ? " Każde słowo ustalenia ma swoje zdanie w aktach. Szukaj zdania, nie słowa." : ""}`;
      toast(`Zawieszka: ${heatLabel[v.heat]}.`);
    }
  });
  result.append(h("div", { class: "pc-actions" }, btn));
  sec.append(result, solutionBox);
  /** Po rozpoznaniu bramy ustalenie zostaje jako tekst: luki zamrożone, bank i przycisk znikają, zawieszka pulsuje. */
  function lockAnswers() {
    grid.querySelectorAll(".q").forEach((el) => el.classList.add("ok"));
    grid.querySelectorAll<HTMLElement>(".bank, select, .opts").forEach((el) => (el.style.display = "none"));
    grid.querySelectorAll<HTMLButtonElement>("button.slot").forEach((b) => { b.disabled = true; b.classList.add("locked"); });
    btn.remove(); result.setAttribute("data-done", "");
    // Wypełnione Ustalenie jako dokument z pieczęcią (informacja zwrotna: gracz widzi całe zdanie, które ustalił)
    if (!sec.querySelector(".doc.ustalenie")) for (const q of c.questions) if (q.kind === "fill" && q.bank && q.answerWords) {
      const parts = q.text.split("___");
      const art = h("article", { class: "doc mono stamped ustalenie" }, h("h4", { "aria-level": "3" }, "Ustalenie biegłego"), h("div", { class: "src" }, "Wypełnione. Przyjęte do rejestru programu."),
        h("p", {}, ...parts.flatMap((t, i) => (i < parts.length - 1 ? [t, h("strong", {}, q.answerWords![i] ?? "")] : [t]))));
      result.insertAdjacentElement("beforebegin", art);
    }
    // po rozpoznaniu formularz z lukami znika: wypełnione ustalenie jest dokumentem wyżej, a puste lub cudze słowa w lukach myliły
    grid.style.display = "none"; sec.querySelector("h3.ustal")?.remove(); sec.querySelectorAll(".doc.formularz").forEach((e) => e.remove());
  }
  if (solvedAlready) { pend.replaceWith(pendant(4, undefined, fs)); verdictText.textContent = "Pulsuje. Brama rozpoznana."; lockAnswers(); renderSolution((app.state.attempts[c.id] ?? []).length || 1); }
  return sec;

  function renderDecision() {
    const d = c.decision!;
    const box = h("div", { class: "decision" }, h("p", { class: "quote" }, addrText(app, d.prompt)),
      h("p", { class: "faint" }, "To nie jest pytanie. To jest decyzja. Brama, którą otworzysz, zostaje w twojej karcie na zawsze, a droga do siódmej będzie wtedy dłuższa."));
    const open = h("button", {}, d.open);
    const leave = h("button", {}, d.leave);
    open.addEventListener("click", () => {
      if (d.correct === "open") { markSolved(); renderSolution(1); return; }
      if (!app.state.unstableGates.includes(c.gate)) app.state.unstableGates.push(c.gate);
      app.addNote(`Brama ${c.gate}: otwarto. Status: niestabilna.`, "decyzja");
      save(app.state); box.remove(); renderBuried();
    });
    leave.addEventListener("click", () => {
      if (d.correct === "leave") { markSolved(); box.remove(); renderSolution(1); return; }
      toast("Zawieszka milczy."); 
    });
    box.append(h("div", { class: "verdict" }, open, leave));
    if (!solvedAlready) sec.append(box);
    sec.append(solutionBox);
  }

  function renderBuried() {
    const d = c.decision!;
    const art = h("div", { class: "buried" });
    for (const p of d.buried) art.append(h("p", {}, addrText(app, p)));
    const cover = h("div", { class: "less-cover" });
    const box = h("div", { class: "buried-wrap" }, art, cover);
    sec.append(h("h3", {}, "Status: niestabilna"), box, h("p", { class: "faint" }, "Ta brama zostanie w twojej karcie jako ▲. Na zawsze. Liczy się jako przebyta, ale droga do siódmej będzie dłuższa: tam zabraknie ci jednego oddechu i będziesz potrzebować dwóch osób."),
      back());
    requestAnimationFrame(() => box.classList.add("go"));
  }

  function renderPair() {
    const p = c.pair!;
    const needTwo = app.state.unstableGates.length > 0;
    const box = h("div", { class: "pair" }, h("p", { class: "quote" }, addrText(app, needTwo ? p.promptUnstable : p.prompt)));
    const mine = h("span", { class: "mono" }, "…");
    halfKey(app.state.seed).then((k) => (mine.textContent = k));
    box.append(h("p", { class: "muted" }, "Twoja połowa klucza: ", mine, ". Jest też w twojej karcie udostępnienia."));
    const input = h("input", { type: "text", placeholder: needTwo ? "DWIE POŁOWY, PO SPACJI" : "POŁOWA KLUCZA DRUGIEJ OSOBY", "aria-label": "Połowa klucza drugiej osoby", style: "text-transform:none;letter-spacing:0.1em" }) as HTMLInputElement;
    const btn = h("button", { class: "primary" }, "Oddychaj razem");
    btn.addEventListener("click", async () => {
      const parts = input.value.trim().toLowerCase().split(/[\s,;]+/).filter(Boolean);
      const own = await halfKey(app.state.seed);
      if (parts.length < (needTwo ? 2 : 1)) { toast(needTwo ? "Brama pod Żmigrodem stoi otwarta. Tym razem potrzeba dwóch oddechów." : "Wpisz połowę klucza z czyjejś karty."); return; }
      for (const v of parts) {
        if (!looksLikeHalfKey(v) || !(await verifyCheck(v))) { toast("To nie jest połowa klucza. Siedem znaków, z czyjejś karty, nie zmyślone."); return; }
        if (v === own) { toast(addrText(app, p.refuse)); return; }
      }
      if (new Set(parts).size !== parts.length) { toast("Dwa razy ten sam oddech to jeden oddech."); return; }
      app.addNote(`Brama ${c.gate}: oddech we ${needTwo ? "troje" : "dwoje"}. Klucze: ${parts.join(", ")}.`, "para");
      box.remove(); renderRegister();
    });
    const ask = h("button", { onclick: async () => { const own = await halfKey(app.state.seed); const r = await shareText(`${p.ask}\n${own}\n${app.cfg.share.url}#/brama/${c.gate}`); toast(r === "shared" ? "Wysłano." : r === "copied" ? "Skopiowano prośbę do schowka." : "Nie udało się."); } }, "Poproś kogoś");
    // Druga droga: dwoje ludzi przy jednym stole. Pięć palców dwojga na siedmiu punktach jednego telefonu przez trzy sekundy.
    const together = app.state.interludesDone.includes("siedem-palcow")
      ? h("button", { class: "body", onclick: () => { app.addNote(`Brama ${c.gate}: pięć palców dwojga, jeden telefon.`, "para"); box.remove(); renderRegister(); } }, "Oddychaliśmy razem. Pięć palców dwojga →")
      : h("a", { class: "btn", href: "#/miedzy/siedem-palcow" }, "Albo: druga osoba obok, pięć palców dwojga na jednym telefonie");
    box.append(h("div", { class: "row" }, input, btn), h("div", { class: "verdict" }, ask, together));
    if (!solvedAlready) sec.append(box);
    sec.append(solutionBox);
  }

  /** Jedyna decyzja, która jest całą puentą: wpisać siódmą pozycję do rejestru Fundacji, czy zostawić pustą. */
  function renderRegister() {
    const p = c.pair!;
    const reg = h("article", { class: "doc mono" }, h("h4", { "aria-level": "3" }, "Rejestr statusów"), h("div", { class: "src" }, `Fundacja ${app.cfg.fundacjaNazwa}. Do uzupełnienia przez biegłego.`));
    for (const line of p.register.split("\n")) reg.append(h("p", {}, line.startsWith("1.") && app.state.unstableGates.includes(1) ? "1. Punkt 1, Brama Pierwsza (Wzg. Żmigrodzkie): otwarty przez biegłego (niestabilny)" : line));
    const yes = h("button", {}, p.yes);
    const no = h("button", { class: "primary" }, p.no);
    const box = h("div", { class: "pair" }, reg, h("p", { class: "quote" }, addrText(app, p.registerQuestion)), h("div", { class: "verdict" }, no, yes));
    yes.addEventListener("click", () => { toast(p.yesRefused); yes.classList.add("shake"); });
    no.addEventListener("click", () => {
      app.state.leftSeventhEmpty = true; app.state.finaleAt = Date.now(); sendEvent(app.cfg.backendUrl, app.state, { type: "seventh_empty" }); markSolved(); app.addNote("Siódma pozycja: pusta. Zostawiona.", "finał"); box.remove();
      // Ciało kończy to, co zaczęło: telefon ekranem w dół na dwadzieścia sekund. Less opada. Dopiero potem ostatnie zdanie.
      const dark = h("div", { class: "facedown" }, h("p", {}, "Połóż telefon ekranem w dół."), h("p", { class: "faint" }, "Dwadzieścia sekund. Less opada."));
      sec.insertBefore(dark, solutionBox);
      let down = 0, iv: number | undefined; let sensor = false;
      const onOrient = (e: DeviceOrientationEvent) => { sensor = true; const faceDown = e.beta !== null && e.gamma !== null && Math.abs(e.beta) > 150; down = faceDown ? down + 1 : 0; };
      try { addEventListener("deviceorientation", onOrient); } catch { /* */ }
      let t = 0;
      iv = window.setInterval(() => { t += 1; if ((sensor ? down >= 40 : t >= 40)) { clearInterval(iv); removeEventListener("deviceorientation", onOrient); dark.remove(); renderSolution(1); } }, 500);
    });
    sec.insertBefore(box, solutionBox);
  }

  function markSolved() {
    if (!app.state.solvedCases.includes(c.n)) app.state.solvedCases.push(c.n);
    const list = app.state.attempts[c.id] ?? []; list.push({ at: Date.now(), correct: 1, total: 1 }); app.state.attempts[c.id] = list;
    save(app.state);
  }

  function renderSolution(tries: number) {
    if (!solvedAlready) { track("case_solved", { gate: c.gate, tries }); sendEvent(app.cfg.backendUrl, app.state, { type: "solved", gate: c.gate }); }
    if (c.gate === 5 && !app.state.sawFooter) { app.state.sawFooter = true; save(app.state); }
    const gestureId = GESTURE_OF[c.gate];
    const gestureDoneNow = !gestureId || app.state.interludesDone.includes(gestureId) || app.state.testMode;

    // 1. Rozwiązanie: proza.
    const sol = h("div", { class: "solution fade-in" });
    if (c.solutionDoc) { const art = h("article", { class: `doc ${c.solutionDoc.style ?? "hand"}` }, h("h4", { "aria-level": "3" }, c.solutionDoc.title), h("div", { class: "src" }, c.solutionDoc.source)); for (const p of c.solution) art.append(h("p", {}, addrText(app, p))); sol.append(art); }
    else for (const p of c.solution) sol.append(h("p", {}, addrText(app, p)));
    if (c.pair) for (const p of c.pair.finale) sol.append(h("p", { class: "finale" }, addrText(app, p)));

    // 2. Jeden blok: stan bramy, nagroda jako link tekstowy, karta (tylko gdy prawdziwa), dwa przyciski.
    const tail = h("div", { class: "next-step" });
    tail.append(h("p", { class: "kicker" }, gestureDoneNow ? "Brama przebyta" : "Brama rozpoznana"));
    if (!gestureDoneNow) tail.append(h("p", { class: "muted" }, "Dokumenty się zgadzają. Żeby przejść bramę, potrzebne jest ciało, nie papier."));
    if (c.reward) {
      const r = app.rewards[c.reward.file];
      if (r) {
        const art = h("article", { class: "doc hand", style: "display:none" }, h("h4", { "aria-level": "3" }, r.title), h("div", { class: "src" }, r.note));
        for (const p of r.paragraphs) art.append(h("p", {}, addrText(app, p)));
        const open = h("a", { href: "#", class: "reward-link", onclick: (e: Event) => { e.preventDefault(); art.style.display = ""; open.remove(); } }, r.title);
        tail.append(h("p", { class: "muted" }, "Nagroda · ", open), art);
      }
    }
    if (gestureDoneNow) {
      const build = async () => {
        const hk = app.passed() >= 6 ? await halfKey(app.state.seed) : undefined;
        const ex = app.state.leftSeventhEmpty ? await expertCode(app.state.seed, app.state.finaleAt ?? Date.now()) : undefined;
        const readings = await Promise.all(app.solvedGates().filter((g) => !app.silent.includes(g) && g !== 7).map((g) => readingToken(app.state.seed, g)));
        return shareCard({ solved: app.solvedGates(), unstable: app.state.unstableGates, silent: app.silent.filter((g) => !app.state.readings[String(g)]), attempts: tries, streak: 0, url: app.cfg.share.url, hashtag: app.cfg.share.hashtag, passed: app.passed(), halfKey: hk, readings, expert: ex });
      };
      const pre = h("pre", {}, "…"); build().then((card) => (pre.textContent = card));
      tail.append(pre, h("div", { class: "verdict" },
        h("button", { class: "primary", onclick: async () => { track("share", { gate: c.gate }); const r = await shareText(await build()); toast(r === "shared" ? "Udostępniono." : r === "copied" ? "Skopiowano do schowka." : "Nie udało się. Zaznacz i skopiuj."); } }, "Zostaw ślad"),
        back()));
    } else {
      tail.append(h("div", { class: "verdict" }, next("Przejdź bramę ciałem", `#/miedzy/${gestureId}`, "body"), back("Później")));
    }
    solutionBox.replaceChildren(sol, tail);
    if (!solvedAlready) { app.addNote(`Brama ${c.gate} rozpoznana: ${c.title}.`, `próby: ${tries}`); for (const t of filledFindings(c)) app.addNote(t, `ustalenie, sprawa ${c.n}`); } // ustalenie trafia do zeszytu: list komisarza odsyła do niego
    sol.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

export function viewNotebook(app: App): HTMLElement {
  const sec = h("section", { class: "fade-in notebook" }, topbar(app, "#/zeszyt"), h("h2", { class: "sr-only" }, "Zeszyt"));
  sec.append(h("p", { class: "muted" }, `Przebyte bramy: ${app.passed()}/7${app.state.unstableGates.length ? ` · niestabilne: ${app.state.unstableGates.join(", ")}` : ""}`));
  if (!app.state.notebook.length) sec.append(h("p", { class: "faint" }, "Pusty. Geolożka szukała nazwy."));
  for (const e of [...app.state.notebook].reverse()) {
    sec.append(h("div", { class: "entry" }, h("div", { class: "meta" }, `${fmtWhen(new Date(e.at))} · ${e.meta}`), h("div", {}, e.text)));
  }
  const code = exportCode(app.state);
  const pre = h("pre", { class: "mono", style: "white-space:pre-wrap;word-break:break-all;display:none" }, code);
  const inp2 = h("input", { type: "text", placeholder: "kod wznowienia", "aria-label": "Kod wznowienia", style: "text-transform:none;letter-spacing:0" }) as HTMLInputElement;
  const b2 = h("button", { class: "primary", onclick: () => { const st = importCode(inp2.value); if (!st) { toast("Nieprawidłowy kod."); return; } Object.assign(app.state, st); save(app.state); toast("Wznowiono."); go("#/mapa"); } }, "Wznów");
  // Pieczęć biegłego: siedmiobok z nacięciami z tego samego ziarna, co kod wznowienia. Zrzut ekranu jest paszportem w bibliotece.
  sec.append(h("div", { class: "gatebox sealbox" }, h("h3", {}, "Pieczęć biegłego"), h("div", { class: "seal-row" }, seal(app.solvedGates().filter((g) => gestureDoneFor(app, g)), app.state.unstableGates, app.state.seed),
    h("p", { class: "muted" }, "Siedem nacięć, po jednym na bramę. Pełne są przebyte, przekreślone otwarte siłą. Pasy w środku są z twojego ziarna, więc ta pieczęć jest tylko twoja. Zrzut ekranu wystarczy za paszport w bibliotece. ", h("a", { href: "#/paszport" }, "Paszport bram do druku."), " ", h("a", { href: "#/protokol" }, "Protokół biegłego: stan na dziś.")))));
  const b2box = h("div", { class: "gatebox resume" }, h("h3", {}, "Wznowienie"), h("p", { class: "muted" }, "Przeglądarka może zapomnieć tę stronę. Kod nie. Po każdej przebytej bramie skopiuj go i zapisz tam, gdzie trzymasz notatki."),
    isIOS() && !isStandalone() ? h("div", { class: "callout", role: "note" }, h("span", { class: "ico" }, icon("nav-zeszyt")), h("p", {}, "Na iPhonie Safari kasuje zapis strony po siedmiu dniach bez wizyty. To zasada Apple, nie gry. Zapis zostaje, jeśli dodasz stronę do ekranu początkowego (Udostępnij, potem „Do ekranu początkowego”). Inaczej trzymaj kod wznowienia poza grą.")) : null,
    h("div", { class: "verdict" }, h("button", { class: "primary", onclick: async () => { try { await navigator.clipboard.writeText(code); toast("Skopiowano kod wznowienia."); } catch { pre.style.display = ""; toast("Zaznacz i skopiuj ręcznie."); } } }, "Skopiuj kod")), pre,
    h("p", { class: "muted", style: "margin-top:1.2rem" }, "Masz kod z innego urządzenia?"), h("div", { class: "row" }, inp2, b2));
  sec.append(b2box);
  return sec;
}

export function viewAkta(app: App): HTMLElement {
  const sec = h("section", { class: "fade-in" }, topbar(app, "#/akta"), h("h2", { class: "sr-only" }, "Akta"));
  // Klucz 1: kod z książki
  const input = h("input", { type: "text", placeholder: "kod z rozdziału", "aria-label": "Kod z książki", autocomplete: "off", autocapitalize: "characters" }) as HTMLInputElement;
  const btn = h("button", { class: "primary" }, "Otwórz");
  btn.addEventListener("click", async () => {
    const val = input.value.trim(); if (!val) return;
    if (app.cfg.testCodeHash && (await codeMatches(val, app.cfg.testCodeHash))) {
      app.state.testMode = true; app.state.unlockedChapters = app.chapters.map((c) => c.n); save(app.state);
      toast("Tryb biegłego: wszystkie bramy otwarte, zawieszka reaguje wszędzie."); input.value = ""; go("#/mapa"); return;
    }
    if (app.cfg.doneCodeHash && (await codeMatches(val, app.cfg.doneCodeHash))) {
      app.state.testMode = true; app.state.unlockedChapters = app.chapters.map((c) => c.n);
      app.state.solvedCases = app.cases.map((c) => c.n); app.state.sawFooter = true;
      app.state.interludesDone = Array.from(new Set([...app.state.interludesDone, ...Object.values(GESTURE_OF)]));
      save(app.state); toast("Tryb końca: wszystkie sprawy i gesty zaliczone."); input.value = ""; go("#/mapa"); return;
    }
    let hit: number | null = null;
    for (const ch of app.chapters) if (ch.codeHash && (await codeMatches(val, ch.codeHash))) { hit = ch.n; break; }
    if (hit === null && app.cfg.guest?.enabled && looksLikeGuestCode(val)) {
      const r = await redeemGuest(app.cfg.backendUrl, app.state, val);
      if (r !== "ok") { toast(r === "used" ? "Ten kod otworzył już akta na innym urządzeniu." : r === "busy" ? "Za dużo prób naraz. Spróbuj za godzinę." : r === "offline" ? "Nie mogę sprawdzić kodu. Potrzebna sieć." : "Zawieszka zimna. To nie ten kod."); return; }
      for (const n of app.cfg.guest.unlockChapters) if (!app.state.unlockedChapters.includes(n)) app.state.unlockedChapters.push(n);
      save(app.state); app.addNote("Otwarto akta kodem gościa.", "klucz: kod"); track("code", { guest: 1 });
      const gc = app.cases.find((x) => app.cfg.guest!.unlockChapters.includes(x.requires.chapter ?? -1));
      toast(gc ? `Kod gościa przyjęty. Sprawa „${gc.title}” (brama ${gc.gate}) jest otwarta.` : "Kod gościa przyjęty."); input.value = ""; go(gc ? `#/brama/${gc.gate}` : "#/mapa"); return;
    }
    if (hit === null) { toast("Zawieszka zimna. To nie ten kod."); return; }
    if (!app.state.unlockedChapters.includes(hit)) { app.state.unlockedChapters.push(hit); app.state.chapterCursor = Math.max(app.state.chapterCursor, hit); save(app.state); }
    app.addNote(`Otwarto ${hit === 0 ? "Prolog" : "rozdział " + hit} kodem z książki.`, "klucz: kod"); track("code", { chapter: hit });
    for (const sc of app.cases.filter((x) => x.sealed && x.requires.chapter === hit)) await app.unsealCase(sc.n, val);
    // Co ten kod realnie zmienia: która sprawa i co ją jeszcze blokuje.
    const c = app.cases.find((x) => x.requires.chapter === hit);
    let msg = `Otwarto: ${hit === 0 ? "Prolog" : "R." + hit}.`;
    if (c) {
      const need = c.requires.solvedCases ?? 0; const have = app.passed();
      if (app.isSilentFor(c.gate)) msg += ` Sprawa „${c.title}” (brama ${c.gate}) czeka: tam twoja zawieszka milczy, potrzebny odczyt z cudzej karty.`;
      else if (have < need) msg += ` Sprawa „${c.title}” (brama ${c.gate}) otworzy się po ${need} przebytych bramach, masz ${have}. Kod zdjął tylko datę.`;
      else msg += ` Sprawa „${c.title}” (brama ${c.gate}) jest otwarta.`;
    }
    toast(msg); input.value = ""; go(c && !app.isSilentFor(c.gate) && app.passed() >= (c.requires.solvedCases ?? 0) ? `#/brama/${c.gate}` : "#/mapa");
  });
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") btn.click(); });
  sec.append(h("div", { class: "gatebox" }, h("h3", {}, "Klucz pierwszy: kod z książki"), h("p", { class: "muted" }, "Każdy rozdział kończy się siedmiobokiem i jednym słowem. Wpisz je tutaj."), h("div", { class: "row" }, input, btn)));

  // Klucz 2: czas. Jeden kalendarz: sprawy jako odcinki. Rozdziały otwierają się kodem albo razem ze sprawą.
  const box2 = h("div", { class: "gatebox" }, h("h3", {}, "Klucz drugi: czas"));
  const upcoming = app.cases.filter((c) => c.requires.release && !app.state.solvedCases.includes(c.n)).map((c) => ({ c, d: releaseDate(app.cfg, c.requires.release!) })).filter((x) => x.d && x.d.getTime() > app.now().getTime()).sort((a, b) => a.d!.getTime() - b.d!.getTime());
  if (upcoming.length) box2.append(h("p", { class: "muted" }, `Najbliższe akta: sprawa „${upcoming[0].c.title}”, ${upcoming[0].d!.toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric" })}. Potem co tydzień.`));
  else box2.append(h("p", { class: "muted" }, "Wszystko, co można otworzyć czasem, jest otwarte."));
  sec.append(box2);

  // Klucz 3: miejsce
  const qr = placeFromUrl(location.search);
  const box3 = h("div", { class: "gatebox" }, h("h3", {}, "Klucz trzeci: miejsce"), h("p", { class: "muted" }, qr ? `Jesteś przy punkcie „${qr}”. Zapisano w zeszycie.` : "Kody QR w Sandomierzu otwierają dokumenty, których nie ma w trybie domowym."));
  if (app.state.placeVisits.length) box3.append(h("p", { class: "faint" }, `Odwiedzone punkty: ${app.state.placeVisits.join(", ")}`));
  if (qr || app.state.placeVisits.length || app.state.solvedCases.length) sec.append(box3);

  // Klucz czwarty: mapa 5/7
  const silentTxt = app.state.metSilent && app.silent.length ? `Twoja zawieszka milczy na wzgórzach ${app.silent.join(" i ")}. ` : "";
  const have = Object.keys(app.state.readings).map(Number);
  if (app.state.metSilent || have.length) sec.append(h("div", { class: "gatebox" }, h("h3", {}, "Klucz czwarty: odczyt"),
    h("p", { class: "muted" }, `${silentTxt}Nikt nie ma pełnej mapy sam. Odczyty z kart innych biegłych otwierają to, co u ciebie milczy.${have.length ? ` Masz odczyty: ${have.join(", ")}.` : ""}`),
    readingBox(app)));

  // Klucz piąty: kod biegłego po rozstrzygnięciu siódmej pozycji (dowód z datą do Rejestru biegłych w bibliotece)
  if (app.state.leftSeventhEmpty) {
    if (!app.state.finaleAt) { app.state.finaleAt = Date.now(); save(app.state); } // stary zapis sprzed pola: data ustalona raz, nie co dobę
    const codeEl = h("code", { class: "expert-code" }, "…");
    expertCode(app.state.seed, app.state.finaleAt ?? Date.now()).then((c) => { codeEl.textContent = c; });
    sec.append(h("div", { class: "gatebox" }, h("h3", {}, "Klucz piąty: kod biegłego"),
      h("p", { class: "muted" }, "Siedem bram rozstrzygniętych. Ten kod jest dowodem: bez imienia, z datą. Okazany w bibliotece w Sandomierzu albo wysłany organizatorowi daje wpis do Rejestru biegłych pod wybranym pseudonimem."),
      h("p", {}, codeEl),
      h("div", { class: "verdict" }, h("button", { class: "primary", onclick: async () => { try { await navigator.clipboard.writeText(codeEl.textContent ?? ""); toast("Skopiowano kod biegłego."); } catch { toast("Zaznacz i skopiuj ręcznie."); } } }, "Skopiuj"), h("a", { class: "btn ghost", href: "#/protokol" }, "Protokół biegłego"))));
  }
  { const nb = newsletterBox(app, "Nowe sprawy przychodzą co tydzień. Adres = akta pierwszego dnia."); if (nb) sec.append(nb); }

  sec.append(h("p", { class: "faint", style: "margin-top:1.2rem" }, h("a", { href: "#/zlecenie" }, "Pismo komisarza (zlecenie) do ponownego przeczytania"), " · ", h("a", { href: "#/paszport" }, "Paszport bram do druku"), app.state.testMode ? h("span", {}, " · ", h("a", { href: import.meta.env.BASE_URL + "regulamin/", target: "_blank" }, "Regulamin konkursu (wersja robocza, przed prawnikiem)"), " · ", h("a", { href: "#/sprostowanie" }, "Sprostowanie (szkic, tryb biegłego)"), " · ", h("a", { href: "#/seria/pochodnia" }, "Akta ze źródeł: pochodnia"), " · ", h("a", { href: "#/seria/szachy" }, "szachy"), ", ", h("a", { href: "#/seria/zamek1656" }, "zamek 1656")) : null)); // publicznie dopiero po opinii prawnika
  sec.append(h("p", { class: "faint build" }, `wersja ${__BUILD__}`));
  sec.append(h("p", { class: "faint", style: "margin-top:2rem" }, h("a", { href: "#/ustawienia" }, "Ustawienia: światło, forma, narzędzia, zaczęcie od nowa →")));
  return sec;
}

/** Co robi z tobą ta gra: bez obietnic, ze źródłami. */
export function viewBody(app: App): HTMLElement {
  const sec = h("section", { class: "fade-in" }, topbar(app, "#/akta"), h("h2", {}, "Co robi z tobą ta gra"));
  const P = (t: string) => h("p", {}, t);
  const S = (t: string, href: string) => h("li", {}, h("a", { href, target: "_blank", rel: "noopener" }, t));
  sec.append(
    P("Kilka scen prosi twoje ciało o coś, czego zwykle nie robisz: nucisz, oddychasz wolniej, trzymasz ręce nieruchomo, słuchasz dwoma uszami naraz. Nie obiecujemy, że to leczy. Piszemy, co o tym wiadomo."),
    h("h3", {}, "Oddech (Woda)"),
    P("Oddech w tempie około sześciu na minutę synchronizuje rytm serca z oddechem i daje największą zmienność rytmu serca. Przegląd badań z 2018 roku i metaanaliza z 2024 roku na 1133 osobach wiążą wolny oddech z niższym napięciem i stresem. Scena „Woda” prowadzi dokładnie to tempo: pięć sekund wdech, pięć wydech, siedem razy i siedem sekund ciszy."),
    h("h3", {}, "Nucenie (Płyta Chladniego)"),
    P("Nucenie zwiększa ilość tlenku azotu w nosie kilkunastokrotnie w porównaniu ze zwykłym wydechem (badanie na dziesięciu osobach z 2002 roku). Czy to ma znaczenie dla zdrowia, nie wiadomo. Wiadomo, że nucenie to wydłużony wydech przez nos, czyli znów wolny oddech."),
    h("h3", {}, "Dudnienie różnicowe (Ton dolny)"),
    P("Dwa tony w dwóch uszach dają wrażenie falowania o częstotliwości równej ich różnicy, które nie istnieje w żadnym uchu osobno: wyjmij jedną słuchawkę i zniknie. Przy czterech hercach różnicy słychać je wyraźnie, przy osiemnastu zostaje drżenie na granicy percepcji. Metaanaliza 22 badań z 2019 roku znalazła mały do średniego efekt na uwagę, pamięć i lęk, ale wyniki zależą od częstotliwości i czasu, a nowsze przeglądy są sprzeczne. „Ton dolny” ma 18 Hz, bo tyle ma dron pod Sandomierzem w książce. Nie wprowadza w żaden „stan”. Pozwala usłyszeć coś, czego głośnik nie odda."),
    h("h3", {}, "Bezruch (Zimno)"),
    P("Trzydzieści sekund uwagi na własne ręce. Nie nazywamy tego medytacją. Działa lepiej bez nazwy."),
    h("h3", {}, "Zdziwienie"),
    P("Badania nad doświadczeniem zdumienia (ang. awe) wiążą je z niższym stresem i większą życzliwością wobec innych. Cała ta gra jest o tym, żeby zdziwić się czymś, co masz w kieszeni albo w gardle."),
    h("h3", {}, "Ostrożnie"),
    P("Dudnienia i migające obrazy mogą przeszkadzać osobom z padaczką lub migreną: pomiń „Ton dolny”, jeśli to ciebie dotyczy. Dźwięk i obraz z mikrofonu i kamery liczą się w telefonie i nigdzie nie są wysyłane."),
    h("h3", {}, "Źródła"),
    h("ul", { class: "faint" },
      S("Zaccaro i in. 2018, wolny oddech, przegląd systematyczny", "https://www.frontiersin.org/articles/10.3389/fnhum.2018.00353/full"),
      S("Metaanaliza wolnego oddechu 2024, n = 1133", "https://link.springer.com/article/10.1007/s12671-023-02294-2"),
      S("Weitzberg i Lundberg 2002, nucenie i tlenek azotu", "https://pubmed.ncbi.nlm.nih.gov/12119224/"),
      S("Garcia-Argibay i in. 2019, metaanaliza dudnień różnicowych", "https://pubmed.ncbi.nlm.nih.gov/30073406/"),
      S("Keltner i Haidt 2003, Approaching awe", "https://doi.org/10.1080/02699930302297")),
    back());
  return sec;
}

/** Listy od postaci: przychodzą z opóźnieniem po zdarzeniach w grze. Czekanie można pominąć (Lifeline). */
export function viewInbox(app: App): HTMLElement {
  schedule(app.state, app.messages); save(app.state);
  const inbox = ensureInbox(app.state);
  const arrived = due(app.state, app.messages).reverse();
  const fresh = new Set(arrived.filter((m) => !inbox.read.includes(m.id)).map((m) => m.id));
  for (const m of arrived) if (!m.reply && fresh.has(m.id)) inbox.read.push(m.id); // list bez pytania jest przeczytany z chwilą otwarcia; nawigacja liczy po tym
  const sec = h("section", { class: "fade-in inbox" }, topbar(app, "#/wiadomosci"), h("h2", { class: "sr-only" }, "Listy"));
  { const ask = addressPrompt(app); if (ask) sec.append(ask); }
  const waiting = pending(app.state, app.messages);
  if (!arrived.length && !waiting.length) sec.append(h("p", { class: "faint" }, "Nikt jeszcze nie napisał. Ludzie w Sandomierzu piszą po tym, co zrobisz, nie przed."));
  for (const m of arrived) {
    const unread = fresh.has(m.id);
    const card = h("article", { class: `doc letter-card ${unread ? "unread" : ""}` }, h("h4", { "aria-level": "3" }, m.from), h("div", { class: "src" }, fmtWhen(new Date(inbox.scheduled[m.id]))), h("p", {}, addrText(app, m.text)));
    if (m.reply) {
      const chosen = inbox.replies[m.id];
      if (chosen !== undefined) card.append(h("p", { class: "reply" }, "Ty: ", addrText(app, m.reply[chosen])));
      else { const row = h("div", { class: "reply-row" }, h("p", { class: "lbl" }, "Odpisz jednym zdaniem")); m.reply.forEach((r, i) => row.append(h("button", { onclick: () => { inbox.replies[m.id] = i; inbox.read.push(m.id); app.addNote(`Odpowiedź do ${m.from}: ${addrText(app, r)}`, "list"); sendEvent(app.cfg.backendUrl, app.state, { type: "reply", id: m.id, option: i }); save(app.state); go("#/wiadomosci"); } }, addrText(app, r)))); card.append(row); }
    }
    sec.append(card);
  }
  if (waiting.length) {
    const soon = waiting.sort((a, b) => inbox.scheduled[a.id] - inbox.scheduled[b.id])[0];
    const ms = inbox.scheduled[soon.id] - Date.now();
    const hrs = Math.round(ms / 3600000); const mins = Math.max(1, Math.round(ms / 60000));
    const when = ms < 3600000 ? `za ${mins} ${plural(mins, "minutę", "minuty", "minut")}` : `za ${hrs} ${plural(hrs, "godzinę", "godziny", "godzin")}`;
    sec.append(h("div", { class: "pending", role: "status" }, h("span", { class: "ico" }, icon("klepsydra")), h("span", {}, `List od: ${soon.from}. Przyjdzie ${when}. Ludzie w tym mieście nie odpowiadają od razu.`)));
  }
  save(app.state);
  return sec;
}

/** Wejście: pierwsze 90 sekund. Bez czytania. Less, jedno zdanie, dzwon, gest. Dopiero potem list. Nic nie znika, dopóki ciepło nie rozleje się na ekran. */
export function viewOnboarding(app: App): HTMLElement {
  const sec = h("section", { class: "onboard" });
  const stage = h("div", { class: "stage" });
  const skip = h("button", { class: "ghost skip", onclick: () => finishOnboarding(true) }, "Pomiń");
  sec.append(stage, skip);
  let bell: HTMLAudioElement | null = null;
  const line = (t: string) => h("p", { class: "line fade-in" }, t);           // proza
  const cue = (t: string) => h("p", { class: "cue fade-in" }, t);             // instrukcja: inny głos, inny krój
  const add = (node: HTMLElement, delay = 0) => setTimeout(() => stage.append(node), delay);
  function finishOnboarding(skipped = false) {
    // Lejek: ile osób ogląda wejście do końca, a ile je pomija (anonimowy licznik; decyduje o długości sceny po Playteście 1).
    if (!app.state.onboarded) sendEvent(app.cfg.backendUrl, app.state, { type: "choice", id: "wejscie", option: skipped ? "pominiete" : "cale" });
    app.state.onboarded = true; save(app.state); if (bell) bell.pause(); go("#/");
  }

  add(line("Halina pamięta rzeź."));
  add(line("Siedemset pięćdziesiąt trzy lata później do Sandomierza przyjechała geolożka."), 2600);
  const btn = h("button", { class: "primary big fade-in" }, "Dotknij, żeby usłyszeć miasto");
  btn.addEventListener("click", () => {
    bell = new Audio(import.meta.env.BASE_URL + "audio/dzwon-piotr.mp3"); bell.volume = 0.7; bell.play().catch(() => { /* bez dźwięku też przejdzie */ });
    try { navigator.vibrate?.([120, 880, 120, 880, 120]); } catch { /* */ }
    btn.remove();
    add(line("Sandomierz. Październik. Dzwon Piotr uderza dwanaście razy. Pies kładzie uszy przy dziewiątym."));
    const pend = h("div", { class: "pendant big", "data-heat": "0" }, flint(104, flintSeed(app.state.seed)));
    const txt = cue("Połóż palec na kamieniu i nie puszczaj.");
    const hold = h("div", { class: "holdzone fade-in" }, pend);
    let t0 = 0, iv: number | undefined, done = false;
    const stop = () => { if (iv) clearInterval(iv); iv = undefined; if (!done) { pend.dataset.heat = "0"; txt.textContent = "Puszczone. Jeszcze raz. Kamień grzeje się od dłoni, nie od pośpiechu."; } };
    hold.addEventListener("pointerdown", (e) => {
      e.preventDefault(); t0 = Date.now(); txt.textContent = "Trzymaj.";
      iv = window.setInterval(() => {
        const sN = (Date.now() - t0) / 1000; pend.dataset.heat = String(sN < 1.7 ? 1 : sN < 3.4 ? 2 : sN < 5.1 ? 3 : 4);
        if (sN >= 7 && !done) {
          done = true; clearInterval(iv);
          // Najpierw zdanie, czytelne przez dwie sekundy przy pulsującym kamieniu. Potem ciepło rozlewa się z kamienia na cały ekran i zabiera wszystko. Potem czysty ekran i zlecenie.
          txt.replaceWith(line("Zawieszka. Ciepła."));
          const r = pend.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          const glow = h("div", { class: "glow", style: `--cx:${cx}px;--cy:${cy}px` });
          setTimeout(() => { document.body.append(glow); }, 2200);
          setTimeout(() => { stage.replaceChildren(); glow.classList.add("out"); }, 3700);
          setTimeout(() => { glow.remove(); stage.append(line("Komisarz Zieliński potrzebuje biegłego z zakresu geologii. Nikt w mieście nie ma twoich kwalifikacji.")); }, 4700);
          setTimeout(() => {
            // Forma zwracania się: jedyne, o co gra pyta. Bez imienia, bez danych. Komenda pisze „Szanowna Pani, Szanowny Panie" i musi wiedzieć, jak dalej.
            const pick = (a: "f" | "m") => { app.state.address = a; finishOnboarding(); };
            stage.append(cue("Zlecenie jest zaadresowane do biegłej albo biegłego. Jak mamy pisać?"), h("div", { class: "verdict choice seg fade-in", role: "group", "aria-label": "Forma" }, h("button", { class: "primary big", onclick: () => pick("f") }, "Szanowna Pani"), h("button", { class: "primary big", onclick: () => pick("m") }, "Szanowny Panie")));
          }, 5700);
        }
      }, 100);
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => hold.addEventListener(ev, stop));
    add(h("div", { class: "holdwrap" }, txt, hold), 4200);
  });
  add(btn, 5600);
  return sec;
}

/** Ustawienia: światło, forma, narzędzia poza grą, początek od nowa. Osobno od Akt, bo Akta to klucze, a to jest obsługa. */
export function viewSettings(app: App): HTMLElement {
  const sec = h("section", { class: "fade-in" }, topbar(app, "#/akta"), crumb("Ustawienia", "#/akta", "Akta"), h("h2", {}, "Ustawienia"));
  const setTheme = (t: "sun" | "light" | "dark") => { app.state.theme = t; save(app.state); go("#/akta"); };
  const cur = app.state.theme ?? "sun";
  sec.append(h("div", { class: "gatebox" }, h("h3", {}, "Światło"), h("p", { class: "muted" }, "Za słońcem: ciemno od zachodu do wschodu nad Sandomierzem, jasno w dzień."),
    h("div", { class: "verdict choice seg", role: "group", "aria-label": "Światło" }, h("button", { class: cur === "sun" ? "primary" : "", onclick: () => setTheme("sun") }, "Za słońcem"), h("button", { class: cur === "light" ? "primary" : "", onclick: () => setTheme("light") }, "Jasno"), h("button", { class: cur === "dark" ? "primary" : "", onclick: () => setTheme("dark") }, "Ciemno"))));
  sec.append(h("div", { class: "gatebox" }, h("h3", {}, "Forma"), h("p", { class: "muted" }, "Jak gra ma się do Ciebie zwracać. Nic poza tym nie zapisujemy."),
    h("div", { class: "verdict choice seg", role: "group", "aria-label": "Forma" }, h("button", { class: app.state.address === "f" ? "primary" : "", onclick: () => { app.state.address = "f"; save(app.state); go("#/akta"); } }, "Szanowna Pani"), h("button", { class: app.state.address === "m" ? "primary" : "", onclick: () => { app.state.address = "m"; save(app.state); go("#/akta"); } }, "Szanowny Panie"))));
  // Narzędzia
  if (app.state.testMode) sec.append(h("p", { class: "faint" }, h("a", { href: "#/liczby" }, "Liczby programu (tryb biegłego): gracze, bramy, obrzędy, progi.")));
  sec.append(h("h3", {}, "Narzędzia"),
    h("div", { class: "gatebox" }, h("p", { class: "muted" }, "Miasto w trzech wymiarach z otwartych danych: siedem wzgórz z rzeźbą terenu, kamienice jako bryły, bramy pod wzgórzami. Z GPS i kompasem zawieszka grzeje w stronę bramy."),
      h("div", { class: "verdict choice grid" }, h("a", { class: "btn", href: import.meta.env.BASE_URL + "miasto/?b=" + __BUILD__ }, "Miasto"), h("a", { class: "btn ghost", href: import.meta.env.BASE_URL + "sceny/?plik=rynek.splat" }, "Scena z Rynku"), h("a", { class: "btn ghost", href: import.meta.env.BASE_URL + "komnata/?b=" + __BUILD__ }, "Komnata (próba)"), h("a", { class: "btn ghost", href: import.meta.env.BASE_URL + "skan/?b=" + __BUILD__ }, "Skan (próba)"))),
    h("div", { class: "gatebox" }, h("p", { class: "muted" }, "Siedmiobok na końcu rozdziału pod kamerą: nad stroną unosi się przekrój z tą jedną bramą. Bez aplikacji."),
      h("div", { class: "verdict choice grid" }, h("a", { class: "btn", href: import.meta.env.BASE_URL + "ar/?b=" + __BUILD__ }, "Kamera"), h("a", { class: "btn ghost", href: import.meta.env.BASE_URL + "ar/druk.html", target: "_blank" }, "Znaczniki do druku"))),
    h("p", { class: "faint" }, h("a", { href: "#/o-ciele" }, "Co robi z tobą ta gra: oddech, nucenie, dudnienie, bezruch, źródła.")));
  sec.append(h("div", { class: "danger-zone" }, h("button", { class: "ghost danger", onclick: () => { if (confirm("Wyczyścić cały postęp na tym urządzeniu? Tego nie da się cofnąć.")) { reset(); location.reload(); } } }, "Zacznij od nowa"), h("p", { class: "faint" }, "Usuwa cały postęp z tego urządzenia. Zostaje tylko to, co zapiszesz wcześniej jako kod wznowienia w zeszycie.")));
  return sec;
}


/** Wypełnione ustalenia sprawy (luki zastąpione poprawnymi słowami); to samo, co dokument „Ustalenie biegłego". */
export function filledFindings(c: CaseData): string[] {
  return c.questions.filter((q) => q.kind === "fill" && q.bank && q.answerWords).map((q) => { const parts = q.text.split("___"); return parts.map((t, i) => t + (i < parts.length - 1 ? (q.answerWords![i] ?? "") : "")).join(""); });
}
/** Numer tygodnia ISO jako klucz dziennika miasta (jedno zdanie na tydzień). */
function isoWeek(d: Date): string {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return `${t.getUTCFullYear()}-${String(Math.ceil(((t.getTime() - y0.getTime()) / 86400000 + 1) / 7)).padStart(2, "0")}`;
}
function gestureDoneFor(app: App, gate: number): boolean { const g = GESTURE_OF[gate]; return !g || app.state.interludesDone.includes(g) || app.state.testMode; }

/**
 * Słowa-kotwice: rzeczy, które wędrują między dokumentami (słoik, spinka, kożuch, gołąb, krzemień, koperta, „nie tędy").
 * Dotknięcie pokazuje, gdzie jeszcze to słowo stoi w aktach, które gracz już ma. Nic nowego nie dopisuje; wiąże to, co jest.
 */
const ANCHORS = ["słoik", "słoiki", "spinka", "spinki", "spinek", "kożuch", "gołąb", "gołębia", "gołębnik", "krzemień", "krzemienia", "koperta", "koperty", "kopercie", "kopertach", "nie tędy", "kompot", "kompotu", "siedmiobok", "sudomir", "siedem punktów", "zawieszka", "zawieszki"];
const ANCHOR_RE = new RegExp(`(${ANCHORS.map((a) => a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "giu");
function stem(w: string): string { const t = w.toLowerCase().replace(/[^\p{L} ]/gu, ""); return t.length >= 7 ? t.slice(0, 6) : t; } // dłuższe słowa po rdzeniu (odmiana), krótkie w całości
const readableNow = (d: Doc): boolean => !(d.requiresDawn && !isDawn()) && !(d.requiresNoon && new Date().getHours() !== 12); // dokumenty o świcie i w południe tylko wtedy, gdy są czytelne
function anchored(app: App, here: Doc, text: string): HTMLElement {
  const p = h("p");
  const parts = text.split(ANCHOR_RE);
  parts.forEach((t, i) => {
    if (i % 2 === 0) { if (t) p.append(t); return; }
    const b = h("button", { class: "anchor", type: "button", onclick: () => {
      const old = p.querySelector(".anchor-pop"); if (old) { old.remove(); return; }
      const st = stem(t); const hits: HTMLElement[] = [];
      for (const c of app.cases) {
        if (c.sealed || app.gateStatus(c.gate) === "locked") continue;
        const docs: { title: string; paragraphs: string[]; id?: string }[] = visibleDocs(app, c).filter((d) => app.state.testMode || readableNow(d));
        if (app.state.solvedCases.includes(c.n)) docs.push({ title: c.solutionDoc?.title ?? "Rozwiązanie", paragraphs: c.solution });
        for (const d of docs) { if (d === here || (d.id && d.id === here.id)) continue;
          const re = new RegExp(`(^|[^\\p{L}])${st.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "iu"); const par = d.paragraphs.find((x) => re.test(x)); if (!par) continue;
          const at = Math.max(0, par.search(re)); const frag = par.slice(Math.max(0, at - 40), at + 60).replace(/^\S*\s/, "").replace(/\s\S*$/, "");
          hits.push(h("a", { href: `#/brama/${c.gate}` }, h("b", {}, `Brama ${c.gate} · ${d.title}: `), `…${frag}…`)); if (hits.length >= 5) break; }
        if (hits.length >= 5) break;
      }
      p.append(h("div", { class: "anchor-pop", role: "note" }, h("p", { class: "kicker" }, `„${t}" w innych aktach`), hits.length ? h("div", { class: "hits" }, ...hits) : h("p", { class: "faint" }, "Na razie tylko tu. Wróci w innych aktach.")));
    } }, t);
    p.append(b);
  });
  return p;
}
