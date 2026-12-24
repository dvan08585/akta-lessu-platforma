# Architektura

## Decyzje
| Decyzja | Dlaczego |
|---------|----------|
| Statyczna strona, zero backendu | Zero kosztów stałych, zero awarii, działa offline. Konwersja (newsletter) przez zewnętrzny formularz. |
| Vanilla TS zamiast frameworka | Payload 14 KB, ładowanie < 1 s na telefonie. Treść zmienia się częściej niż kod. |
| Treść w JSON | Autor dopisuje sprawy bez dotykania kodu. |
| Mapa w SVG z danych | Jedna mapa, dwa tryby (dom / miejsce), suwak rozdziałów, zero obrazków. |
| Kody jako SHA-256 w repo | Kod z książki nie da się odczytać ze źródeł strony. |
| Klucz czasu po stronie przeglądarki | Prosty; „na żywo” w dniu premiery robimy podmianą pliku stanu. Do rozważenia: podpisany plik z serwera, jeśli ktoś będzie przestawiał zegar. |

## Trzy klucze odblokowania (`engine/unlock.ts`)
1. **Kod** z końca rozdziału → `codeMatches()` → `state.unlockedChapters`.
2. **Czas** → `config.timeline.chapterOffsets` (dni względem `premiereDate`).
3. **Miejsce** → `?qr=<id>` w adresie (kod QR w Sandomierzu) → `state.placeVisits`.

`isChapterUnlocked()` = kod LUB czas. Prolog (0) zawsze otwarty.

## Stan (`engine/state.ts`)
`localStorage["akta-lessu:v1"]`. Kod wznowienia = base64url z postępu. Seria dni z jednym „zamrożeniem” na tydzień.

## Sprawa (`engine/cases.ts`)
Dokumenty + pytania zamknięte. Zawieszka podaje tylko liczbę trafień jako ciepło (0–4), nie które. Podpowiedź po trzeciej próbie. Rozwiązanie = kilka zdań prozy + karta + nagroda (tekst).

## Rozwój
- Sprawy 2–7: patrz `docs/SCENARIUSZ_7_SPRAW.md`. Nowe typy pytań (audio, dwuosobowe) dochodzą jako `kind` w `Question`.
- Tryb „na miejscu”: `?qr=` już działa; dokumenty tylko-na-miejscu = `docs[].requiresPlace`.
- Wersja EN: `src/content/i18n/` + ten sam JSON spraw z kluczem `lang`.
- Sceny 3D (splat): osobny host, ładowane leniwie z poziomu sprawy.

## Klucze między ludźmi (`engine/pair.ts`)
Bez serwera nie da się sprawdzić, kto wygenerował token. Da się sprawdzić, że token nie jest zmyślony: każdy ma 2 znaki sumy kontrolnej (SHA-256), losowy ciąg przechodzi z prawdopodobieństwem 1/256. To zamek na pamiętnik, nie kryptografia obronna; wystarcza, żeby finału nie otwierało „abcdef0".
- **Połowa klucza** (sprawa 7): 5 znaków z ziarna gracza + 2 kontrolne. W karcie dopiero po 6 przebytych bramach.
- **Odczyt zawieszki** (mapa 5/7): cyfra wzgórza + 4 znaki + 2 kontrolne. W karcie dla każdego wzgórza, które gracz rozpoznał i na którym jego zawieszka reaguje.

## Mapa 5/7 (mechanika społeczna)
Z ziarna gracza losowane są dwa wzgórza z {1,2,3,5,6}, na których jego zawieszka milczy. Spraw na tych wzgórzach nie otworzy sam: potrzebuje odczytu z karty innego biegłego, u którego to wzgórze reaguje. Pełna mapa istnieje tylko między ludźmi. Kto pociągnął cegłę (sprawa 6), ma bramę niestabilną: liczy się jako przebyta, ale w finale potrzebuje dwóch połówek klucza zamiast jednej.

## Znacznik AR (`public/ar/`)
A-Frame + AR.js (marker-based, z CDN, ładowane tylko na stronie `ar/`). Znacznik: siedmiobok w czarnej ramce (`znacznik.png`), wzorzec `znacznik.patt` generowany skryptem z obrazu (16×16, 4 obroty, BGR). Parametr `?brama=N` ustawia, która brama świeci nad stroną. Arkusz do druku: `ar/druk.html`. Działa w Safari i Chrome bez aplikacji; wymaga HTTPS (GitHub Pages ma) i zgody na kamerę. Nieprzetestowane z kamerą w tej sesji: sprawdzić na telefonie przy dobrym świetle, znacznik 30–62 mm, matowy druk.

## Brama = dedukcja + gest (od v0.4)
Sprawa rozwiązana dokumentami daje status „rozpoznana". Bramę liczy się jako „przebytą" dopiero po geście ciała przypisanym do wzgórza (`GESTURE_OF` w `engine/cases.ts`: 4 ogień, 3 płyta, 2 woda, 5 zimno, 6 ciemność, 1 ziemia; 7 jest parą). Kolejne sprawy odblokowuje liczba bram przebytych, nie rozpoznanych. Powód: zrzut ekranu i model językowy rozwiążą quiz, ale nie zanucą tonu ani nie zakryją kamery. Brama niestabilna (pociągnięta cegła) liczy się jako przebyta bez gestu, z ceną w finale.

## Pytania z lukami (`kind: "fill"`)
Kluczowe ustalenie każdej sprawy to zdanie z lukami i bank 12 słów, w tym fałszywe (wzór: Golden Idol). Wybór kodowany jako jedna liczba (`encodeFill`), więc stan zostaje liczbowy. Puste luki blokują sprawdzenie.

## Miasto 3D (`public/miasto/`) i sceny (`public/sceny/`)
Miasto: MapLibre GL (CDN) + kafelki wektorowe OpenFreeMap (OSM, bez klucza) + teren AWS Terrarium (bez klucza), budynki jako bryły w palecie gry, siedem bram jako znaczniki, GPS „idź za mną", kompas obraca mapę, zawieszka grzeje w stronę najbliższej bramy. Nieprzetestowane w tej sesji (CDN i kafelki zablokowane): pierwsza próba na telefonie. Jeśli bryły nie mają wysokości (braki w OSM), warstwa `akta-buildings` daje 9 m domyślnie.
Sceny: Three.js + Spark (CDN) jako przeglądarka plików splat nagranych telefonem (Scaniverse/Polycam/Luma). Pliki w `public/sceny/`, lista w README tamże.

## Czcionki dokumentów (jedna zasada, bez wyjątków)

Każdy dokument w aktach ma `style`, a styl mówi, czym był napisany. Rzetelność: ten sam typ dokumentu zawsze w tej samej czcionce.

| `style` | Co to jest | Czcionka | Przykłady |
|---|---|---|---|
| `chronicle` | odpisy kronik, przekłady z łaciny, zapisy kasztelańskie | szeryf (Cormorant), inicjał na początku | kronika 1288, zapiski Kazimierza |
| `mono` | protokoły, wyciągi urzędowe, pomiary, faktury, rejestry, inwentarze | maszyna do pisania (Special Elite); nagłówek i źródło w szeryfie | protokół sejsmiczny, akt notarialny, rejestr Fundacji |
| `hand` | notatki prywatne, listy, zapiski terenowe, karty „tylko na miejscu” | pismo odręczne (Caveat); nagłówek w szeryfie | notatnik prof. W., list Wandy, zapis Berbecia o świcie |
| `plain` | druk: prasa, przewodnik, ulotka, strona z książki | szeryf, prosto | artykuł, wyciąg z przewodnika |

Nagłówek (`h4`) i linia źródła (`.src`) są zawsze w szeryfie, w kapitalikach: to archiwista opisuje dokument, nie autor dokumentu.

## Ustalenie biegłego i obrzęd bramy (marzec / luty 2027, zrobione w listopadzie 2026)

- **Sprawy 1–4** mają jedno pytanie `fill` („Ustalenie biegłego”) z 6–7 lukami i jednym bankiem 22–27 słów na sprawę. Luki stoją na wnioskach, nie na danych; w banku jest hipoteza konkurencyjna (np. „wyprowadziła ich pod gród”), która musi upaść na dokumentach. Zawieszka grzeje od liczby trafionych luk (`fillGaps`), nie mówi których; próba raz na 60 s; bez podpowiedzi (po pięciu próbach jedno zdanie o metodzie). Motto sprawy to zdanie z dokumentu. Rozwiązanie to nowy dokument (`solutionDoc`: tytuł, pochodzenie, styl), nie parafraza autora.
- **Obrzęd bramy** (`rite` w `interludia.json`): próg z kontraktem frustracji (czas, co sztywne, czego wymaga ciało, brak kary, trzy drogi, nic nie nagrywane) → gest → trzy sekundy ciemności i ciepła (`.hush`) → zapis ręką geolożki (`rite.closing`) ze słowem bramy (`rite.word`). Po trzykrotności czasu bez domknięcia brama „drga” i można ją przyjąć na słowo (zapis w notatce). Liczby: dotyk 7 s, oddech 7 cykli po 10 s + 7 s ciszy, ton stały 8 s, bezruch 30 s z 5 s kalibracji i łagodniejącym progiem, ciemność 60 s, kroki 777 (cofnięcie o 77 przy przechyle), pięć palców dwojga 3 s. Bez iskier i komunikatów; wibracja jedna.

## Forma zwracania się do biegłego

Gra pyta przy przyjęciu zlecenia: „Szanowna Pani” albo „Szanowny Panie” (`state.address`: `f`/`m`; bez wyboru obie formy jak w piśmie urzędowym). Imienia nie zbieramy. W treściach JSON (listy, dokumenty, rozwiązania) rodzaj zapisuje się znacznikiem `{Pani|Pan}` lub `{zrobiła|zrobił}`; renderer podstawia właściwą formę. Narracja w drugiej osobie w rodzaju męskim („Zostawiłeś”, „myślałeś”) ma być przepisana na formy neutralne albo na znacznik. To zadanie dla redakcji.


## Nawigacja i powrót (listopad 2026)

Każda podstrona ma pod nawigacją okruszek „← Mapa · Brama N” (`crumb()` w `views.ts`) i kończy się przyciskiem `back()`; okruszek jest skrótem, przycisk wyjściem. Strzałki w `back()`, `next()` i okruszku są rysowane (`arrow()` w `dom.ts`), bo na Androidzie znak „←” z zapasowej czcionki wyglądał jak kreska. Rejestr na mapie ma stałą kolejność mapy; zamknięte bramy pokazują kłódkę zamiast numeru i sam tytuł sprawy (żywioł odsłania otwarta sprawa).

## Wersja i pamięć podręczna

- `vite.config.ts` zapisuje jeden znacznik budowy do `__BUILD__` (w kodzie) i do `dist/version.json`. Aplikacja porównuje oba przy powrocie do karty, co 10 minut i 15 s po starcie (`checkVersion()` w `main.ts`); różnica to pasek „Akta zostały uzupełnione. Odśwież”. Znacznik jest też w stopce zakładki Akta („wersja …”), żeby na telefonie dało się sprawdzić, co jest załadowane.
- `public/sw.js`: nawigacje z sieci (`no-cache`), zasoby z hashem w nazwie z pamięci podręcznej, a `version.json` i cały katalog `live/` (klucze spraw, rejestr dnia premiery) zawsze z sieci, z pamięci tylko bez sieci. Zmiana zasady = podbicie `CACHE`.
- iPhone: Safari kasuje zapis strony po 7 dniach bez wizyty, chyba że strona jest na ekranie początkowym; gra wykrywa iOS poza trybem standalone (`isIOS()`, `isStandalone()` w `dom.ts`) i pokazuje w zeszycie ramkę z tą informacją; `navigator.storage.persist()` jest wołane przy starcie tam, gdzie istnieje.

## Zgodność

Cel budowy: `es2020`, `safari14`, `chrome90`. W CSS nie polegamy na `:has()` (pieczęć dokumentu to klasa `.stamped`, zaznaczona opcja to `.checked` nadawana w kodzie) ani na samym `dvh` (zawsze z zapasem `vh`). Test: `npm run smoke` (`scripts/smoke.mjs`, opis niżej) przechodzi grę w Chromium i zbiera błędy konsoli; WebKit w tym środowisku nie jest dostępny, Safari sprawdza autor na iPhonie.

## Kod biegłego (`engine/pair.ts`)

Po zostawieniu siódmej pozycji pustej gra zapisuje `finaleAt` i wystawia kod biegłego: „b” + 4 hex z ziarna + 3 znaki base36 (dni od 1 I 2027) + 2 znaki sumy. Bez danych osobowych; data z dokładnością do dnia służy kohorcie „Pierwszy tydzień” z regulaminu. Pokazywany jako „Klucz piąty” w Aktach i w karcie udostępnienia; `finaleAt` jedzie w kodzie wznowienia (pole `t`). Weryfikacja poza grą: `scripts/verify-code.mjs` (także połówki klucza i odczyty).

## Po panelach (22 XI 2026)

- **Jeden gest wejścia** dla siedmiu obrzędów (`enterGate()` w `interludes.ts`): po „Wchodzę” telefon ekranem w dół na trzy sekundy (czujnik orientacji) albo przytrzymany przycisk; jedna wibracja; formuła otwarcia (`rite.opening`) przez 1,4 s; potem ciało obrzędu i „na słowo” po trzykrotności czasu. Zero komunikatów porażki w obrzędach.
- **Kotwice luk sprawdzone** (sprawy 1–4): każde słowo ustalenia wynika z dokumentów dostępnych w domu; dokumenty o świcie, w południe i na miejscu tylko dopełniają. Skrypt do ponownego sprawdzenia: wyszukiwanie słów odpowiedzi w dokumentach bez `requiresDawn/Noon/Place`.
- **Kalendarz spraw** liczony z `premiereDate` i `releaseOffsets` (dni) oraz `releaseHours`; wpis z pełną datą w `releases` nadpisuje offset. Przesunięcie premiery to zmiana jednej daty.
- **Lejek do serwera**: `start` (przyjęcie zlecenia), `pwa` (instalacja jako aplikacja), `rite` (brama, sekundy, „na słowo”, godzina), `reading_back` (odczyt odwzajemniony), obok `solved`, `gesture`, `choice`, `reply`, `seventh_*`. `/stats` zwraca `rites`, `pwa`, `readingsBack`. Nic z treści, nic o osobie.
- **Paszport do druku** (`#/paszport`, `paszport.ts`): siedem pól z datą przebycia i miejscem na pieczęć, pieczęć biegłego, kod biegłego, zasada zdjęcia zamiast pieczęci; `@media print`.
- **Regulamin w grze**: `node scripts/build-regulamin.mjs` zamienia `docs/REGULAMIN_KONKURSU.md` na `public/regulamin/index.html` (link w Aktach). Uruchamiać po każdej zmianie regulaminu.
- **Notatki o lukach** (`gapNotes` w pytaniu `fill`): „luka 3: z książki”, „luka 5: ze sprawy 1”, pokazywane w formularzu przed aktami. Treść od autora.
- **Dzień premiery**: `docs/DZIEN_PREMIERY.md` i `scripts/rejestr-dnia.mjs` (harmonogram godzinowy do Workera i do pliku zapasowego).

## Grudzień 2026: pomiary, gra bez sieci, test dymny, kartki do druku

Szczegóły i liczby są w `docs/POMIARY.md`; tu tylko to, co trzeba wiedzieć przed zmianą kodu.

- **Czcionki we własnym zakresie.** Caveat i Special Elite leżą w `src/styles/fonts/` (deklaracje w `src/styles/fonts.css`, licencje OFL w `public/licencje/`). W `index.html` nie ma odwołań do Google. Nowa czcionka = plik woff2 w repozytorium, nigdy link do cudzego serwera.
- **Widoki tylko dla trybu biegłego ładują się osobno.** `#/liczby`, `#/sprostowanie`, `#/seria/<id>` idą przez `lazy()` i `import()` w `main.ts`, więc zwykły gracz ich nie pobiera. Nowy ekran, którego gracz nie widzi, powinien iść tą samą drogą.
- **Gra bez sieci.** Wtyczka `precacheFile()` w `vite.config.ts` zapisuje `dist/precache.json` (lista zbudowanych plików js, css, woff2, plików `live/` i trzech nagrań). `warmCache()` w `main.ts` cztery sekundy po rejestracji service workera pobiera tę listę przez niego, raz na wersję (znacznik w `localStorage` pod `akta-lessu:cache`); przy oszczędzaniu danych pomija nagrania; stare pliki z `/assets/` usuwa. `public/sw.js` szuka w pamięci z `ignoreVary: true`, bo skrypty i czcionki są pobierane z innym nagłówkiem `Origin` niż przy dociąganiu. Poza listą zostają laboratoria (`komnata`, `miasto`, `sceny`, `skan`): bez sieci nie działają.
- **Test dymny** (`npm run smoke`, `scripts/smoke.mjs`): trzy przejścia w Chromium na zbudowanej wersji (nowy gracz do pierwszego dokumentu, tryb biegłego przez wszystkie ekrany, sprawa 1 po odcięciu sieci), 44 sprawdzenia. Blokuje wszystkie żądania poza własną stronę i je liczy, więc niczego nie wysyła do serwera gry. Playwright nie jest w `package.json`: w GitHub Actions instaluje go krok wdrożenia, lokalnie trzeba go mieć osobno. Test, który nie przejdzie, zatrzymuje wdrożenie.
- **Nagłówki.** Jeden `h1` (ukryty, w `index.html`), ekran w `main#app`. Tytuły dokumentów to `h4` z `aria-level` równym 3 (list komisarza: 2), żeby czytnik ekranu nie widział przeskoku poziomów. Sprawdzone narzędziem axe na 15 ekranach w obu motywach.
- **Lejek wejścia.** `finishOnboarding(skipped)` wysyła raz zdarzenie `choice` o identyfikatorze `wejscie` z opcją `cale` albo `pominiete`; ekran `#/liczby` pokazuje oba liczniki.
- **Seria ze źródeł** (`engine/seria.ts`, `content/seria/*.json`, widok `#/seria/<id>`): odcinki pilotażowe poza kanonem powieści, widoczne tylko w trybie biegłego. Reguły pilnowane testem: każda kartka ma stopkę „Źródło: …” z dosłownym cytatem albo „Rekonstrukcja redakcji na podstawie: …”, najwyżej siedem twierdzeń, co najmniej jedno „nie ustalono”.
- **Pogoda i Wisła przez serwer gry** (`backend/src/miasto.ts`, `engine/miasto.ts`): przygotowane i wyłączone (`cityRelay: false`). Kolejność włączania jest w `docs/BACKEND.md`; odwrotna kolejność (flaga przed wdrożeniem serwera) odbiera graczom pasek pogody.
- **Kartki do druku** (`docs/do-druku/`, `scripts/druk.mjs`): strony HTML w formacie A4 ze wspólnym `druk.css`, zamieniane na PDF przez Chromium. `biblioteka-sprawa-1.html` nie jest pisana ręcznie: skrypt składa ją z szablonu i z aktualnej treści sprawy 1, więc po zmianie sprawy wystarczy uruchomić skrypt ponownie. Kartki dla bibliotek i klubów mają napis „Szkic” do czasu zgody autora i nie zawierają adresów ani nazw instytucji.
