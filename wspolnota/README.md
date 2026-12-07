# Nasza Wspólnota

Interaktywny prototyp aplikacji dla wspólnoty 24 mieszkań w Ożarowie Mazowieckim. Pokazuje ogłoszenia, obsługę zgłoszeń, ankiety, kalendarz i dokumenty.

## Uruchomienie lokalne

W katalogu projektu uruchom:

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

Otwórz http://127.0.0.1:3000/. Projekt składa się z plików statycznych i działa bez instalacji zależności.

## Scenariusz demonstracyjny

1. Jako mieszkaniec zgłoś usterkę bramy.
2. Przełącz widok na administratora, przypisz sprawę, zmień status i opublikuj alert.
3. Wróć do widoku mieszkańca, sprawdź status, potwierdź odczyt i odpowiedz na ankietę.

Dane są fikcyjne. Zmiany zapisują się w pamięci lokalnej przeglądarki. Przełącznik ról służy wyłącznie do demonstracji. Przed pilotażem z danymi mieszkańców projekt wymaga kont, kontroli dostępu po stronie serwera i wspólnej bazy danych.
