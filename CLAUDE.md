# Học tiếng Việt

Freie Lern-App für nördliches Vietnamesisch, Kurssprache Englisch, dazu Deutsch (Oberfläche, Kapitel 1 und 2). Überblick und Startbefehle stehen in README.md.

## Gestaltung

`design/DESIGN.md` ist verbindlich, für hell und dunkel gleichermaßen. Vor jeder Arbeit an der Oberfläche lesen.

- Nur Elemente, Schriftstufen, Farben und Zeichen verwenden, die dort stehen.
- Neue sichtbare Elemente zuerst im Baukasten (`design/kit/`) zeichnen, messen und zeigen. Erst nach einem ausdrücklichen Ja bauen, dann Regelblatt, DESIGN.md und die Tabelle „Stand“ im selben Schritt ergänzen.
- Farben nie von Hand in `src/tokens.css` ändern, sondern im Baukasten, danach `python3 design/kit/build.py`.
- Alles Geschriebene sitzt im Raster. Messen statt schätzen.

## Inhalte

- `npm test` muss grün sein. Die Tests melden Sätze mit Wörtern, die noch nicht dran waren.
- Jeder neue oder geänderte englische Text bekommt im selben Schritt sein Deutsch in `src/de/`, einfach genug für ein neunjähriges Kind. Seiten in beiden Sprachen messen.
- Vietnamesische Sätze sind erst sicher, wenn eine Muttersprachlerin sie geprüft hat.

## Code

- Keine Übernahme alter Speicherstände und keine Kompatibilität mit alten Formaten, solange die App noch niemand benutzt.
