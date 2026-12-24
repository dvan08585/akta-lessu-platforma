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

## Jak powtórzyć

```bash
npm run build && npx vite preview --port 4173
```

```bash
CHROME_PATH=/ścieżka/do/chrome npx lighthouse http://localhost:4173/akta-lessu-platforma/ --only-categories=performance,accessibility,best-practices,seo
```

Dostępność: wstrzyknąć `axe-core` w stronę (Playwright, `page.evaluate`) i uruchomić `axe.run` z regułami `wcag2a`, `wcag2aa`, `wcag21aa`, `best-practice` na ekranach: wejście, zlecenie, mapa, dwie bramy, zeszyt, akta, listy, ustawienia, protokół, paszport, ciało, obrzęd siedmiu palców.
