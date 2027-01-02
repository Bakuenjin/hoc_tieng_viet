# Das Schulheft

Die App sieht aus wie ein vietnamesisches Schulheft und bedient sich wie eine moderne App. Dieses Dokument und die Tafeln daneben sind verbindlich. Was hier nicht steht, wird nicht nebenbei erfunden, sondern zuerst hier ergänzt und abgestimmt (Abschnitt 14).

| Was | Wo |
|---|---|
| Alle Tafeln zum Durchsehen | [boards/index.html](boards/index.html) im Browser öffnen |
| Regelblätter 1 bis 14 | `boards/regeln/` |
| Alle Screens | `boards/hell/` und `boards/dunkel/` |
| Farben für die App | `src/tokens.css`, erzeugt aus dem Baukasten |
| Icons | `icons.json`, erzeugt aus dem Baukasten |
| App-Icon | `public/`, gezeichnet in `kit/appicon.py` |
| Baukasten zum Zeichnen und Messen | `kit/` |
| Leinwand zum Besprechen | [claude.ai](https://claude.ai/artifact/YG9RxmwbYTokX58cArSMes) |

## 1. Drei Ebenen (Blatt 1)

Jedes Element gehört zu genau einer Ebene. Daraus folgt, wo es liegen darf.

| Ebene | Was | Wo |
|---|---|---|
| Umschlag | Navigation | Außerhalb der Seite, bleibt beim Scrollen stehen |
| Geschrieben | Text, Linien, Icons, Listen, Knöpfe, Felder | Streng im Raster |
| Eingeklebt | Zettel, Rückfragen, Meldungen, Wortzettel, Schild | Frei, bis 2 Grad schief, mit Papier und Schatten |

- Knöpfe und Felder haben zwar eine Füllung, sind aber ausgemalte Kästchen. Sie liegen immer im Raster.
- Listen werden geschrieben, nie als Karten eingeklebt.
- Innerhalb eines Zettels gelten 8er-Schritte statt Kästchen.

**Der Umschlag ist bedruckt (Blatt 13)**, wie ein vietnamesisches Schulheft: Nón lá, Stern, Phở, Lotus, Pfirsichblüte, Schildkrötenturm, Dschunke, Moped, Lampion, Bronzetrommel, Bambus und Cà phê phin, dazwischen die fünf Tonzeichen.

- Ton in Ton, nur ein Hauch heller als der Umschlag. Nie bunt, denn das Papier davor bleibt die Hauptsache.
- Gezeichnet mit dem 2-px-Strich der Icons. Die Kachel ist 20 mal 18 Kästchen groß und wiederholt sich ohne Naht. Sie bleibt beim Scrollen stehen.
- Am Handy ist die Leiste unten bedruckt, halb so groß, damit ganze Motive neben und unter die Laschen passen. Die unterste Reihe steht auf dem Rand.
- Wer im Gerät mehr Kontrast einstellt, bekommt den Umschlag ohne Druck.
- Ein neues Motiv muss man in Vietnam sofort erkennen. Gezeichnet wird in `design/kit/coverprint.py`.

**Das App-Icon (Blatt 14)** ist ein Stück vom Umschlag: ein weißes ê, dessen Dach ein gelber Nón lá ist.

- Dahinter stehen die Motive vom Umschlag, um den Buchstaben herum gesetzt, damit er keins anschneidet. Der Druck ist heller als in der App, sonst sähe man ihn auf dem Homescreen nicht.
- Quadratisch und ohne Transparenz, die Ecken schneidet jedes Gerät selbst. Für Android gibt es eine Fassung mit mehr Rand, weil dort auch ein Kreis ausgeschnitten wird.
- Bei 60 und 29 px muss man das ê sofort erkennen.

## 2. Raster (Blatt 1)

- Ein Kästchen ist 24 px groß, also `1.5rem`. Größere Systemschrift vergrößert das Raster mit.
- Position, Breite, Höhe und Abstand sind ganze Kästchen. Es gibt keine Zwischenwerte. Passt etwas nicht, bekommt es ein Kästchen mehr. Einzige Ausnahme sind die Wörter innerhalb einer geschriebenen Zeile.
- Das Raster beginnt links oben auf der Seite und scrollt mit dem Inhalt.
- Jede Seite ist ganze Kästchen hoch, unten wird nie eins angeschnitten. Was vom Fenster übrig bleibt, gehört dem Umschlag. Am Handy wachsen die Laschen um diesen Rest, 50 bis 73 px, die offene ist immer 10 px länger. Unter ihr bleiben 8 px, auf einem iPhone dazu der Platz für den Home-Strich.
- Links sind 3 Kästchen Rand: eins bleibt frei, in Spalte 2 stehen Haken, Kreuze und Lautsprecher, dann kommt die rote Linie und noch ein freies Kästchen. Inhalt beginnt in Spalte 4. Rechts ist am Handy 1 Kästchen Rand, ab 800 px sind es auch 3. Was übrig bleibt, bleibt weiß.
- Der Inhalt braucht mindestens 12 Kästchen. Auf Handys unter 384 px Breite sind es deshalb links nur 2 Kästchen Rand, und die Zeichen stehen ganz außen.
- Die Handytafeln im Baukasten zeigen noch den schmalen Rand mit 13 Kästchen Inhalt, außer den Übungen mit Schreiblinie.
- 1 Kästchen Abstand nach einem Titel, 2 zwischen Abschnitten.
- Text 1 hoch, Knöpfe und Felder 2 hoch, Icons 1 mal 1, Tippflächen mindestens 2 mal 2. Kleinere Icons bekommen eine unsichtbare größere Tippfläche.

## 3. Schrift (Blatt 2)

| Stufe | Schrift | Größe | Höhe |
|---|---|---|---|
| Zahl | Lexend 600 | 68 px, das Wort dazwischen 34 px | 3 |
| Titel | Lexend 600 | 34 px, Großbuchstabe = 1 Kästchen | 2 |
| Aufgabe | Lexend 600 | 24 px | 2 |
| Abschnitt | Lexend 600, unterstrichen | 18 px | 1 |
| Text | Lexend 400 | 16 px | 1 |
| Klein | Lexend 400, Bleistift | 13 px | 1 |
| Schreibschrift | Playwrite DE Grund 300 | 23 px, kleine Buchstaben = ½ Kästchen | 2, in Kästen 3 |
| Schreibschrift groß | Playwrite DE Grund 300 | 46 px, kleine Buchstaben = 1 Kästchen | 4 |

- Im Ergebnis sind nur die Zahlen groß, „von“ steht in der Größe des Titels dazwischen. So passt auch „10 von 10“ auf ein Handy mit 360 px.
- Andere Größen gibt es auf der Seite nicht. Laschen haben 12 px, Zettel 15 px.
- Lexend erklärt. Schreibschrift gibt es nur für Vietnamesisch, und nur wenn das Wort die Hauptsache ist. Lesetexte stehen in Lexend.
- Im Fließtext steht Vietnamesisch in Lexend 600 und in Tinte.
- Druckschrift schwebt 4 px über der Linie, Schreibschrift sitzt genau darauf.
- Nur der Anfang einer Zeile sitzt auf einem Kästchen. Zwischen zwei geschriebenen Wörtern ist immer ½ Kästchen frei, auch beim Tippen.
- Verschiebung nach unten bei Zeilenhöhe `L` und Größe `s`: Lexend `L/2 - 0.375s - 4px`, Playwrite `L/2 - 0.4545s`.
- Die Schreibschrift ist **unverbunden**, jeder Buchstabe steht für sich. Die verbundene „Playwrite Việt Nam“ gab es bis 01.01.2027: Buchstaben mit Akzent hingen dort nicht mit den anderen zusammen, und das „r“ mit Schleife sah ungewohnt aus.

## 4. Farben (Blatt 3 und 10)

- **Tinte:** Vietnamesisch, Linien, Knöpfe, Tonkurven, alles zum Antippen.
- **Druck:** Titel und Erklärungen.
- **Bleistift:** Nebensachen und Übersetzungen.
- **Rotstift:** nur Korrekturen. Nie für Knöpfe, auch nicht für „Löschen“ oder „Aufnehmen“.
- **Marker:** Gelb für Wörter, Rosa für Grammatik, Blau für Töne, Grün für Lesen. In Übungen zeigt Blau außerdem die gewählte Antwort.
- Farbe ist nie das einzige Zeichen. Icon, Wort oder Haken stehen immer dabei. Einzige Ausnahme sind die roten Kästchen im Fortschritt: Haken und Kreuz stehen dafür am Ende in der Liste.

## 5. Markieren (Blatt 3)

| Zeichen | Bedeutung |
|---|---|
| Marker | Darum geht es, einmal pro Abschnitt. In der Situation einer Übung bis zu zweimal: wer der andere ist und, wenn es zählt, wer man selbst ist |
| Unterstrichen | Kann man antippen, nur in Druckschrift |
| Wortzettel | Vietnamesisches Wort, das man antippen oder verschieben kann |
| Linie über die ganze Breite | Überschrift |
| Doppelt unterstrichen | Fertig und richtig. Ein halbes Kästchen unter der Zeile, damit die Punkte frei bleiben |
| Rot durchgestrichen | Falsch, bleibt lesbar |
| Rotes Wort über der Zeile | In Druckschrift, in der freien Reihe darüber. Mit Häkchen nach unten fehlt es an dieser Stelle, über einem durchgestrichenen Wort ist es das richtige |
| Roter Akzent am Buchstaben | Nur der Akzent stimmt nicht. Was fehlt, steht rot an seinem Platz, was falsch war, wird so blass wie die Schreiblinie, was richtig war, bleibt in Tinte. Bleistift wäre für so kleine Striche zu kräftig. Bis zu 3 solche Wörter sind eingekreist |
| Rote Wellenlinie | Unsicher, kommt bald wieder |
| Rot eingekreist | Genau hier war der Fehler |
| Gestrichelter Kasten | Hier fehlt etwas |
| Ausgemalte Kästchen | Fortschritt oder Zeit. Rot heißt: beim ersten Versuch falsch. Zum Rahmen bleiben 2 px Papier frei, zwischen zwei Kästchen 3 px, damit Rot und Tinte sich nie berühren |
| Haken oder Kreuz im Rand | Kann ich, kann ich noch nicht |

## 6. Knöpfe und Felder (Blatt 4)

- **Haupt:** ausgemalt, weiße Schrift. Einer pro Seite.
- **Neben:** 2 px umrandet. Bis zu zwei.
- **Klein:** unterstrichener Text.
- **Nur Icon:** 2 mal 2 umrandet, mit kleinem Wort darunter, wo Platz ist.
- **Hilfen:** bis zu drei Icons in einem gemeinsamen Kasten, je 2 breit, mit einem Strich dazwischen. Ohne Wort, aber immer mit Vorlesenamen.
- **Wortzettel:** lose und leicht schief. Auf der Linie rasten sie ein und bleiben Zettel, bis geprüft wird. Erst das Ergebnis steht in Schreibschrift.
- Antippen schickt einen Wortzettel ans Ende der Reihe oder zurück. Gezogen kommt er genau dorthin, wo man ihn loslässt, auch innerhalb der Reihe. Unter der Linie losgelassen, geht er zurück. Beides geht immer, Ziehen ist nie nötig.
- **Kästchen zum Ankreuzen:** Das Wort steht 8 px neben seinem Kästchen, zum nächsten Kästchen bleibt deutlich mehr. Mehrere nebeneinander sind je 4 breit.
- **Regel dahinter:** Was man antippen oder verschieben kann, ist ein Zettel. Was fertig ist, ist geschrieben. Durch einen Akzent läuft nie ein Strich.
- **Auf gelben Zetteln:** dunkle Druckfarbe mit gelber Schrift. Violett wirkt auf Gelb schmutzig.
- Ecken 4 px. Gedrückt: Umschlagfarbe und 2 px tiefer. Tastatur: zweiter Rahmen in Tinte. Gesperrt: Linienfarbe mit Schrift in Bleistift.
- Auswahl und Schalter sind Kästchen zum Abhaken.
- Geschrieben wird auf einer blassen Linie mit feinen Hilfslinien. Ein Hinweis steht klein auf der leeren Linie und geht beim ersten Buchstaben.
- **Telex** ist ein Kästchen in den Settings unter „Accents“. Am Handy ist es aus, am Computer an, bis man selbst wählt. Nur wer noch nicht gewählt hat, bekommt am Computer den Hinweis auf der Linie.
- Der Cursor bleibt im Schreibfeld, egal welchen Knopf der Aufgabe man drückt.
- **Code:** eine Ziffer pro Kästchen, in vier umrandeten Fünfergruppen, zwei nebeneinander. Steht gedruckt, als Abschnitt. Beim Eingeben ist eine Gruppe gestrichelt, bis sie voll ist, und das nächste Kästchen ist blau. Nur Ziffern, weil eine vietnamesische Tastatur Buchstaben wie „dd“ beim Tippen verändert.
- Lange Sätze gehen in der nächsten Zeile weiter. Jede Zeile ist 2 hoch, dazwischen bleibt ein Kästchen frei. „g“ hängt 10 px nach unten, „Ổ“ ragt 31 px nach oben, so berühren sie sich nie. Nach dem Prüfen bricht der Satz genau dort um, wo er beim Schreiben umbrach.

## 7. Icons (Blatt 5)

- Ein Kästchen groß, 2-px-Strich, runde Enden, nie bunt. Flächen werden nie gefüllt.
- Flächen und Kästen haben eine kleine Lücke, als würde der Stift kurz abheben.
- Farbe kommt vom Kästchen dahinter. Nur-Icon-Knöpfe haben immer einen Vorlesenamen.
- Ein Icon zeigt, worum es geht, nicht irgendein Zeichen. Ein Minus heißt immer „weniger“ oder „entfernen“ und kommt sonst nirgends vor.
- **Langsam** ist die Schnecke aus Lucide (ISC-Lizenz), unverändert und ohne Schallwelle. Sie ist das einzige übernommene Zeichen, der Lizenztext steht in `public/licenses.txt`.
- **Gespräch** ist eine Sprechblase mit zwei Schriftzeilen.
- **Wörter** ist ein Stapel Karteikarten mit dem Buchstaben ă.
- **Wortzettel** sind zwei versetzte Zettel, **Tippen** ist eine Tastatur. Beide wechseln die Art zu schreiben.

## 8. Navigation (Blatt 5 und 11)

- Handy: vier Registerlaschen unten, mit Icon und Wort. **Learn** ist der Weg nach vorn, **Practise** alles Gelernte, **Look up** zum Nachschlagen. **Settings** ist grau, weil es zu keinem Bereich gehört. Die offene Lasche ist aus Papier, länger und halbfett.
- Ab 800 px: dieselben Laschen links, waagerecht lesbar. Es liegt immer genau eine Seite offen, auch auf breiten Bildschirmen. Eine zweite mit der Übersicht gab es bis 29.12.2026. Sie wiederholte nur die Laschen und stellte in Übungen einen zweiten großen Knopf daneben.
- **Settings** ist am Computer eine eigene Lasche ganz unten und gehört zu keinem Bereich. Offen ist sie aus Papier wie die anderen.
- **Learn** öffnet immer das Kapitel, in dem man gerade ist. Der Pfeil darüber führt zu **All chapters**. Von Kapitel zu Kapitel geht es nur über diese Übersicht, nicht über Links am Anfang oder Ende eines Kapitels.
- Am Handy geht das Papier unter den Laschen weiter. Über das Ende hinaus lässt sich die Seite nicht ziehen, sonst löst sie sich von ihnen.
- **Sync** ist eine Unterseite der Settings. Dort steht nur eine Zeile mit dem Zustand. Rückfragen, die alle Geräte betreffen, sagen „on all your devices“.
- Unterseiten haben oben links den Pfeil zurück und daneben klein, wohin er führt. Beides zusammen ist eine Fläche zum Antippen, zwei Kästchen hoch. Übungen haben ein Kreuz statt des Pfeils.

## 9. Zeilen und Listen (Blatt 7)

- Eine Zeile ist 2 hoch, dazwischen bleibt 1 frei. Dicht stehen nur Wörter und Ergebnisse.
- Oben steht der Name als Abschnitt, darunter klein der Zustand in Bleistift. Rechts der Pfeil.
- **Schritt auf dem Pfad:** Kasten mit Nummer oder Icon an einer Linie. Ausgemalt mit Haken rechts ist geschafft, umrandet ist jetzt dran, gestrichelt und in Bleistift kommt später. Zwischen geschafften Schritten ist die Linie durchgezogen, danach gestrichelt.
- **Der aktuelle Schritt** ist als einziger markiert und hat den einzigen Knopf. Darunter stehen seine zwei Hälften: Wörter, dann Grammatik.
- **Kapitel in der Übersicht:** gezeichnet wie ein Schritt auf dem Pfad, aber immer mit Pfeil rechts. Das aktuelle ist gelb markiert. Darunter steht, wie weit man ist, bei späteren, was sie enthalten.
- **Bereich:** Markerfeld mit Icon, auf Practise und Look up.
- **Thema:** Haken im Rand ist fertig, Kreuz ist fertig, aber wackelig.
- **Übung:** rechts die letzten fünf Antworten, die neueste ganz rechts.
- **Leer:** ein Satz in Bleistift und ein Weg weiter.

## 10. Übungen (Blatt 8)

**Wer schreibt, findet alles immer am selben Platz. Beim Prüfen kommt nur etwas dazu, nichts rückt, nichts wechselt die Größe.** Das gilt für Sätze, Wörter, Zahlen und Gespräche, mit Tastatur und mit Wortzetteln, am Handy und am Computer. Gebaut in `src/ui/run/desk.tsx`, gezeichnet in `kit/desk.py`.

| Reihe | Was | Verhalten |
|---|---|---|
| 2 | Kopf mit Kreuz und Kästchen | |
| ab 4 | **Aufgabe:** Situation oder Anweisung als Text, darunter der Satz in 18 px halbfett | Wächst von oben nach unten. Dazwischen ist genau ein Kästchen frei, ab zusammen 5 Reihen keins. Was übrig bleibt, liegt vor der Schreiblinie, nie in der Aufgabe |
| 10 bis 14 | **Antwort:** zwei Linien, von Anfang an | Liegt fest. Drei Linien nur, wenn die Lösung sie braucht |
| 17 und 18 | **Leiste:** links 6 breit die Hilfen, rechts der Knopf, am Handy den Rest breit, am Computer 9 | Liegt fest. Aus Check wird am selben Platz Continue |
| ab 20 | Tastatur, Wortzettel oder Akzente zur Auswahl. Danach das **Ergebnis** | Lösung in Druckschrift, kleine Bedeutung, ein Grund |

- **Situation:** in Textgröße, nie klein. Markiert ist, was die Anrede entscheidet, zum Beispiel „a little older than you“. Die Stellen findet `src/lib/scene.ts`. Bei einer Anweisung ist markiert, was herauskommen soll.
- **Ist der Ton die Aufgabe,** stehen Lautsprecher und Schnecke dort, wo sonst der Satz steht. Sonst kommen sie erst nach dem Prüfen in die Leiste, denn vorgelesen wird die Lösung. Davor steht dort nur, womit man schreibt.
- **Schreibschrift ist nur, was man selbst geschrieben hat.** Aufgabe und Lösung sind gedruckt.
- **Ein Grund, ein Platz.** Sagt er nur, was der Rotstift getan hat, folgt die Regel dazu. Einen gelben Zettel gibt es hier nicht.

Übungen zum Antippen bleiben beim alten Aufbau: Kopf, Aufgabe groß (24 px), Antwort, Urteil, Knopf unten. Auch dort steht die Situation in Textgröße und markiert, aber nur, wenn man sie zum Lösen braucht.

**Nur zeigen, was man zum Lösen braucht.** Nichts doppelt sagen und nie die halbe Lösung verraten. Die Übersetzung kommt nach der Antwort, unter den richtigen Satz.

| Übung | Davor sichtbar |
|---|---|
| Umformen | Anweisung und vietnamesischer Satz, kein Englisch |
| Lücke | Fehlt das Wort für eine Person, die Situation, sonst die Bedeutung, nie beides |
| Fehler finden | „Tap the mistake“, was der Satz heißen soll, und der Satz. Ohne die Bedeutung wäre „Ich habe drei Schwestern“ statt zwei kein Fehler. Die Situation bei jedem Satz, in dem eine Anrede falsch sein könnte, auch wenn der Fehler woanders steckt. Sonst verrät sie ihn |
| Satz bauen | Situation und Bedeutung, denn die Anrede hängt vom Gegenüber ab |
| Hören, Verstehen, Antworten, Zahlen, Töne, Wer spricht, Stammbaum | Nur die Frage. Was gesagt wurde, steht erst nach der Antwort da |
| Gespräch | Der Satz des anderen zum Lesen und Hören, dann wie beim Satzbauen. Seine Übersetzung kommt erst nach der Antwort |
| Wort schreiben | Bedeutung. Der Hinweis zu den Akzenten nur bei den ersten 5 Wörtern. Wer den Akzent gleich mittippt, bekommt die Auswahlkästen nicht zu sehen |

- **Richtig:** Die Antwort wird doppelt unterstrichen, danach spricht die Stimme. Der Grund steht dabei, denn vielleicht war sie nur geraten. Weiter geht es mit Continue.
- **Fehlende und falsche Wörter** schreibt der Rotstift über die Zeile, in die freie Reihe. So bleibt jedes eigene Wort stehen. Bei mehr als 6 Änderungen, oder wenn mehr falsch als richtig ist, streicht er nur durch.
- Verglichen wird immer mit der richtigen Lösung, die dem eigenen Satz am nächsten ist. Was richtig geschrieben ist, wird nie durchgestrichen. Ein vergessenes letztes Wort steht vor dem Satzzeichen.
- Der Grund nennt das Wort: „**phải** is missing“, nie „Something is missing“.
- **Akzente** zählen in Sätzen nicht, nur beim Wörterschreiben. Wer sie versucht, darf nie schlechter dastehen als jemand, der sie weglässt. Stimmen die Wörter, ist der Satz richtig und doppelt unterstrichen, und der Rotstift korrigiert die Akzente darin. Der Hinweis dazu steht ohne Haken.
- Falsche Akzente werden direkt im Satz gezeigt, nie nur mit Worten. Jedes Zeichen eines Buchstabens steht genau einmal da: „bó“ statt „bố“ bekommt nur ein rotes ^, das ´ bleibt in Tinte.
- Stehen ein falsches und ein fehlendes Zeichen über demselben Buchstaben, bleibt das geschriebene, wo es ist, und das richtige steht rot darüber: 7 px höher, über zwei Zeichen 12 px. Ein „i“ verliert seinen Punkt, sobald es einen Ton trägt. War der Ton falsch, kommt der Punkt zurück, und der blasse Ton steht darüber.
- Der Kringel wächst mit, nach oben mit den Akzenten, nach rechts und unten für einen Punkt unter dem Buchstaben oder ein „ư“ am Ende. Er läuft nie durch einen Akzent.
- Nichts springt von selbst weiter, auch nicht bei Wörtern und Tönen.
- **Falsch:** Die eigene Antwort bleibt stehen, das Kreuz steht daneben im Rand. Ein Wort an der falschen Stelle wird durchgestrichen und wandert im Bogen über den Platz, an den es gehört. Der Bogen bleibt stehen, wenn beide in derselben Zeile sind. Weiter geht es erst mit Continue.
- **Lücke:** Kasten 3 breit und 3 hoch. Er steht im Satz wie ein Wort, mit derselben Lücke davor und danach. Spart das eine Zeile, ist er 2 breit. In der zweiten Zeile hält er ein Kästchen Abstand nach oben.
- Kästchen zählen nur den ersten Versuch. Falsche sind rot und bleiben es, auch wenn die Aufgabe am Ende noch einmal kommt und stimmt. Das gilt für Übungen, Töne und Tests. Gibt es mehr Aufgaben als Kästchen, teilen sich zwei eins, und es wird rot, sobald eine davon falsch war. Beim Wörterlernen und bei Fragen zum Text zeigen die Kästchen, wie viel schon sitzt, dort gibt es kein Rot.
- **Handschrift** ist, was der Lernende schreibt, auch Zahlen. Was andere sagen, steht gedruckt.
- **Höflicher geht immer:** Fehlt nur „ạ“ oder nach oben das „Ich“, ist der Satz richtig. Darunter steht klein „Even more polite“ mit der volleren Form.
- Ein Druck auf Enter tut immer nur eins: prüfen oder weitergehen.
- **Wortzettel:** der Satz und 3 bis 4 Wörter mehr. Sie kommen aus den Lücken und typischen Fehlern dieses Satzes, der Rest aus den zuletzt gelernten Wörtern. So muss man wählen und nicht nur sortieren.
- Aufnahmen malen ein Kästchen pro Sekunde aus.

## 11. Zettel und Meldungen (Blatt 9)

| Form | Wofür |
|---|---|
| Merkzettel | Ein Merksatz, höchstens drei Zeilen. Gelb, mit Klebestreifen |
| Klammerzettel | Erscheint beim Tippen auf einen späteren Schritt. Sagt, was zuerst kommt, und bietet den Test an |
| Rückfrage | Vor allem, was man nicht zurücknehmen kann. Der sichere Weg ist der Hauptknopf |
| Meldung | Papierstreifen oben. Sagt, was los ist und was hilft |
| Schild | „Tiếng Việt“, beim allerersten Start und am PC auf dem Umschlag |

Höchstens zwei Zettel pro Seite. Wortzettel und Schild zählen nicht mit.

**Sprache:** kurz, konkret, ohne Lob und ohne Ausrufe. „You swapped chưa and rồi 4 times this week.“ statt „Oh no! Keep going!“.

**Deutsch** ist für ein Kind von neun Jahren geschrieben: durchgehend „du“, kurze Sätze, keine Fachwörter außer Verb und Nomen (Namenwort). Statt „Eigenschaft“ steht das Wort selbst da, zum Beispiel „Wörter wie **khỏe**“.

## 12. Dunkelmodus (Blatt 10)

Nachts wird das Heft zu einem Heft mit schwarzem Papier und Gelstiften. Er ist gleichwertig zum hellen Heft: Jedes Element wird immer in beiden gezeichnet und geprüft.

- Papier `#1E2130`, Schiefer mit Tinte. Karo, Umschlag, Bleistift und Randlinie sind Mischungen daraus.
- Marker, Laschen, gelbe Zettel und das Schild bleiben frisch und hell, mit dunkler Schrift darauf. Nie abdunkeln.
- Weißes Papier wird zu dunklem Karton: Wortzettel, Rückfragen und Meldungen. Nachts blendet nichts.
- Der Marker deckt im Dunkeln die ganze Schrift ab.
- Die App folgt dem Gerät. In den Einstellungen kann man weißes oder dunkles Papier fest wählen.

## 13. Bildschirmgrößen und Bewegung (Blatt 11)

- Inhaltsbreite = Seitenbreite minus Ränder, abgerundet auf ganze Kästchen. Am Handy sind das 4 Kästchen, ab 800 px 6, unter 384 px 3. Eine Seite ist höchstens 26 Kästchen breit, der Inhalt also 20.
- Titel im Pfad und die kleine Zeile darunter dürfen umbrechen, dann wird der Schritt ein Kästchen höher.
- **Zwei Sprachen:** Alles, was die App sagt, gibt es auf Englisch und Deutsch, und Deutsch ist meist länger. Jede Seite wird in beiden Sprachen gemessen. Ein kleines Wort unter einem Icon-Knopf beginnt mit dem Knopf und darf rechts darüber hinausragen, aber nie das nächste berühren.
- Titel brechen um und brauchen dann 4 Reihen. Sätze brechen nur zwischen Wörtern um.
- Zwei Knöpfe nebeneinander brauchen 12 Kästchen, sonst stehen sie untereinander.
- **Knopf einer Übung zum Antippen:** Er bleibt beim Scrollen im Bild. Unter ihm ist dabei immer ein ganzes Kästchen frei, am Ende der Seite sind es zwei.
- **Mit Tastatur am Handy:** Sie verdeckt nur den Teil unter der Leiste, und dort steht danach das Ergebnis. Die Laschen sind so lange weg. Auf einem iPhone mit 793 px Höhe passt das bei 97 von 100 Aufgaben ohne jede Änderung.
- Reicht der Platz nicht, fällt der Reihe nach etwas weg: die leeren Reihen vor der Schreiblinie und über der Leiste, dann das freie Kästchen in der Aufgabe, zuletzt die freien Reihen um den Kopf. Entschieden wird das einmal, und es bleibt auch nach dem Prüfen so. Schriftgrößen ändern sich nie. Reicht auch das nicht, rollt die Seite, der Knopf bleibt über der Tastatur, und die Zeile, in der man schreibt, bleibt zu sehen.
- In Schreibfeldern soll das iPhone weder Kontaktdaten noch Wörter vorschlagen. Jedes Feld bekommt dafür `NO_AUTOFILL` aus `src/lib/autofill.ts`.
- Alles zu Bewegung und Klang steht in Abschnitt 16.

## 14. Neue Elemente (Blatt 12)

1. **Gibt es das schon?** Zuerst in den Regelblättern nachsehen.
2. **Ebene bestimmen.** Umschlag, geschrieben oder eingeklebt.
3. **Zeichnen.** Im Baukasten, hell und dunkel, mit allen Zuständen.
4. **Messen.** Raster und Kontraste automatisch prüfen.
5. **Abstimmen.** Vorschlag zeigen und auf ein Ja warten. Vorher wird nichts gebaut.
6. **Bauen und eintragen.** Regelblatt, dieses Dokument und die Tabelle unten im selben Schritt ergänzen.

Fragen, die jedes Element besteht:

- Sitzt es im Raster, oder klebt es sichtbar?
- Nur vorhandene Schriftstufen und Farben?
- Rot nur, wenn etwas falsch war?
- Verständlich auch ohne Farbe?
- Tippfläche mindestens 2 mal 2?
- Zustände: normal, gedrückt, Tastatur, gesperrt?
- Leer, sehr lang und sehr klein ausprobiert?
- Hell und dunkel geprüft?

### Stand

| Element | Stand | Datum |
|---|---|---|
| Raster, Ebenen, Schrift, Farben, Markieren (Blatt 1 bis 3) | gebaut | 29.12.2026 |
| Knöpfe, Icons, Navigation (Blatt 4 und 5) | gebaut | 29.12.2026 |
| Papierfarbe im Dunkelmodus | gebaut | 29.12.2026 |
| Screens: Start, Grammatik, Satz bauen, Korrigiert, Ein Wort, Wortseite, Schwachstellen, Lesen, Computer | gebaut | 29.12.2026 |
| Zeilen, Übungen, Zettel, Dunkelmodus, Größen, Ablauf (Blatt 7 bis 12) | gebaut | 29.12.2026 |
| Screens: Erster Start, Meine Wörter, Meine Grammatik, Sechs Töne | gebaut | 29.12.2026 |
| Screens: Neues Wort, Bedeutung, Schreiben, Akzent wählen | gebaut | 29.12.2026 |
| Screens: Lücke, Fehler finden, Wer spricht, Ton-Quiz | gebaut | 29.12.2026 |
| Screens: Stammbaum, Vorlesen, Testergebnis, Einstellungen, Rückfrage | gebaut | 29.12.2026 |
| Wortzettel bleiben auf der Linie liegen, auch bei „Fehler finden“. Doppelstrich unter den Punkten | gebaut | 29.12.2026 |
| Lernpfad, drei Laschen, Lektion in Teilen, Practise und Look up | gebaut | 29.12.2026 |
| Aufgaben auf das Nötige gekürzt, Tafel „Turn it around“ | gebaut | 29.12.2026 |
| Schreibfeld mit mehreren Zeilen, Tafel „Type“ | gebaut | 29.12.2026 |
| Falsche Akzente im Satz, Tafel „Accents“ | gebaut | 29.12.2026 |
| Fehlende und falsche Wörter im Satz, Tafel „Missing“ | gebaut | 29.12.2026 |
| Gleiche Lücken zwischen geschriebenen Wörtern | gebaut | 29.12.2026 |
| Falsche Aufgaben im Fortschritt rot, mit schmalem Papierrand | gebaut | 29.12.2026 |
| Kapitel-Übersicht, Tafel „Chapters“ | gebaut | 29.12.2026 |
| Seiten enden mit einem ganzen Kästchen, Settings als eigene Lasche | gebaut | 29.12.2026 |
| Bewegung und Klang, Stempel, Schalter in den Settings | gebaut | 29.12.2026 |
| Wortzettel ziehen und umsortieren | gebaut | 29.12.2026 |
| Verstehen, Antworten, Zahlen, Gespräch, Tafeln „Mean“ bis „Talked“ | gebaut | 29.12.2026 |
| Eine Seite statt zwei auf breiten Bildschirmen, breiterer Rand | gebaut | 29.12.2026 |
| Bedruckter Umschlag (Blatt 13), am Handy in der Leiste | gebaut | 30.12.2026 |
| Settings als vierte Lasche am Handy, Papier unter den Laschen, Pfeil zurück mit Text (Blatt 5) | gebaut | 30.12.2026 |
| Übungen mit offener Tastatur | gebaut | 30.12.2026 |
| Sync: Code in Kästchen (Blatt 4), Tafeln „Sync“ bis „SyncDelete“ | gebaut | 30.12.2026 |
| Sprachwahl in den Settings (Kästchen zum Ankreuzen, wie beim Papier), Deutsch für Oberfläche, Kapitel 1 und 2 | gebaut | 01.01.2027 |
| Übungen mit Schreiblinie: feste Plätze, Hilfen neben dem Knopf, Situation markiert, Rotstift über der Zeile (Blatt 8), Tafeln „Type“ bis „Talk“ und „DesktopType“ | gebaut | 01.01.2027 |
| Unverbundene Schreibschrift mit schlichtem „r“ (Blatt 2) | gebaut | 01.01.2027 |
| Lösung wird erst nach dem Prüfen vorgelesen, zweiter Knopf mit Rahmen, Doppelstrich so lang wie das Ergebnis | gebaut | 01.01.2027 |
| Falsche Akzente: jedes Zeichen einmal, der Kringel wächst mit. Im Ergebnis nur die Zahlen groß | gebaut | 02.01.2027 |
| Schalter für Telex in den Settings, Tafeln „Settings“ und „SettingsMore“ | gebaut | 01.01.2027 |
| App-Icon: ê mit Nón lá auf dem bedruckten Umschlag (Blatt 14) | gebaut | 01.01.2027 |
| Hauptknopf bleibt in Übungen zum Antippen am unteren Rand stehen | Vorschlag, schon eingesetzt | 29.12.2026 |
| Lange Bedeutungen in der Wortliste brechen um | Vorschlag, schon eingesetzt | 29.12.2026 |

## 15. Lernen im Heft

- Ein Kapitel ist ein Weg: Töne (nur im ersten Kapitel), Lektionen, ein Text, ein Gespräch, ein Test. Es ist immer genau ein Schritt dran.
- Eine Lektion besteht aus erst den Wörtern, dann der Grammatik dazu. Die Grammatik öffnet sich, wenn alle Wörter sitzen.
- Titel müssen auf einem kleinen Handy in eine Zeile passen: Grammatik höchstens 24 Zeichen, Lektionen, Texte und Gespräche höchstens 22.
- Die Kapitel-Übersicht öffnet sich dort, wo man gerade ist.
- Die Grammatik läuft in höchstens 7 Teilen, die aufeinander folgen: erst verstehen, dann einzelne Wörter, dann ganze Sätze. Freies Üben gibt es danach.
- **Nie vorhersehbar:** In einer Übung mit fünf Aufgaben ist dasselbe Wort höchstens zweimal die Lösung, und derselbe Grund kommt höchstens zweimal vor. Wer immer dasselbe tippt, kommt nicht durch. Die Tests prüfen das für jede Lektion. Zusätzliche Lücken und Fehler entstehen in `src/content/twists.ts`.
- Gesperrt ist nur, was vor einem liegt. Geschafftes bleibt offen und beliebig wiederholbar.
- Wer den Test eines Kapitels besteht, hat es hinter sich, auch ohne die Schritte davor.
- Pro Seite gibt es eine markierte Stelle und einen großen Knopf. Wer nur diesen Knopf drückt, kommt durch den ganzen Kurs.
- Fällige Wörter und Schwachstellen warten auf Practise. Ab 5 fälligen Wörtern steht oben auf dem Pfad ein leiser Hinweis.

## 16. Bewegung und Klang

Alles, was sich bewegt oder klingt, ist ein Stift, Papier oder die Hand der Lehrerin. Nichts blinkt, hüpft oder feiert.

| Anlass | Was passiert | Dauer |
|---|---|---|
| Richtig | Haken, dann zwei schnelle Striche unter den Satz | 285 ms |
| Falsch | Der Rotstift streicht durch, schreibt darüber, kreist ein, verschiebt. Die anderen Wörter bleiben stehen | meist unter 500, nie über 750 ms |
| Wortzettel | Hebt sich, fliegt in einem Zug, landet. Die anderen rücken nach | 170 bis 280 ms, je nach Weg |
| Wortzettel ziehen | Er liegt in der Hand, etwas größer und mit tieferem Schatten. Die anderen machen sofort Platz, wo er landen würde | folgt dem Finger |
| Fortschritt | Das Kästchen wird mit dem Bleistift ausgemalt, sobald die nächste Aufgabe kommt | 260 ms |
| Tonkurve | Wächst genau so lange, wie das Wort in der Aufnahme zu hören ist | wie die Stimme |
| Lektion geschafft | Kästchen gelb ausmalen, abhaken, Linie zum nächsten Schritt, der öffnet sich | 1,1 s |
| Kapiteltest bestanden | Ein Stempel landet neben dem Ergebnis. Der einzige große Moment | 210 ms |

- **Keine Tonhöhe.** Die Geräusche bestehen aus Rauschen. Das Nächste, was man hört, ist ein vietnamesischer Ton, und den darf nichts verfälschen.
- **Leise im Hintergrund.** Die Stimme ist die Hauptsache. Haken, Striche und Ausmalen liegen 21 dB oder mehr unter ihr. Eingestellt wird das für alle Geräusche zusammen mit `SOFTER` in `src/lib/sounds.ts`. Einen Regler gibt es nicht, nur an oder aus.
- **Erst der Stift, dann die Stimme.** Die Stimme wartet, bis der Stift fertig ist.
- **Ein Zug, ein Tempo.** Eine Bewegung wird unterwegs nur langsamer, nie wieder schneller, und dreht nicht hin und her. Sonst wackelt sie.
- **Niemand wartet.** Continue geht sofort, auch mitten in einer Bewegung.
- Geräusche lassen sich in den Settings ausschalten. Bei „Bewegung reduzieren“ erscheint alles sofort.
- Nur was sich gerade geändert hat, bewegt sich. Wer eine Seite zum zweiten Mal öffnet, sieht sie fertig.
- Dauern stehen in `src/styles.css`, `src/lib/redpen.ts` und `src/lib/sounds.ts`. Bild und Ton haben immer dieselben Zahlen.

## Baukasten benutzen

```bash
python3 design/kit/build.py
```

Das zeichnet alle Tafeln neu, schreibt `src/tokens.css` und `icons.json` und prüft die Kontraste. Danach bei laufendem `npm run dev` diese Seite öffnen, um das Raster zu messen: `http://localhost:5173/design/kit/check.html`. Eine Meldung ist gewollt: der gedrückte Knopf auf Blatt 4.

Die echte App misst `http://localhost:5173/design/kit/app.html`: alle Seiten in fünf Breiten, mit dem Lernstand und der Sprache, die gerade im Browser gespeichert sind. Dort darf nichts gemeldet werden, weder auf Englisch noch auf Deutsch. Auch Wörter, die nicht in ihren Knopf oder ihre Lasche passen, werden gemeldet.

Screens stehen in `kit/screens.py`, Übungen mit Schreiblinie in `kit/desk.py`, Regelblätter in `kit/sheets.py`, Farben, Schriften und Bausteine in `kit/heft.py`.

Das App-Icon steht in `kit/appicon.py`, `build.py` schreibt daraus `public/icon.svg`. Die Bilder für Handys zeichnet danach `http://localhost:5173/design/kit/appicon.html`, dort anklicken und nach `public/` legen.

Bewegung und Klang lassen sich auf einer eigenen Probeseite ausprobieren: `http://localhost:5173/design/kit/motion.html`. Die Geräusche entstehen in `src/lib/pens.ts` aus Rauschen und haben absichtlich keine Tonhöhe, damit sie den vietnamesischen Tönen nicht in die Quere kommen.
