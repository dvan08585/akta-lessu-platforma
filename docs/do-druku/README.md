# Kartki do druku

Źródła są w HTML (jeden wspólny `druk.css`), gotowe PDF w podkatalogu `pdf/`. Po zmianie tekstu:

```bash
node scripts/druk.mjs
```

Skrypt składa kartkę biblioteczną z aktualnej treści sprawy 1 i drukuje wszystkie kartki do PDF (wymaga Playwrighta, jak test dymny).

## Playtest 1 (styczeń 2027)

| Plik | Dla kogo | Ile wydrukować |
|---|---|---|
| `playtest-1-prowadzacy` | Ty: co mówić, czego nie, tabela zbiorcza i progi | 1 |
| `playtest-1-arkusz` | Ty: punkty kontrolne i dziennik zdarzeń | 10 (po jednym na osobę) |
| `playtest-1-ankieta` | tester, po sesji | 10 |

Progi w tabeli zbiorczej: pierwsze trzy są z `docs/PLAYTEST.md` i z listy zadań (kill-switch: mniej niż 5 z 10 kończy sprawę 1). Dwa ostatnie (wejście, wyblakła zakładka) to moja propozycja po pomiarze lejka z 24 XII; możesz je zmienić przed drukiem.

### Wiadomość do testera (komunikator)

> Cześć! Piszę powieść kryminalną o Sandomierzu i robię do niej grę na telefon. Szukam dziesięciu osób, które przez pół godziny pograją przy mnie, a ja będę patrzeć i milczeć. Nie trzeba nic umieć ani znać Sandomierza. Potrzebny tylko Twój telefon. Znajdziesz pół godziny między [data] a [data]?

### Wiadomość dłuższa (e-mail)

> Dzień dobry,
>
> kończę powieść kryminalną, której akcja toczy się w Sandomierzu, i przygotowuję do niej grę na telefon: czyta się w niej stare dokumenty i rozwiązuje sprawę. Zanim pokażę ją komukolwiek więcej, chcę zobaczyć, jak radzi sobie z nią dziesięć różnych osób.
>
> Proszę o pół godziny. Przychodzi Pani / Pan z własnym telefonem, gra, a ja siedzę obok i notuję, w którym miejscu coś jest niejasne. Nie oceniam grającego, tylko grę. Nie zapisuję nazwisk, nie nagrywam, gra nie wymaga konta ani instalacji.
>
> Jedna prośba: do końca stycznia proszę nie opowiadać innym, co było w środku, bo każda osoba ma wejść bez podpowiedzi.
>
> Terminy do wyboru: [daty]. Miejsce: [miejsce].
>
> Z podziękowaniem
> [podpis]

### Kogo szukać (z `docs/PLAYTEST.md`)

Dziesięć osób, każda osobno: trzy spoza Sandomierza, dwie powyżej 60 lat, dwie w wieku 16–22, jedna, która nie czyta kryminałów, jedna grająca na telefonie codziennie, jedna z niepełnosprawnością wzroku albo ruchu, jeśli to możliwe. Co najmniej trzy iPhone'y i trzy Androidy.

## Biblioteki i kluby książki (szkice, czekają na Twoją zgodę)

| Plik | Co to jest |
|---|---|
| `biblioteka-sprawa-1` | „Sprawa 1 w ciemności, 45 minut”: scenariusz wieczoru w bibliotece bez telefonów, z dokumentami do rozdania i kluczem dla prowadzącego |
| `klub-ksiazki-protokol` | protokół posiedzenia dla klubu książki: jedna kartka, która zamienia spotkanie w naradę biegłych |

Obie kartki nie zawierają adresu gry, nazw instytucji ani logo: adres dopisuje się po decyzji o domenie, a wysyłka do koordynatorów jest Twoją decyzją. Treść dokumentów jest ta sama, co w sprawie 1 w grze, więc niczego nowego nie zdradzają.
