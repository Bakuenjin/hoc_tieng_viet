"""The rule sheets, in German, and the desktop view."""
from heft import *
import coverprint
from screens import patch, tap, flowing, over, entry, pattern, exercise, grammar, start, step, code, CODE, EXS, P1, P2

def side(active):
    out = ""
    for ic, name, href, col in NAV:
        on = ic == active
        out += f'<a href="{href}.dc.html"{chr(32)+"aria-current="+chr(34)+"page"+chr(34) if on else ""} style="height:48px;width:{160 if on else 148}px;align-self:flex-end;box-sizing:border-box;padding:0 16px;display:flex;align-items:center;gap:14px;border-radius:10px 0 0 10px;background:{c("paper") if on else c(col)};color:{c("tab" if on else "flag")};{LEX};font-size:16px;font-weight:{600 if on else 400};text-decoration:none">{svg(ic, 24, "tab" if on else "flag")}{name}</a>'
    more = "".join(f'<a href="{h}.dc.html" style="height:48px;display:flex;align-items:center;gap:14px;padding:0 0 0 28px;color:#fff;{LEX};font-size:16px;text-decoration:none">{svg(i, 24, "#fff")}{n}</a>' for i, n, h in [("settings", "Settings", "H-Settings")])
    return f'<nav aria-label="Main" style="width:192px;box-sizing:border-box;padding-top:124px;display:flex;flex-direction:column;gap:6px;flex:none">{out}<div style="margin-top:auto;padding-bottom:20px;display:flex;flex-direction:column">{more}</div></nav>'
def desktop():
    """One page with three boxes of margin on both sides."""
    line = f'<div aria-hidden="true" style="position:absolute;left:{2*K}px;top:0;bottom:0;width:2px;background:{c("margin")}"></div>'
    moved = f'<div style="position:relative;grid-area:1/2/span 34/span 25;display:grid;grid-template-columns:repeat(25,{K}px);grid-template-rows:repeat(34,{K}px)">{start()}</div>'
    return f'<div style="width:1280px;height:864px;box-sizing:border-box;position:relative;padding:24px 0;display:flex;justify-content:center;background:{c("cover")}">{coverprint.layer(c("coverprint"))}<div style="position:relative;display:flex">{side("today")}{LABEL(14, 16, 164, -2).replace("font-size:29px", "font-size:22px")}<main>{page(26, 34, line + moved, "", False)}</main></div></div>'

# ---------- Regelblätter
SHEETS = {}
def sheet(name, title, sub, inner, rows=35):
    body = f'<div style="width:1200px;height:{rows*K}px;overflow:hidden">{page(50, rows, t(1, 2, 46, title, "title", tag="h1") + t(4, 2, 46, sub) + inner)}</div>'
    SHEETS[name] = (title, rows*K, body)
def para(r, col, w, text, rows, color="text"): return t(r, col, w, text, rows=rows, color=color)
def dim(r, col, h, w, text, color="red"):
    """Shows a size in boxes."""
    return at(r, col, h, w, f'<span style="position:absolute;inset:0;border:1.5px solid {c(color)};background:{c(color)}14"></span><span style="position:absolute;right:-6px;top:50%;transform:translate(100%,-50%);white-space:nowrap;{LEX};font-size:13px;line-height:16px;color:{c(color)};background:{c("paper")};padding:2px 4px">{text}</span>', "position:relative;pointer-events:none;z-index:1")

# 1 Raster
cover = at(8, 2, 6, 14, f'<div style="display:flex;gap:6px;padding:0 14px">' + "".join(f'<span style="width:70px;height:{64 if i==1 else 54}px;display:grid;place-items:center;align-content:center;border-radius:0 0 10px 10px;background:{c("paper") if i==1 else c(cc)};{LEX};font-size:12px;line-height:16px;font-weight:{600 if i==1 else 400}">{svg(ic)}{n}</span>' for i, (ic, n, cc) in enumerate([("words","Words","yellow"),("grammar","Grammar","pink"),("tones","Tones","blue"),("reading","Reading","green")])) + "</div>", f'background:{c("cover")};border-radius:4px')
written = t(8, 18, 12, "Not yet", "title") + t(11, 18, 12, "Alles im Raster.") + button(13, 18, 6, "Practise") + dim(8, 18, 2, 6, "2 hoch") + dim(13, 18, 2, 6, "2 hoch, 6 breit")
stuck = glued(828, 188, 190, f'<b style="font-weight:600">Remember</b><br>Eigenes Papier, eigener Schatten.', 2, "note", "", True) + slip("chưa", 1040, 204, -2) + slip("rồi", 1078, 268, 1.5)
sheet("R1-Raster", "Raster und Ebenen", "Drei Ebenen. Jedes Element gehört zu genau einer davon, und daraus folgt, wo es liegen darf.",
    t(6, 2, 14, "1  Umschlag", "head", tag="h2") + rule(7, 2, 14) + cover + para(16, 2, 14, "Navigation. Liegt außerhalb der Seite und bleibt beim Scrollen stehen. Die offene Seite hat die Farbe des Papiers.", 4)
    + t(6, 18, 14, "2  Geschrieben", "head", tag="h2") + rule(7, 18, 14) + written + para(16, 18, 14, "Kein eigener Hintergrund, also streng im Raster: Position, Breite, Höhe und Abstand sind ganze Kästchen. Auch Knöpfe und Felder.", 5)
    + t(6, 34, 14, "3  Eingeklebt", "head", tag="h2") + rule(7, 34, 14) + stuck + para(16, 34, 14, "Hat eigenes Papier und Schatten, liegt deshalb frei und bis zu 2 Grad schief. Innen gelten 8er-Schritte. Höchstens zwei Zettel pro Seite, Wortzettel zählen nicht mit.", 5)
    + t(22, 2, 22, "So ist eine Seite eingeteilt", "head", tag="h2") + rule(23, 2, 22)
    + drawn(24, 2, 9, 15) + at(24, 4, 9, 1, "", f'width:2px;background:{c("margin")}') + icon(26, 3, "right") + t(26, 5, 12, "Not yet, already", "head") + icon(27, 3, "wrong", "red") + t(27, 5, 12, "Text beginnt im vierten Kästchen.") + t(30, 5, 12, "Nächster Abschnitt", "head") + dim(28, 5, 2, 3, "2 frei zwischen Abschnitten")
    + t(24, 19, 8, "Kästchen 1 und 3", weight=600) + t(25, 19, 8, "bleiben leer") + t(27, 19, 8, "Kästchen 2", weight=600) + t(28, 19, 8, "Rand für Zeichen") + t(30, 19, 8, "Kästchen 4", weight=600) + t(31, 19, 8, "Inhalt")
    + t(22, 29, 19, "Maße", "head", tag="h2") + rule(23, 29, 19)
    + "".join(t(24+i*1, 29, 9, a, weight=600) + t(24+i*1, 38, 10, b) for i, (a, b) in enumerate([("Kästchen", "24 px, also 1,5 rem"), ("Zeile Text", "1 hoch"), ("Knopf, Feld", "2 hoch"), ("Icon", "1 mal 1"), ("Tippfläche", "mindestens 2 mal 2"), ("Nach einem Titel", "1 frei"), ("Zwischen Abschnitten", "2 frei"), ("Rest rechts", "bleibt weiß")])) + para(32, 29, 19, "Größere Systemschrift vergrößert das Raster mit.", 1, "pencil"))

# 2 Schrift
def spec(r, h, sample, name, info): return sample + t(r+h-1, 25, 9, name, weight=600) + t(r+h-1, 34, 14, info, color="pencil")
sheet("R2-Schrift", "Schrift", "Zwei Schriften mit klarer Aufgabe. Lexend erklärt, Playwrite DE Grund ist die Handschrift, jeder Buchstabe für sich.",
    spec(6, 3, t(6, 2, 10, score(6, 7), "display", extra="white-space:nowrap;"), "Zahl", "3 hoch, 68 px, „of“ 34 px")
    + spec(10, 2, t(10, 2, 20, "Not yet, already", "title"), "Titel", "2 hoch, 34 px: Großbuchstabe = 1 Kästchen")
    + spec(13, 2, t(13, 2, 20, "I haven't eaten yet.", "ask"), "Aufgabe", "2 hoch, 24 px")
    + spec(16, 1, t(16, 2, 20, "Or open any page", "head"), "Abschnitt", "1 hoch, 18 px, unterstrichen") + rule(17, 2, 20)
    + spec(18, 1, t(18, 2, 20, "One stands before the verb, the other after it."), "Text", "1 hoch, 16 px")
    + spec(20, 1, t(20, 2, 20, "56 known, 9 to refresh", "small", color="pencil"), "Klein", "1 hoch, 13 px, Bleistift")
    + spec(22, 2, lines(22, 2, 20) + hand(22, 2, 20, "Con chưa ăn cơm ạ."), "Schreibschrift", "2 hoch: kleine Buchstaben = ½ Kästchen")
    + spec(25, 4, lines(25, 2, 20, 4) + hand(25, 2, 20, "chưa ăn", big=True), "Schreibschrift groß", "4 hoch: kleine Buchstaben = 1 Kästchen")
    + rule(30, 2, 46, "grid") + para(30, 2, 22, "Schreibschrift nur für Vietnamesisch, und nur wenn das Wort die Hauptsache ist. Sie sitzt genau auf der Linie. Zwischen zwei Wörtern ist immer ½ Kästchen frei.", 3) + para(30, 25, 23, f'Im Fließtext steht Vietnamesisch in Lexend, halbfett und in Tinte: {vi("chưa")}. Druckschrift schwebt 4 px über der Linie, damit das Karo sie nie durchstreicht.', 3))

# 3 Farben
def sw(r, col, name, label, hexa, use, w=3): return at(r, col, 3, w, "", f"margin:1px 0 0 1px;background:{c(name)};" + (f"box-shadow:inset 0 0 0 2px {c('grid')};" if name in ("paper",) else "")) + t(r+3, col, 6, label, weight=600) + t(r+4, col, 6, hexa, "small", color="pencil") + t(r+5, col, 7, use, "small", rows=2)
def mk(r, col, sample, name, info): return sample + t(r, col+9, 13, name, weight=600) + t(r+1, col+9, 14, info, "small", color="pencil")
wave = lambda r, col, w: over(r, col, 1, w, "M0 3" + "".join(f"C{i*12+4} -1 {i*12+8} 7 {i*12+12} 3" for i in range(w*2)))
sheet("R3-Farben", "Farben und Markieren", "Jede Farbe ist ein Stift. Rot gehört nur der Korrektur, und Marker sagen, worum es geht.",
    sw(6, 2, "ink", "Tinte", "#43248A", "Vietnamesisch, Knöpfe, alles zum Antippen") + sw(6, 10, "text", "Druck", "#1E1742", "Titel und Erklärungen") + sw(6, 18, "pencil", "Bleistift", "#655F80", "Nebensachen, Übersetzung") + sw(6, 26, "red", "Rotstift", "#C4212E", "Nur Fehler, nie ein Knopf") + sw(6, 34, "cover", "Umschlag", "#2B1B5E", "Hinter der Navigation") + sw(6, 42, "paper", "Papier", "#FEFEFF", "Karo #DDE2F3")
    + sw(14, 2, "yellow", "Marker Gelb", "#FFE55C", "Wörter") + sw(14, 10, "pink", "Marker Rosa", "#FFB8D0", "Grammatik") + sw(14, 18, "blue", "Marker Blau", "#AEDCFF", "Töne") + sw(14, 26, "green", "Marker Grün", "#BDEFA6", "Lesen") + sw(14, 34, "note", "Klebezettel", "#FFF3A8", "Merksätze")
    + t(21, 2, 46, "Markieren wie im Heft", "head", tag="h2") + rule(22, 2, 46)
    + mk(23, 2, t(23, 2, 8, hl("already", "pink"), weight=600), "Markiert", "Darum geht es. Einmal pro Abschnitt.") + mk(26, 2, t(26, 2, 8, link("Explain", "H-Grammar")), "Unterstrichen", "Kann man antippen.")
    + mk(29, 2, hand(28, 2, 8, "chưa ăn") + done(30, 2, 4), "Doppelt unterstrichen", "Fertig und richtig.") + mk(32, 2, t(32, 2, 8, "chưa", weight=600) + drawn(32, 5, 1, 2, "", "ink", True), "Gestrichelter Kasten", "Hier fehlt etwas.")
    + mk(23, 26, flowing(22, ("ăn", "struck"), ("chưa", "struck"), col=26, w=8), "Rot durchgestrichen", "Falsch, bleibt aber lesbar.") + mk(26, 26, t(26, 26, 8, "cháu", weight=600) + wave(27, 26, 2), "Rote Wellenlinie", "Unsicher, kommt bald wieder.")
    + mk(29, 26, t(29, 26, 8, "rồi", weight=600) + over(28, 25, 2, 4, "M40 20C16 18 8 34 20 42S66 48 68 34S46 18 28 24"), "Rot eingekreist", "Genau hier hinschauen.") + mk(32, 26, boxes(32, 26, 7, 4, wrong=(2,)), "Ausgemalte Kästchen", "Fortschritt. Rot: beim ersten Mal falsch."))

# 4 Knöpfe
def lab(r, col, w, a, b=""): return t(r, col, w, a, weight=600) + (t(r+1, col, w, b, "small", color="pencil", rows=2) if b else "")
def answer(r, col, w, text, state):
    fill = {"": "box", "on": "blue", "ok": "box", "no": "box", "off": "box"}[state]
    colr = {"no": "red", "off": "staff"}.get(state, "ink")
    return drawn(r, col, 2, w, "", colr, False, fill) + at(r, col, 2, w, f'<span lang="vi" style="font-weight:600;font-size:18px;color:{c("pencil" if state in ("no","off") else "ink")};{"text-decoration:line-through 2px "+c("red") if state=="no" else ""}">{text}</span>' + (svg("right") if state == "ok" else svg("wrong", 24, "red") if state == "no" else ""), "display:flex;align-items:center;justify-content:center;gap:10px")
sheet("R4-Knoepfe", "Knöpfe und Felder", "Knöpfe sind ausgemalte oder umrandete Kästchen: immer 2 hoch, Breite in ganzen Kästchen, Ecken 4 px.",
    t(6, 2, 46, "Knöpfe", "head", tag="h2") + rule(7, 2, 46)
    + button(8, 2, 7, "Practise", "", "fix") + lab(10, 2, 8, "Haupt", "Tinte. Einer pro Seite.") + button(8, 11, 7, "Explain", "", "", "second") + lab(10, 11, 8, "Neben", "Umrandet. Bis zu zwei.") + t(9, 20, 6, link("Type it", "R4-Knoepfe")) + lab(10, 20, 8, "Klein", "Unterstrichen, im Text.")
    + drawn(8, 29, 2, 2) + at(8, 29, 2, 2, svg("listen"), "display:grid;place-items:center") + lab(10, 29, 8, "Nur Icon", "2 mal 2, mit Vorlesename.") + slip("chưa", 38*K, 8*K-2, -2) + slip("rồi", 41.5*K, 8*K+3, 1.5) + lab(10, 38, 10, "Wortzettel", "Lose, bis man sie auf die Linie setzt.")
    + t(14, 2, 46, "Zustände", "head", tag="h2") + rule(15, 2, 46)
    + "".join(button(16, x, 7, "Practise", "", "", k) + t(18, x, 8, n, "small", color="pencil") for x, k, n in [(2, "main", "Normal"), (11, "press", "Gedrückt: dunkler, 2 px tiefer"), (20, "focus", "Tastatur: zweiter Rahmen"), (29, "off", "Geht gerade nicht")])
    + t(21, 2, 30, "Antworten", "head", tag="h2") + rule(22, 2, 29) + "".join(answer(23, x, 5, "chưa", s) + t(25, x, 5, n, "small", color="pencil") for x, s, n in [(2, "", "Offen"), (8, "on", "Gewählt"), (14, "ok", "Richtig"), (20, "no", "Falsch"), (26, "off", "Nicht gewählt")]) 
    + t(28, 2, 30, "Schreiben und ankreuzen", "head", tag="h2") + rule(29, 2, 29) + lines(30, 2, 12) + hand(30, 2, 12, "Con chưa") + t(32, 2, 13, "Schreiblinie mit feinen Hilfslinien", "small", color="pencil")
    + drawn(31, 17, 1, 1) + icon(31, 17, "right") + t(31, 19, 5, "English") + drawn(31, 24, 1, 1) + t(31, 26, 6, "Tone lines") + t(32, 17, 14, "Schalter sind Kästchen zum Abhaken", "small", color="pencil")
    + t(21, 33, 15, "Verhalten", "head", tag="h2") + rule(22, 33, 15) + para(23, 33, 15, "Gelegte Wortzettel rasten in 120 ms auf der Linie ein. Geschrieben wird erst nach Check.", 2) + para(26, 33, 15, "Linien und Marker ziehen sich in 180 ms auf, von links nach rechts.", 2) + para(29, 33, 15, "Nichts blinkt, hüpft oder feiert. Mit reduzierter Bewegung erscheint alles sofort.", 3)
    + t(35, 2, 46, "Code", "head", tag="h2") + rule(36, 2, 46) + code(37, CODE) + t(40, 2, 12, "Zeigen: eine Ziffer pro Kästchen", "small", color="pencil") + code(37, CODE[:8], True, 16) + t(40, 16, 14, "Eingeben: die nächste Ziffer kommt ins blaue", "small", color="pencil")
    + para(37, 33, 15, "Vier Gruppen zu fünf, nur Ziffern. Eine Gruppe ist gestrichelt, bis sie voll ist. Blau steht für den Cursor und ist nur beim Schreiben da.", 5), 43)

# 5 Icons
NAMES = [("today","Heute"),("words","Wörter"),("grammar","Grammatik"),("tones","Töne"),("reading","Lesen"),("fix","Üben"),("listen","Hören"),("slow","Langsam"),("record","Aufnehmen"),("repeat","Nochmal"),("mix","Mischen"),("right","Richtig"),("wrong","Falsch"),("back","Zurück"),("next","Weiter"),("close","Schließen"),("search","Suchen"),("settings","Einstellen"),("clip","Gesperrt"),("family","Familie")]
grid = "".join(at(7 + (i//10)*5, 2 + (i%10)*4, 2, 2, svg(n, 48, "ink", 1.7), "", "span", 'data-ink="box" ') + t(9 + (i//10)*5, 2 + (i%10)*4, 4, l, "small", color="pencil") for i, (n, l) in enumerate(NAMES))
tabs = lambda on: "".join(f'<span style="width:70px;height:{68 if ic==on else 58}px;box-sizing:border-box;display:grid;place-items:center;align-content:center;gap:1px;border-radius:0 0 10px 10px;background:{c("paper") if ic==on else c(cl)};{LEX};font-size:12px;line-height:16px;font-weight:{600 if ic==on else 400}">{svg(ic)}{n}</span>' for ic, n, _, cl in PHONE)
sidet = "".join(f'<span style="height:48px;width:{160 if ic=="today" else 148}px;align-self:flex-end;box-sizing:border-box;padding:0 16px;display:flex;align-items:center;gap:14px;border-radius:10px 0 0 10px;background:{c("paper") if ic=="today" else c(cl)};{LEX};font-size:16px;font-weight:{600 if ic=="today" else 400}">{svg(ic)}{n}</span>' for ic, n, _, cl in NAV)
sheet("R5-Icons", "Icons und Navigation", "Ein Icon ist genau ein Kästchen groß und mit einem 2-px-Stift gezeichnet, Enden rund.",
    grid + para(7, 43, 6, "Eine Lücke pro Form: Der Stift hebt kurz ab.", 4) + para(12, 43, 6, "Flächen bleiben leer. Farbe kommt vom Kästchen dahinter.", 5)
    + t(18, 2, 22, "Am Handy unten", "head", tag="h2") + rule(19, 2, 22) + at(20, 2, 4, 17, f'<div style="display:flex;justify-content:center;gap:4px">{tabs("today")}</div>', f'background:{c("cover")}') + para(25, 2, 20, "Registerlaschen in den Markerfarben, Settings in Grau. Die offene Lasche ist aus Papier, länger und halbfett. Icon und Wort stehen immer dabei. Das Papier geht unter den Laschen weiter und löst sich nie von ihnen.", 5)
    + t(18, 27, 21, "Am Computer links", "head", tag="h2") + rule(19, 27, 21) + at(20, 27, 12, 8, f'<div style="display:flex;flex-direction:column;gap:6px;padding-top:12px">{sidet}</div>', f'background:{c("cover")}') + para(20, 36, 12, "Dieselben Laschen, waagerecht lesbar, 2 hoch. Die offene geht nahtlos in die Seite über.", 4) + para(25, 36, 12, "Es liegt immer genau eine Seite offen, mit drei Kästchen Rand links und rechts.", 3) + para(29, 36, 12, "Unter 800 px Breite wird daraus eine Seite mit Laschen unten.", 3))

# 6 So nicht
def pair(r, col, title, good, bad, text):
    return t(r, col, 22, title, "head", tag="h2") + rule(r+1, col, 22) + icon(r+2, col, "right") + good + icon(r+2, col+12, "wrong", "red") + bad + para(r+8, col, 22, text, 2)
off = lambda x, y, inner, w=200: f'<div style="position:absolute;left:{x}px;top:{y}px;width:{w}px">{inner}</div>'
sheet("R6-SoNicht", "Richtig und falsch", "Die vier Fehler, die das Heft am schnellsten kaputt machen.",
    pair(6, 2, "Raster", t(8, 4, 9, "Not yet", "title") + t(11, 4, 9, "Sitzt auf der Linie."), off(17*K-9+K, 8*K+7, f'<p style="margin:0;{LEX};font-weight:600;font-size:31px;line-height:40px">Not yet</p><p style="margin:9px 0 0 5px;{LEX};font-size:16px;line-height:22px">Schwimmt im Karo.</p>'), "Ohne eigenen Hintergrund gibt es keine Zwischenwerte. Passt etwas nicht, bekommt es ein Kästchen mehr.")
    + pair(6, 26, "Rot", button(8, 28, 7, "Delete", "", "", "second") + t(11, 28, 9, "Löschen fragt nach."), at(8, 40, 2, 7, "Delete", f'display:grid;place-items:center;background:{c("red")};color:#fff;border-radius:4px;{LEX};font-weight:500') + t(11, 40, 8, "Rot als Knopf"), "Rot heißt immer: Hier war ein Fehler. Sobald es auch Knöpfe färbt, versteht das niemand mehr.")
    + pair(20, 2, "Schreibschrift", hand(22, 4, 9, "chưa") + t(24, 4, 9, "not yet", color="pencil"), t(22, 16, 8, "One comes", "hand", extra="white-space:nowrap;") + t(24, 16, 8, "before it", "hand", extra="white-space:nowrap;"), "Schreibschrift ist das Vorbild fürs Vietnamesische. Für Erklärungen ist sie zu schwer zu lesen.")
    + pair(20, 26, "Kleben", t(22, 28, 9, "Words", "head") + t(23, 28, 9, "56 known") + t(25, 28, 9, "Grammar", "head") + t(26, 28, 9, "6 topics"), "".join(f'<div style="position:absolute;left:{40*K}px;top:{22*K-2+i*58}px;width:180px;height:50px;box-sizing:border-box;padding:6px 14px;border-radius:14px;background:#fff;box-shadow:{c("shadow")};{LEX};font-size:14px;line-height:19px"><b style="font-weight:600">{a}</b><br>{b}</div>' for i, (a, b) in enumerate([("Words", "56 known"), ("Grammar", "6 topics")])), "Listen schreibt man, man klebt sie nicht. Eingeklebt wird nur, was wirklich dazukommt: Merksatz, Hinweis, Wortzettel."))

# 7 Zeilen
import heft as H
from screens import pagerow, topicrow, wordrow, say, resrow, choice, check, tonebox, entry as arearow
def shift(html, dc, dr=0):
    """Moves ready-made rows to another place on the sheet."""
    def f(m): r, c_, a, b = map(int, m.groups()); return f"grid-area:{r+dr}/{c_+dc}/span {a}/span {b}"
    return re.sub(r"grid-area:(\d+)/(\d+)/span (\d+)/span (\d+)", f, html)
import re
def info(r, col, name, text, rows=3, w=9): return t(r, col, w, name, weight=600) + t(r+1, col, w, text, "small", color="pencil", rows=rows)
sheet("R7-Zeilen", "Zeilen und Listen", "Listen werden geschrieben. Eine Zeile ist 2 hoch, dazwischen bleibt 1 frei. Dicht darf es nur bei Wörtern und Ergebnissen sein.",
    arearow(6, "Words", "56 known, 9 to refresh", "words", "yellow", "H-WordsIndex") + info(6, 16, "Bereich", "Markerfeld mit Icon, auf Practise und Look up")
    + pagerow(10, 1, "Hello", "11 of 11 known", "done") + pagerow(13, 3, "This is my family", "7 of 12 known") + step(16, 3, "Inviting", "8 words, then grammar", "later", True) + info(10, 16, "Schritt", "Nummer im Kasten. Geschafft ist ausgemalt, jetzt dran umrandet, später gestrichelt", 4)
    + topicrow(20, "Yes/no questions", "Works", "ok") + topicrow(23, "Not yet, already", "Needs care", "bad") + info(20, 16, "Thema", "Haken oder Kreuz im Rand. Neu und angefangen haben kein Zeichen", 3)
    + exercise(27, "Fill the gap", "11011") + exercise(29, "Build your own", "01") + info(27, 16, "Übung", "Die letzten fünf Antworten, die neueste rechts", 3)
    + shift(wordrow(6, "nấu", "sac", "to cook", "ok") + wordrow(8, "rồi", "huyen", "already", "bad") + wordrow(10, "dạ", "nang", "polite opener", ""), 25) + info(6, 41, "Wort", "Ohne Leerzeile, weil die Schreibschrift selbst Luft hat", 3, 8)
    + shift(say(14, "Mẹ", f'Mẹ {hl("nấu","yellow","vi")} cơm rồi.') + say(17, "Lan", "Con đói quá!"), 25) + info(14, 41, "Gespräch", "Hören steht im Rand. Das angetippte Wort ist markiert", 3, 8)
    + shift(resrow(21, 1, "Em tên là gì?", "What is your name?") + resrow(23, 0, "Cháu khỏe ạ, còn cô?", "I'm well, and you?"), 25) + info(21, 41, "Ergebnis", "Dicht, mit Zeichen im Rand", 2, 8)
    + t(27, 27, 13, "No words found for “xe”.", color="pencil") + t(28, 27, 13, link("Show all words", "H-WordsIndex")) + info(27, 41, "Leer", "Ein Satz in Bleistift und ein Weg weiter", 2, 8))

# 8 Übungen
def num(r, col, n): return at(r, col, 1, 1, f'<span style="width:22px;height:22px;display:grid;place-items:center;border-radius:50%;background:{c("ink")};color:{c("on")};{LEX};font-size:12px;font-weight:600;margin:1px">{n}</span>')
# The sheet itself is in desk.py, because it is drawn with the page of an exercise.

# 9 Zettel
def rem(x, y, w, turn=1.2): return glued(x, y, w, f'<b style="font-weight:600">Remember</b><br><span lang="vi" style="font-weight:600;color:{LIGHT["ink"]}">chưa</span> before, <span lang="vi" style="font-weight:600;color:{LIGHT["ink"]}">rồi</span> after the verb.', turn, "note", "", True)
question = dialog(26*K, 7*K+10, "Start over?", "This deletes all progress on this device. It cannot be undone.", "Keep it", "Delete", "h3")
sheet("R9-Zettel", "Zettel und Meldungen", "Eingeklebt wird, was von außen dazukommt. Es gibt genau fünf Formen, dazu die losen Wortzettel.",
    t(6, 2, 11, "Merkzettel", "head", tag="h2") + rule(7, 2, 11) + rem(56, 196, 236) + para(13, 2, 11, "Gelb, mit Klebestreifen. Ein Merksatz, höchstens drei Zeilen.", 3)
    + t(6, 14, 10, "Klammerzettel", "head", tag="h2") + rule(7, 14, 10) + glued(14*K, 190, 230, f'<div style="position:absolute;top:-16px;right:18px">{svg("clip", 36, LIGHT["ink"], 1.6)}</div><b style="font-weight:600">Not open yet</b><br><span style="display:block;padding-bottom:10px">First the words.</span>{notebutton("Take the test", "H-Grammar")}', -.8, "yellow") + para(14, 14, 10, "Nur an einem späteren Schritt. Der Knopf ist dunkel mit gelber Schrift.", 3)
    + t(6, 26, 14, "Rückfrage", "head", tag="h2") + rule(7, 26, 14) + question + para(18, 26, 14, "Karteikarte auf abgedunkelter Seite. Der sichere Weg ist der Hauptknopf und steht links.", 3)
    + t(6, 42, 7, "Schild", "head", tag="h2") + rule(7, 42, 6) + LABEL(42*K, 192, 150, -2).replace("font-size:29px", "font-size:20px") + para(13, 42, 7, "Nur einmal, ganz oben auf der Startseite.", 3)
    + t(18, 2, 22, "Meldung", "head", tag="h2") + rule(19, 2, 22) + glued(52, 494, 490, 'This browser does not let the app save. A normal window, not a private one, usually fixes it.', .4, "card", "", True) + para(25, 2, 22, "Papierstreifen oben auf der Seite. Sagt, was los ist und was hilft. Verschwindet von selbst, sobald es behoben ist.", 3)
    + t(23, 26, 22, "Sprache", "head", tag="h2") + rule(24, 26, 22) + "".join(icon(25+2*i, 26, k, "ink" if k == "right" else "red") + t(25+2*i, 28, 20, x) for i, (k, x) in enumerate([("right", "“You swapped chưa and rồi 4 times this week.”"), ("wrong", "“Oh no! Keep going, you're doing great!”"), ("right", "“Tap the word that fits.”"), ("wrong", "“Please select the appropriate lexical item.”")]))
    + para(29, 2, 22, "Höchstens zwei Zettel pro Seite. Nie wichtige Bedienung darauf, außer bei Klammerzettel und Rückfrage.", 3))

# 10 Dunkel
H.theme(DARK)
sheet("R10-Dunkel", "Dunkelmodus", "Schwarzes Papier und Gelstifte. Raster, Größen und Zeichen bleiben gleich, nur die Stifte wechseln.",
    sw(6, 2, "paper", "Papier", DARK["paper"], "Schiefer mit Tinte") + sw(6, 10, "ink", "Tinte", DARK["ink"], "Vietnamesisch, Linien, alles zum Antippen") + sw(6, 18, "btn", "Knopf", DARK["btn"], "Kräftiger als die Tinte, Schrift weiß") + sw(6, 26, "text", "Druck", DARK["text"], "Titel und Erklärungen") + sw(6, 34, "pencil", "Bleistift", DARK["pencil"], "Papier, 60 % aufgehellt") + sw(6, 42, "red", "Rotstift", DARK["red"], "Nur Fehler")
    + sw(14, 2, "grid", "Karo", DARK["grid"], "Papier, 8,5 % aufgehellt") + sw(14, 10, "cover", "Umschlag", DARK["cover"], "Papier, 45 % abgedunkelt") + sw(14, 18, "yellow", "Gelb", DARK["yellow"], "Marker bleiben hell") + sw(14, 26, "pink", "Rosa", DARK["pink"], "Schrift darauf ist dunkel") + sw(14, 34, "blue", "Blau", DARK["blue"], "Nie abdunkeln") + sw(14, 42, "green", "Grün", DARK["green"], "Sonst wirkt es matschig")
    + t(21, 2, 46, "So sieht es aus", "head", tag="h2") + rule(22, 2, 46)
    + t(23, 2, 13, hl("Not yet, already", "pink"), "title") + para(25, 2, 13, "Der Marker deckt im Dunkeln die ganze Schrift ab.", 2) + button(28, 2, 6, "Practise", "", "fix") + button(28, 9, 6, "Explain", "", "", "second")
    + arearow(23, "Words", "56 known", "words", "yellow", "H-WordsIndex").replace("grid-area:24/3/", "grid-area:24/19/").replace("grid-area:24/6/", "grid-area:24/22/").replace("grid-area:25/6/", "grid-area:25/22/").replace("grid-area:24/15/", "grid-area:24/30/") + shift(pattern(26, P1, 2), 16) + t(30, 18, 13, "Tinte auf Marker ist das Violett vom hellen Heft.", rows=2)
    + hand(24, 34, 14, "Con" + above("chưa") + " ăn " + struck("chưa") + " cơm ạ.") + t(27, 34, 14, "Rot ist heller, aber immer noch nur für Fehler.", rows=2) + slip("chưa", 34*K+8, 29*K+6, -2) + slip("rồi", 38*K, 29*K+10, 1.5) + t(32, 34, 14, "Wortzettel sind nachts dunkler Karton."))
H.theme(LIGHT)

# 11 Größen
def device(r, col, h, w, name, cells, line=1): return drawn(r, col, h, w, "", "ink") + at(r, col+line, h, 1, "", f'width:2px;background:{c("margin")}') + t(r+h, col, 8, name, weight=600) + t(r+h+1, col, 9, cells, "small", color="pencil", rows=2)
sheet("R11-Groessen", "Bildschirmgrößen", "Das Kästchen bleibt immer gleich groß. Es passen nur mehr oder weniger davon auf die Seite.",
    device(6, 2, 10, 5, "Kleines Handy", "360 breit: 12 Kästchen Inhalt") + device(6, 11, 10, 5, "Handy", "390 breit: 12 Kästchen", 2) + device(6, 20, 10, 6, "Großes Handy", "430 breit: 13 Kästchen", 2) + device(6, 29, 10, 8, "Tablet", "Ab 800: Laschen links, 3 Kästchen Rand", 2) + device(6, 39, 10, 9, "Computer", "Eine Seite, höchstens 20 Kästchen Inhalt", 2)
    + t(21, 2, 22, "So wird gerechnet", "head", tag="h2") + rule(22, 2, 22) + para(23, 2, 22, "Links 3 Kästchen Rand, rechts 1, ab 800 px rechts auch 3. Bleiben für den Inhalt keine 12, sind es links nur 2.", 3) + para(27, 2, 22, "Eine Seite ist höchstens 26 Kästchen breit. Darüber wird der Umschlag sichtbar, nicht die Zeile länger.", 3)
    + t(21, 26, 22, "Wenn etwas nicht passt", "head", tag="h2") + rule(22, 26, 22) + "".join(t(23 + 2*i, 26, 22, x, rows=2) for i, x in enumerate(["Titel brechen um und brauchen dann 4 Reihen.", "Sätze brechen zwischen Wörtern um, nie im Wort.", "Zwei Knöpfe nebeneinander brauchen 12 Kästchen, sonst untereinander.", "Größere Systemschrift vergrößert auch das Kästchen, also passen weniger davon."])))

# 12 Ablauf
sheet("R12-NeueElemente", "Neue Elemente", "Das Heft bleibt nur dann aus einem Guss, wenn nichts Neues nebenbei entsteht.",
    "".join(drawn(6 + 4*i, 2, 2, 2, f'<span style="font-size:20px;font-weight:600;color:{c("ink")}">{i+1}</span>', "ink", False, None, "display:grid;place-items:center;") + t(6 + 4*i, 5, 19, a, "head") + t(7 + 4*i, 5, 19, b, rows=2) for i, (a, b) in enumerate([
        ("Gibt es das schon?", "Zuerst in den Regelblättern nachsehen. Meistens reicht ein vorhandenes Element."), ("Ebene bestimmen", "Umschlag, geschrieben oder eingeklebt. Daraus folgt der Platz."), ("Zeichnen", "Im Baukasten, hell und dunkel, mit allen Zuständen."),
        ("Messen", "Raster und Kontraste automatisch prüfen."), ("Abstimmen", "Vorschlag zeigen und auf ein Ja warten. Vorher wird nichts gebaut."), ("Bauen und eintragen", "Regelblatt und DESIGN.md werden im selben Schritt ergänzt.")]))
    + t(6, 27, 21, "Fragen, die jedes Element besteht", "head", tag="h2") + rule(7, 27, 21)
    + "".join(drawn(8 + 2*i, 27, 1, 1) + t(8 + 2*i, 29, 19, x) for i, x in enumerate(["Sitzt es im Raster, oder klebt es sichtbar?", "Nur vorhandene Schriftstufen und Farben?", "Rot nur, wenn etwas falsch war?", "Verständlich auch ohne Farbe?", "Tippfläche mindestens 2 mal 2?", "Zustände: normal, gedrückt, Tastatur, gesperrt?", "Leer, sehr lang und sehr klein ausprobiert?", "Hell und dunkel geprüft?"]))
    + t(25, 27, 21, "Status", "head", tag="h2") + rule(26, 27, 21) + t(27, 27, 7, "Vorschlag", weight=600) + t(27, 34, 14, "gezeichnet, noch nicht gebaut") + t(28, 27, 7, "Abgestimmt", weight=600) + t(28, 34, 14, "darf gebaut werden") + t(29, 27, 7, "Gebaut", weight=600) + t(29, 34, 14, "in der App, Regel eingetragen"))

# 13 Umschlag
motif = lambda r, col, name: at(r, col, 3, 3, f'<svg aria-hidden="true" width="72" height="72" viewBox="-1 -2 66 68" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="{coverprint.MOTIFS[name]}"/></svg>', "", "span", 'data-ink="box" ')
sheet("R13-Umschlag", "Umschlag", "Bedruckt wie ein vietnamesisches Schulheft. Ton in Ton, damit das Papier davor die Hauptsache bleibt.",
    at(6, 2, 14, 46, "", f'background:{c("cover")};border-radius:6px') + "".join(motif(7 + 7*(i//6), 4 + 7*(i%6) + 1, n) + t(10 + 7*(i//6), 4 + 7*(i%6), 5, n, color="on", extra="text-align:center;") for i, n in enumerate(coverprint.MOTIFS))
    + t(22, 2, 22, "Das Muster", "head", tag="h2") + rule(23, 2, 22) + para(24, 2, 22, "Zwölf Motive und dazwischen die fünf Tonzeichen, mit dem 2-px-Strich der Icons. Die Kachel ist 20 mal 18 Kästchen groß und wiederholt sich ohne Naht.", 4) + para(29, 2, 22, "Es bleibt beim Scrollen stehen, wie der ganze Umschlag.", 2)
    + t(22, 26, 22, "Regeln", "head", tag="h2") + rule(23, 26, 22) + "".join(t(24 + 2*i, 26, 22, x, rows=2) for i, x in enumerate(["Nur ein Hauch heller als der Umschlag, nie bunt.", "Am Handy in der Leiste unten, halb so groß, damit ganze Motive neben und unter die Laschen passen.", "Wer im Gerät mehr Kontrast einstellt, bekommt den Umschlag ohne Druck.", "Neue Motive: eine Form, die man in Vietnam sofort erkennt."])))

# 14 App-Icon
import appicon
def shown(x, y, size): return f'<div style="position:absolute;left:{x}px;top:{y}px;width:{size}px;height:{size}px;border-radius:{size*.225:.1f}px;overflow:hidden">{appicon.icon().replace("<svg ", f"<svg role=img aria-label=App-Icon width={size} height={size} style=display:block ", 1)}</div>'
sheet("R14-AppIcon", "App-Icon", "Ein ê, dessen Dach ein Nón lá ist, auf dem bedruckten Umschlag. Sprache und Land in einem Zeichen.",
    shown(2*K, 6*K, 14*K) + shown(18*K, 6*K, 180) + shown(18*K, 15*K, 60) + shown(22*K, 15*K, 29) + shown(25*K, 15*K, 16) + t(18, 18, 12, "180, 60, 29 und 16 px", "small", color="pencil")
    + t(6, 30, 18, "Aufbau", "head", tag="h2") + rule(7, 30, 18) + "".join(t(8 + 3*i, 30, 18, x, rows=2) for i, x in enumerate(["Das e ist ein einziger runder Strich, weiß. Der Hut ist Markergelb und sitzt 5 Grad schief.", "Dahinter die Motive vom Umschlag, um den Buchstaben herum gesetzt. Er schneidet keins an.", "Der Druck ist heller als in der App, sonst sähe man ihn auf dem Homescreen nicht."]))
    + t(22, 2, 22, "Dateien", "head", tag="h2") + rule(23, 2, 22) + "".join(t(24 + i, 2, 10, a, weight=600) + t(24 + i, 13, 11, b) for i, (a, b) in enumerate([("icon.svg", "Browser-Tab"), ("apple-touch-icon.png", "iPhone, 180 px"), ("icon-192 und icon-512", "Android und Chrome"), ("icon-maskable-512", "Android, mit mehr Rand")]))
    + t(22, 30, 18, "Regeln", "head", tag="h2") + rule(23, 30, 18) + "".join(t(24 + 3*i, 30, 18, x, rows=2) for i, x in enumerate(["Immer quadratisch und ohne Transparenz. Die Ecken schneidet jedes Gerät selbst.", "Bei 60 und 29 px muss man das ê sofort erkennen. Erst dann zählt der Rest."])))
