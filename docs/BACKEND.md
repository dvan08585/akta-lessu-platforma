# Wspólny stan (backend na Cloudflare Workers)

Jeden mały serwis liczy to, czego strona statyczna nie policzy: ilu graczy przebyło którą bramę, ile osób zostawiło siódmą pozycję pustą, jak rozkładają się odpowiedzi w rozmowach i listach, ilu ludzi nuci naraz w południe premiery, oraz rejestr na żywo bez pushowania plików. Zero danych osobowych: gracz to skrót ziarna, nie adres ani IP.

## Wdrożenie (jednorazowo, 10 minut, konto Cloudflare darmowe)
```bash
cd backend
npm install
npx wrangler login
npx wrangler deploy
npx wrangler secret put ADMIN_TOKEN     # hasło do rejestru na żywo
```
Po `deploy` wrangler wypisze adres w stylu `https://akta-lessu-wspolny.<konto>.workers.dev`. Wpisz go do `src/content/config.json` jako `backendUrl`, commit, push. Bez adresu strona działa jak dotąd, tylko bez sekcji „Społeczność”.

## Rejestr na żywo w dniu premiery
```bash
curl -X PUT "$URL/rejestr" -H "Authorization: Bearer $ADMIN_TOKEN" -H "content-type: application/json" \
  -d '{"active":true,"header":"Rejestr statusów — Fundacja Sandomierska Memoria","lines":["1. Wzgórze Żmigrodzkie — nieznany","7. Świętopawelskie — [puste]"]}'
```
Co godzinę inne `lines` (do 24) i `notices` (komunikaty zarządu na stronie Fundacji). Wygodniej skryptem: `ADMIN_TOKEN=… node scripts/rejestr-dnia.mjs content-prywatne/rejestr-dnia.json` (patrz docs/DZIEN_PREMIERY.md). Strona pobiera co minutę. Plik `public/live/rejestr.json` zostaje jako zapas, gdy backend nie odpowiada.

## Pokój dwóch telefonów (pięć palców dwojga na dwóch ekranach)
W obrzędzie bramy 7 gracz tworzy pokój (kod z pięciu znaków) albo wpisuje kod od drugiej osoby. Oba telefony łączą się WebSocketem z `/pokoj/<kod>`; Durable Object `Room` przekazuje wiadomości między dokładnie dwoma gniazdami i nic nie zapisuje. Wysyłane są tylko pozycje palców w ułamkach ekranu, 20 razy na sekundę. Cudze palce rysują się na niebiesko; pięć punktów z obu telefonów razem zalicza obrzęd. Bez `backendUrl` sekcja „Dwa telefony" nie pojawia się.

## Kody gościa (sprawa dla przyjezdnych)
Jednorazowe kody dla kogoś, kto nie ma książki: hotel, punkt informacji, księgarnia dają kartkę z kodem `XXXX-XXXX`, gracz wpisuje go tam, gdzie kod z rozdziału. **Dziś wyłączone**: w `src/content/config.json` stoi `"guest": { "enabled": false, … }`, więc gra żadnego kodu gościa nawet nie wysyła, a pula na serwerze jest pusta.

Jak to działa: serwer zna tylko skróty kodów. Kod zużywa pierwsze urządzenie, które go poda; to samo urządzenie może go podać ponownie, inne dostaje odmowę. Nic o graczu nie jest zapisywane poza tym samym skrótem ziarna, co przy licznikach.

Włączenie (decyzja autora, w tej kolejności):
```bash
cd backend && npx wrangler deploy          # serwer w wersji z pulą kodów
```
```bash
ADMIN_TOKEN=… node scripts/kody-goscia.mjs 50 --wyslij   # losuje 50 kodów, skróty wysyła do puli
```
```bash
ADMIN_TOKEN=… node scripts/kody-goscia.mjs --stan        # ile kodów w puli, ile zużytych
```
Kody jawne lądują w `content-prywatne/kody-goscia-<data>.txt` (poza gitem; zrób kopię). Potem w `config.json` zmienić `enabled` na `true` i ustawić `unlockChapters` (dziś `[0]`: Prolog, czyli sprawa 1). Bez `--wyslij` skrypt tylko pokazuje przykładowe kody.

Liczba zużytych kodów to zarazem licznik rozpoczęć dla planu ratunkowego R1 (cel: 300 do 30 IX).

## Zerowanie liczników przed premierą
Liczniki społeczności zbierają też próby autora i testerów (tryb biegłego wysyła zdarzenia jak każdy gracz). Przed premierą trzeba je wyzerować, inaczej gracze zobaczą cudze próby:
```bash
curl -X DELETE "$URL/stats" -H "Authorization: Bearer $ADMIN_TOKEN"
```
Znikają liczniki i znaczniki „już policzono”. Zostają: rejestr na żywo i pula kodów gościa. Działa po `npx wrangler deploy` wersji z 24 XII 2026 lub nowszej.

## Co strona wysyła
`start` (przyjęcie zlecenia, raz na urządzenie), `pwa` (instalacja jako aplikacja, raz), `solved` i `gesture` z numerem bramy (raz na gracza), `rite` (brama, sekundy obrzędu do 3600, czy „na słowo”, godzina; bez treści), `reading_back` (odczyt odwzajemniony), `seventh_empty` / `seventh_filled`, `reply` i `choice` z identyfikatorem i opcją (od 24 XII także `choice` o identyfikatorze `wejscie`: czy scena wejścia została obejrzana do końca, czy pominięta), `hum` co 30 s podczas sceny nucenia. Identyfikator gracza to skrót ziarna. Nic więcej; żadnych adresów, nazw, pozycji.

## Limity planu darmowego
100 000 żądań dziennie na Workers, Durable Objects w planie darmowym od 2025. Przy 10 000 graczy dziennie to kilkanaście tysięcy żądań. Wystarczy.

## Pogoda i stan Wisły przez serwer gry (przygotowane, wyłączone)

Dziś gra pyta o pogodę (open-meteo.com) i o stan Wisły (IMGW) wprost z telefonu gracza. Nie wysyła żadnych danych o graczu, ale oba serwery widzą jego adres IP, a z IMGW telefon pobiera całą listę wodowskazów w kraju.

Od 24 XII 2026 serwer gry ma trasę `GET /miasto`, która zwraca `{ tempC, snowing, wislaCm, at }`. Serwer sam pyta oba źródła najwyżej raz na 30 minut dla wszystkich graczy razem (gdy oba milczą, ponawia po 2 minutach; gdy milczy jedno, zostawia poprzednią wartość). Logika jest w `backend/src/miasto.ts` i ma testy.

Włączenie, w tej kolejności:

1. `cd backend && npx wrangler deploy`
2. Sprawdzić w przeglądarce adres serwera z końcówką `/miasto`: powinna być temperatura i stan wody, nie puste pola.
3. W `src/content/config.json` zmienić `"cityRelay": false` na `true` i wypchnąć.

Po włączeniu telefon gracza łączy się wyłącznie ze stroną gry i z serwerem gry. Wtedy w `scripts/smoke.mjs` można usunąć z listy dozwolonych hostów open-meteo i IMGW, żeby test pilnował tego na stałe.

Czego nie sprawdziłem: prawdziwych odpowiedzi obu źródeł przez serwer, bo środowisko, w którym powstał kod, nie ma do nich dostępu. Sprawdzone są: rozbiór odpowiedzi na przykładowych danych, zachowanie przy braku źródeł, pamięć 30 minut i gra z włączoną flagą na podstawionej odpowiedzi. Dlatego krok 2 jest obowiązkowy.
