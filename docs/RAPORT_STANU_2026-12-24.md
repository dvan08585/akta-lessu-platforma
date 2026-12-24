# Akta Lessu: raport stanu i plan dalszych prac

Stan na 24 XII 2026. Raport zbiera w jednym miejscu to, co jest w `LISTA_ZADAN.md`, w raportach paneli, w pomiarach i w kodzie. Szczegóły są w dokumentach, do których odsyłam; tu jest obraz całości i kolejność.

## 1. W pięciu zdaniach

1. **Gra działa od wejścia do finału** i jest wdrożona: siedem spraw, siedem obrzędów, mapa, listy, finał we dwoje, serwer wspólny.
2. **Wąskim gardłem nie jest już kod, tylko Twoje decyzje i Twój czas**: akt III powieści, decyzje kanoniczne 25–37, testy na telefonach, Playtest 1.
3. **Najbliższa twarda data to styczeń 2027** (Playtest 1), potem koniec lutego (akt III) i 31 marca (wydawca).
4. Przez dwie ostatnie noce doszły: rozszerzenia gotowe, ale wyłączone (kody gościa, „Sprostowanie”, trzy odcinki serii ze źródeł), pomiary szybkości i dostępności, test dymny i raport z liczbami rynku.
5. **Przed premierą trzeba usunąć trzy rzeczy** (kody testowe, klucze spraw 5–7, liczniki z prób) i tego nie wolno zrobić wcześniej niż po próbie generalnej.

## 2. Co jest zrobione

### 2.1. Gra (widzi ją gracz)

| Obszar | Stan |
|---|---|
| Wejście i pismo komisarza | gotowe; 4 stuknięcia i 27 s do pierwszego dokumentu, bez pisania |
| Siedem spraw z dokumentów | gotowe; sprawy 1–4 w repozytorium, 5–7 w szkicu poza repozytorium (czekają na akt III) |
| Ustalenie biegłego z lukami i konkurencyjną hipotezą | gotowe w sprawach 1–4; kotwice każdej luki sprawdzone |
| Siedem obrzędów ciałem | gotowe; jeden gest wejścia, zero komunikatów porażki, drugi klucz każdego obrzędu |
| Mapa siedmiu wzgórz z przekrojem | gotowa |
| Listy od postaci, zeszyt, protokół, paszport do druku | gotowe |
| Finał we dwoje (pokój dwóch telefonów) | gotowy w kodzie i sprawdzony automatem; na dwóch prawdziwych telefonach nieprzetestowany |
| Kalendarz spraw liczony od jednej daty premiery | gotowy; przesunięcie premiery to jedna liczba |
| Działanie bez sieci, pasek „Odśwież” po nowej wersji | gotowe |
| Światło za słońcem, forma „Pani/Pan” | gotowe; gra nie pyta o imię ani o nic więcej |

### 2.2. Serwer wspólny

Wdrożony na Cloudflare: statystyki, rejestr, pokój dwóch telefonów, hasło ustawione przez Ciebie. Nie przechowuje danych osobowych. **Wdrożona jest starsza wersja**; nowsze funkcje (kody gościa, zerowanie liczników, zdarzenia lejka) czekają na jedno polecenie z Twojego komputera: `cd backend && npx wrangler deploy`.

### 2.3. Gotowe, ale wyłączone (gracz tego nie widzi)

| Co | Gdzie | Co je włącza |
|---|---|---|
| Kody gościa: sprawa 1 bez książki, jeden kod na jedno urządzenie | flaga `guest.enabled` | Twoja decyzja (94) i wdrożenie serwera |
| „Sprostowanie biegłego”: co w grze jest ze źródeł, co z tradycji, co zmyślone | tryb biegłego | Twoja lektura; pokazać po finale |
| Seria ze źródeł, trzy odcinki próbne: pochodnia, szachy, zamek 1656 | tryb biegłego | decyzja (92) i lista „do zrobienia” na końcu każdego odcinka |
| Zmiana nazwy fikcyjnej fundacji jednym poleceniem | `scripts/nazwa-fundacji.mjs` | decyzja o nazwie (91) |
| Regulamin konkursu w grze | tryb biegłego | opinia prawnika |
| Formularz newslettera | pusta konfiguracja | decyzja; wymagałby zmiany zdania „gra nie zbiera danych” |

### 2.4. Jakość i narzędzia

- 52 testy jednostkowe silnika, 35 sprawdzeń testu dymnego w przeglądarce (`npm run smoke`): nowy gracz, tryb biegłego, siedem bram, brak obcych serwerów, brak poziomego przewijania.
- Lighthouse na ekranie startowym: 100 / 100 / 100 / 100; pierwsza treść po 0,8 s (pomiar w laboratorium). Główny plik gry: 87 kB po kompresji.
- Dostępność: axe na 15 ekranach w obu motywach bez naruszeń kontrastu; została jedna umiarkowana uwaga (kolejność nagłówków w dokumentach).
- Czcionki we własnym repozytorium; gra przy starcie nie łączy się z żadnym obcym serwerem.
- Procedura dnia premiery i awarii (`DZIEN_PREMIERY.md`), strona weryfikacji kodu dla biblioteki, skrypty do rejestru, kodów i pieczętowania spraw.
- 163 zapisy w historii repozytorium od 12 XI 2026.

### 2.5. Badania i dokumenty

- **Trzy panele eksperckie**: listopad (7 raportów: gry immersyjne, książka plus gra, technologie, rytuał, rynek, nauka, twórcy niezależni), ocena z 22 XI, grudzień (rozszerzenia: 6 raportów A–F).
- **Weryfikacja źródeł** (raport E): pochodnia, szachy i wysadzenie zamku mają oparcie w przeczytanych publikacjach; „Woda” i korona z 1910 r. nie.
- **Liczby z rynku** (raport F) z oznaczeniem, co zmierzone, a co deklarowane.
- **Prawo i biznes** (raport D): czego nie wolno z cudzą fikcją, ceny, formy prawne, pięć scenariuszy porażki.
- Poza repozytorium: decyzje kanoniczne, dwa audyty logiki fabuły, audyt UX, pełne teksty spraw 5–7, szkice czterech pism. Kopia zapisana przez Ciebie 24 XII.

## 3. Czego nie wiem (odpowiedz jednym słowem przy okazji)

| Pytanie | Dlaczego ważne |
|---|---|
| Czy była rozmowa z biblioteką o wniosku na 2027 (termin 30 XI)? | jeśli nie, wniosek dopiero w 2028, a Noc 2027 za własne 1–2 tys. zł |
| Czy jest dziesięć osób do Playtestu 1? | styczeń jest za tydzień |
| Czy grałeś na iPhonie od początku do końca? | zapis po 7 dniach, haptyka, kamera i mikrofon zachowują się tam inaczej; automat tego nie sprawdzi |
| Czy pokój dwóch telefonów działał na dwóch prawdziwych telefonach? | od tego zależy finał |
| Stypendium MKiDN i Młoda Polska 2027: złożone? | jedyne programy bez podmiotu |

## 4. Co jeszcze można zrobić

Priorytety jak w liście zadań: **M** musi przed premierą, **P** powinno, **m** może. Kolejność w każdej grupie od najważniejszego.

### 4.1. Ja sam, od razu, bez Twojej decyzji

**Stan na wieczór 24 XII 2026: dziewięć z dziesięciu pozycji zrobione** po Twoim „rób”. Dziesiąta czeka na Playtest 1.

| # | Co | Stan | Gdzie |
|---|---|---|---|
| 1 | Test gry bez sieci | **zrobione.** Test znalazł błąd: po jednej wizycie gra bez sieci otwierała pustą stronę. Naprawione i wdrożone | `docs/POMIARY.md`, sekcja „Gra bez sieci” |
| 2 | Test dymny przy każdym wypchnięciu | **zrobione.** 44 sprawdzenia przed każdym wdrożeniem; nieudany test zatrzymuje wdrożenie | `.github/workflows/deploy.yml` |
| 3 | Kolejność nagłówków w dokumentach | **zrobione.** Narzędzie axe: zero uwag na 15 ekranach w obu motywach | `docs/POMIARY.md` |
| 4 | Pakiet na Playtest 1 | **zrobione.** Kartka prowadzącego, arkusz obserwatora, ankieta, wiadomości rekrutacyjne | `docs/do-druku/` |
| 5 | Szkic „20 faktów” | **zrobione jako szkic.** Dwadzieścia pytań w czterech grupach; czeka na Twoją lekturę i na nazwę fundacji | `content-prywatne/DWADZIESCIA_FAKTOW.md` |
| 6 | Dwie kartki dla bibliotek i klubów książki | **zrobione jako szkic.** Czekają na Twoją zgodę; kartka biblioteczna składa się sama z aktualnej treści sprawy 1 | `docs/do-druku/` |
| 7 | Szkic rejestru na dzień premiery | **zrobione jako szkic.** Dziewięć godzin, 10:00–18:00; treść do Twojej poprawki | `content-prywatne/rejestr-dnia.szkic.json` |
| 8 | Pośrednik pogody i stanu Wisły | **zrobione, wyłączone.** Włącza się po Twoim wdrożeniu serwera i zmianie jednej flagi | `docs/BACKEND.md` |
| 9 | README i ARCHITEKTURA | **zrobione** | `README.md`, `docs/ARCHITEKTURA.md` |
| 10 | Przegląd po Playteście 1 | czeka na Playtest 1 | |

Czego nie sprawdziłem, choć zrobiłem: prawdziwych odpowiedzi serwisów pogody i IMGW przez nowy pośrednik (to środowisko nie ma do nich dostępu), wydruku kartek na prawdziwej drukarce, gry bez sieci na prawdziwym telefonie pod ziemią.

Czego sam nie zrobię: testu na iPhonie (w tym środowisku jest tylko silnik Chrome), odcinka „Woda” (źródło nie wpuszcza automatów), niczego, co wymaga rozmowy z człowiekiem.

### 4.2. Ja, po jednej Twojej decyzji

| Decyzja | Co wtedy robię | Praca |
|---|---|---|
| 91. Nazwa fundacji | zmiana w całej grze jednym poleceniem i ponowne zapieczętowanie spraw | 15 min |
| 94. Kody gościa: komu i za ile | włączenie flagi, wygenerowanie puli, kartka z kodem do druku | 1 h + Twoje wdrożenie |
| 92. Seria pod osobną nazwą | osobny ekran wejścia, czwarty odcinek, lista zgód do zdobycia | 1 dzień |
| 98. Pogoda i Wisła | jedno zdanie w „O grze” albo przełączenie na pośrednika | 10 min albo wdrożenie |
| A1. Decyzje kanoniczne 25–37 | poprawki tekstów, ponowne pieczętowanie, potem niezależny audyt UX na stanie końcowym (B45) | 1–2 dni |
| A16. Kody jedno- czy dwuwyrazowe | kody z solą i podpisywanie połówek w serwerze (B37) | 1 dzień, maj 2027 |
| A21. Analityka | licznik w serwerze albo Cloudflare Web Analytics | 1 h |
| A20. Repozytorium prywatne i domena | przeniesienie, nowe adresy w kodach QR i udostępnianiu | pół dnia |

Funkcje z listy „powinno”, które czekają w kolejce za powyższym: napisy biegłych na bramach (B46), archiwum Fundacji przeszukiwane słowem (B47), rejestr biegłych online (B48), nocny dopisek i dokument, który blaknie (B51), bramy sezonowe i pieczęć zastępcza (B41), luka w każdej sprawie wyłącznie z książki (B36, zrobione częściowo).

### 4.3. Tylko Ty

| # | Co | Termin | Priorytet |
|---|---|---|---|
| 1 | `cd backend && npx wrangler deploy` | teraz, 2 minuty | M |
| 2 | Playtest 1: dziesięć osób według profilu, Ty prowadzisz | styczeń 2027 | M |
| 3 | Akt III w pierwszej wersji | koniec lutego 2027 | M |
| 4 | Decyzje kanoniczne 25–37 i tropy z audytów logiki | przed aktem III, 4–6 h | M |
| 5 | Test na telefonach: iPhone w całości, pokój dwóch telefonów, komnata, skan | przed Playtestem 1 | M |
| 6 | Nazwa fikcyjnej fundacji | przed pierwszym pismem i przed wysyłką rękopisu | M |
| 7 | Wysyłka rękopisu do wydawców | marzec 2027; punkt decyzyjny 31 III | M |
| 8 | Styl grafiki | koniec marca 2027 | P |
| 9 | Prolog publicznie: tak czy nie; kody gościa | do 31 III 2027 | P |
| 10 | Przejść trzy odcinki próbne i „Sprostowanie” w trybie biegłego i powiedzieć, czy forma działa | kiedy będzie wieczór | P |
| 11 | Sojusz z dwoma autorami sandomierskich kryminałów | po akcie III | m |

### 4.4. Razem

Playtest 2 zdalny w kwietniu (20–30 osób, sprawy 1–3), Playtest 3 w Sandomierzu w lipcu, ostateczne teksty spraw 5–7 po akcie III (lipiec), prawdziwe kody z końców rozdziałów (maj), siedem zdań dla lektora audiobooku, regulamin konkursu u prawnika, próba generalna we wrześniu.

### 4.5. Teren i instytucje

Jedna rozmowa odblokowuje najwięcej: **Sandomierskie Centrum Kultury** (brama 5 w ramach biletu, Noc po godzinach, zgoda na skan, dane o frekwencji). Dalej: biblioteka (księga rejestru, pieczęć, punkt zgłoszeń), PTTK i przewodnicy, dwa do trzech lokali jako strażnicy, dominikanie i katedra (fakty przed drukiem, godziny dzwonów), Muzeum Zamkowe, jubiler. Szkice pism są w plikach prywatnych; żadne nie wyszło i żadne nie wyjdzie bez Ciebie. Realnie cztery do sześciu wyjazdów, nie jeden.

## 5. Kalendarz i progi

| Kiedy | Co | Jeśli się nie uda |
|---|---|---|
| styczeń 2027 | Playtest 1: co najmniej 5 z 10 kończy sprawę 1 | zamrozić wszystko poza sprawą 1 i obrzędem |
| koniec II 2027 | akt III w pierwszej wersji | gra w trybie utrzymania, czas w powieść |
| 31 III 2027 | zainteresowanie wydawcy | premiera w maju 2028, nic datowanego |
| 1 IV 2027 | przegląd rzeczy zaparkowanych (seria, sprawa dla przyjezdnych, mapa kryminalna) | zostają zaparkowane |
| kwiecień 2027 | Playtest 2 zdalny | |
| maj 2027 | pierwsza wizyta, strażnicy, prawdziwe kody | paszport z pieczęcią biblioteki |
| czerwiec 2027 | zamrożenie składu książki | |
| lipiec 2027 | teksty spraw 5–7, Playtest 3 w terenie | |
| wrzesień 2027 | próba generalna; po niej usunięcie kodów testowych | finał awaryjny jednoosobowy |
| 15 X 2027 | premiera (data w konfiguracji) | |
| 24 XII 2027 | zamknięcie sezonu I | |

Progi po premierze (lista zadań) i progi własnego pomiaru (raport F): mierzyć przejście z bramy 1 do 2, nie finał; do finału w każdej grze dochodzi mniejszość.

## 6. Ryzyka

1. **Czas.** Pełna lista to 230–280 Twoich godzin przy budżecie 150–230. Odpowiedzią jest „MVP za 150 godzin” z listy zadań, nie nowe pomysły.
2. **Akt III.** Od niego wiszą sprawy 5–7, kody, skład i premiera. Spóźnienie przesuwa wszystko na maj 2028.
3. **iPhone i dwa telefony.** Niesprawdzone na prawdziwym sprzęcie; finał od tego zależy.
4. **Jedna kopia plików prywatnych.** Paczka jest u Ciebie; po każdej zmianie potrzebna nowa. Lepsze byłoby prywatne repozytorium na ten folder.
5. **Repozytorium publiczne.** Kody testowe i klucze spraw 5–7 są do znalezienia przez każdego, kto szuka. Do premiery to świadomy kompromis; po próbie generalnej musi zniknąć.
6. **Nazwa fundacji.** Prawdziwa Fundacja Sandomierska istnieje od lat. Im później zmiana, tym więcej miejsc do poprawienia w rękopisie.
7. **Liczby z rynku są skromne.** Darmowa sprawa daje około jednej sprzedaży na dziesięć ukończeń; newsletter debiutanta nie sprzeda nakładu. Gra jest powodem, żeby o książce mówić, nie kanałem sprzedaży.

## 7. Tuż przed premierą (nie wcześniej niż po próbie generalnej)

1. Usunąć kody testowe z `config.json`.
2. Opróżnić `public/live/klucze.json` i wstawić prawdziwe kody.
3. Wyzerować liczniki serwera (`DELETE /stats` z hasłem); dziś jest w nich 6 „graczy” z prób.

## 8. Moja rekomendacja na najbliższe dwa tygodnie

1. Ty: wdrożenie serwera (2 minuty) i odpowiedź na pięć pytań z sekcji 3.
2. Ja: lista 4.1 jest zrobiona. Ty: przeczytaj trzy szkice (20 faktów, rejestr dnia premiery, kartki dla bibliotek) i powiedz, co poprawić.
3. Ty: iPhone od początku do końca i pokój dwóch telefonów na dwóch telefonach.
4. Ty: nazwa fundacji; ja zmieniam ją tego samego dnia.
5. Razem: Playtest 1 w styczniu. Wszystko inne czeka na jego wynik.
