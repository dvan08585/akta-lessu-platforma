# Pomiary: szybkość i dostępność

Zasada: poprawiamy to, co pokazał pomiar, a wynik zapisujemy tutaj z datą. Narzędzia: Lighthouse (profil telefonu, łącze spowolnione do 4G) na ekranie startowym i axe-core na piętnastu ekranach w obu motywach. Oba uruchamiane na kompilacji produkcyjnej (`npm run build`, `npx vite preview`).

## 24 XII 2026

### Ekran startowy (Lighthouse, telefon)

| Miara | Przed | Po |
|---|---|---|
| Wydajność | 99 | 100 |
| Dostępność | 96 | 100 |
| Dobre praktyki | 100 | 100 |
| SEO | 100 | 100 |
| Pierwsza treść na ekranie | 1,8 s | 0,8 s |
| Największy element | 1,8 s | 0,8 s |
| Czas blokowania | 60 ms | 0 ms |
| Żądania do obcych serwerów przy starcie | 1 (Google Fonts) | 0 |

### Co zmieniono

1. **Czcionki dokumentów (Caveat, Special Elite) są teraz w repozytorium**, a nie na serwerach Google. Arkusz Google blokował pierwszy ekran o około 0,85 s. Ważniejsze od szybkości: każde wejście wysyłało adres IP gracza do Google, co nie zgadzało się ze zdaniem „gra nie zbiera danych”. Skutek uboczny: pismo odręczne i maszynowe działa teraz także bez sieci. Licencje pozwalają na własne kopie (SIL OFL 1.1 i Apache 2.0); teksty licencji są w `public/licencje/`.
2. **Ekrany tylko dla trybu biegłego ładują się osobno** (liczby, sprostowanie, odcinki próbne). Gracz nie pobiera ich kodu ani treści; główny plik wrócił do 87 kB po kompresji.
3. **Dostępność:** strona ma nagłówek pierwszego poziomu i obszar główny; linki w okruszkach mają cienkie podkreślenie (wcześniej odróżniał je tylko kolor, WCAG 1.4.1); miejsce na pieczęć w paszporcie ma rolę obrazka.

### Co zostało

- **Kolejność nagłówków** (uwaga umiarkowana, 6 ekranów): tytuł dokumentu jest nagłówkiem czwartego poziomu zaraz pod drugim. Czytnik ekranu to przeżyje; poprawka wymaga zmiany wszystkich stylów dokumentów, więc czeka na okazję.
- **Nieużywany kod przy starcie** (około 49 kB przed kompresją): ekran startowy pobiera kod wszystkich bram. Podział na części według bram da się zrobić, ale zysk przy wyniku 100 jest mały, a ryzyko dla działania bez sieci realne. Nie ruszać przed premierą.
- **Kontrast:** axe nie znalazł ani jednego naruszenia w żadnym motywie.

### Czego ten pomiar nie mówi

To pomiar w laboratorium na jednym ekranie. Nie mierzy prawdziwych telefonów w Sandomierzu, zasięgu w piwnicach ani tego, czy ktoś rozumie pierwszą sprawę. To pokaże Playtest 1.

## Gra bez sieci (24 XII 2026)

Test wykazał usterkę: po jednej wizycie w sieci gra **nie otwierała się** bez sieci, a przeładowanie strony pod ziemią kończyło się pustym ekranem. Przyczyna: pamięć podręczna zapisywała tylko to, co przeszło przez service workera, a pierwsza wizyta przechodzi obok niego. Druga przyczyna: czcionki dokumentów pobierały się dopiero przy pierwszym dokumencie pisanym odręcznie, więc bez sieci ich nie było.

Poprawka: cztery sekundy po wejściu gra pobiera w tle listę plików, bez których nie ruszy (`precache.json`: ekran startowy, kod, style, czcionki, klucze spraw, rejestr, trzy dźwięki obrzędów; razem około 2,2 MB, z czego 1,7 MB to dźwięk). Robi to raz na wersję. Przy włączonym oszczędzaniu danych w telefonie dźwięki pomija.

| Scenariusz | Przed | Po |
|---|---|---|
| Jedna wizyta w sieci, potem otwarcie bez sieci | pusta strona | gra się otwiera |
| W sieci do pierwszego dokumentu, dalej bez sieci | działa, bez pisma odręcznego | działa z pismem |
| Przeładowanie strony bez sieci | pusta strona | gracz zostaje tam, gdzie był |
| Sprawa 1 i próg obrzędu ognia bez sieci | działa | działa |

Czego to nie obejmuje: „Miasto” w trzech wymiarach, komnata, sceny i skan (osobne strony z ciężką biblioteką) oraz wszystko, co z natury wymaga sieci: finał we dwoje, odczyty innych graczy, pogoda i stan Wisły. Na prawdziwym telefonie pod ziemią nikt tego jeszcze nie sprawdził.

## Lejek pierwszej sesji (24 XII 2026)

Automat przeszedł grę jak nowy gracz na telefonie, bez czytania i bez namysłu. To jest dolna granica: szybciej się nie da.

| Etap | Czas od wejścia | Stuknięć łącznie | Wpisanych znaków |
|---|---|---|---|
| Strona wczytana (widać „Pomiń”) | 0,6 s | 0 | 0 |
| Pojawia się „Dotknij, żeby usłyszeć miasto” | 5,9 s | 0 | 0 |
| Pojawia się kamień do przytrzymania | 11,1 s | 1 | 0 |
| Po przytrzymaniu: pytanie o formę | 24,0 s | 2 | 0 |
| Pismo komisarza (162 słowa) | 25,5 s | 3 | 0 |
| **Pierwszy dokument sprawy 1** | **26,6 s** | **4** | **0** |
| Luki wypełnione, „Sprawdź zawieszką” | (czytanie) | 16 | 0 |
| Próg obrzędu ognia | (czytanie) | 18 | 0 |

Co z tego wynika:

- **Do pierwszego dokumentu są cztery stuknięcia i zero pisania.** Kod, konto ani zgoda nie stoją na drodze. To jest dobrze i nie należy tego psuć.
- **Z 27 sekund około 21 to czekanie wyreżyserowane** (dwa razy po pięć sekund przed przyciskiem, siedem sekund trzymania, pięć sekund rozlewającego się ciepła). „Pomiń” jest widoczne od pierwszej sekundy. Czy to czekanie buduje nastrój, czy wypycha ludzi, tego automat nie powie; od dziś liczy to serwer (ile osób ogląda wejście do końca, ile pomija; widać w „Liczbach programu”).
- **Sprawa 1 to 671 słów w sześciu dokumentach**, czyli około trzech i pół minuty czytania przy 200 słowach na minutę, plus siedem luk z banku 24 wyrazów. Pierwsza sesja mieści się w dziesięciu minutach. Sprawy 2 do 4 są krótsze (289 do 375 słów).
- **Jeden z sześciu dokumentów sprawy 1 jest zamknięty dla kogoś, kto siedzi w domu** (czytelny o świcie albo na miejscu). Do rozwiązania nie jest potrzebny, ale nowy gracz widzi wyblakłą zakładkę już w pierwszej minucie.

Propozycje dla autora (żadnej nie wprowadziłem, bo zmieniają przebieg gry):

1. Po Playteście 1 spojrzeć na licznik wejścia. Jeżeli pomija więcej niż co trzecia osoba, skrócić oba pięciosekundowe oczekiwania do trzech sekund.
2. Zapytać testerów wprost o wyblakłą zakładkę w sprawie 1: zachęta czy zgrzyt.
3. Nie dokładać niczego przed pierwszym dokumentem. Każde pole i każde pytanie w tym miejscu kosztuje graczy; dziś nie ma tam żadnego.

## Jak powtórzyć

Przed każdym wypchnięciem większej zmiany (od 24 XII):

```bash
npm run build && npm run smoke
```

Test dymny przechodzi grę w przeglądarce jako nowy gracz i jako biegły: 44 sprawdzenia, w tym „pierwszy dokument po czterech stuknięciach”, „żadnych żądań do obcych serwerów”, „ekrany testowe zamknięte dla gracza” i brak poziomego przewijania na każdej bramie. Do serwera gry niczego nie wysyła. Wymaga Playwrighta (`npm i -D playwright && npx playwright install chromium`).

Pełny pomiar:

```bash
npm run build && npx vite preview --port 4173
```

```bash
CHROME_PATH=/ścieżka/do/chrome npx lighthouse http://localhost:4173/akta-lessu-platforma/ --only-categories=performance,accessibility,best-practices,seo
```

Dostępność: wstrzyknąć `axe-core` w stronę (Playwright, `page.evaluate`) i uruchomić `axe.run` z regułami `wcag2a`, `wcag2aa`, `wcag21aa`, `best-practice` na ekranach: wejście, zlecenie, mapa, dwie bramy, zeszyt, akta, listy, ustawienia, protokół, paszport, ciało, obrzęd siedmiu palców.
