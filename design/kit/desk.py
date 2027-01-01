"""Every exercise with a writing line: one page, one set of places. Rules: DESIGN.md, section 10, and sheet 8.

The page is the one of an iPhone: 393 by 793, three boxes of margin, twelve for the text, 29 rows above the tabs.
"""
import heft as H
from heft import *
from screens import word
import sheets

L, W = 3, 12            # first column and width of the text
ROWS, KEYS = 29, 336    # rows above the tabs, height of an iPhone keyboard
# The places that never move, in rows. The task grows down from SCENE, everything from LINE on is fixed.
HEAD, SCENE, LINE, FOOT, RESULT = 1, 3, 9, 16, 19

# ---------- Parts
def margin(): return f'<div aria-hidden="true" style="position:absolute;left:{2*K}px;top:0;bottom:0;width:2px;background:{c("margin")}"></div>'
def close(r=HEAD): return at(r, L, 1, 1, svg("close"), "margin:-12px;padding:12px;display:block", "a", 'href="#" aria-label="Close" data-ink="tap" ')
def head(done=3, wrong=(1,), n=9): return close() + boxes(HEAD, L + 3, n, done, wrong=wrong)
def scene(text, rows=2, w=W): return t(SCENE, L, w, text, rows=rows, extra="text-wrap:balance;")
def ask(text, rows=1, w=W, lang="", under=2):
    """The sentence belongs to the situation above it: one free box between them, none if both together need five rows. What is left over lies before the writing line."""
    r = SCENE + under + (1 if under and under + rows < 5 else 0)
    return t(r, L, w, text, "head", rows=rows, tag="h1", lang=lang, color="ink" if lang else "text", extra="text-wrap:balance;")
def tools(r, which):
    """Helpers side by side, in one drawn box."""
    names = {"listen": "Listen", "slow": "Slowly", "slips": "Use word slips", "keys": "Type it", "record": "Record yourself"}
    n = len(which)
    bar = drawn(r, L, 2, 2*n) + "".join(at(r, L + 2*i, 2, 1, "", f'width:2px;background:{c("ink")};margin-left:-1px', "div", 'aria-hidden="true" ') for i in range(1, n))
    return bar + "".join(at(r, L + 2*i, 2, 2, svg(x), "display:grid;place-items:center;padding:0;border:0;background:none", "button", f'type="button" aria-label="{names[x]}" data-ink="box" ') for i, x in enumerate(which))
def foot(which, label, ic="", w=5, off=False, go="", r=FOOT):
    """One bar: what helps on the left, the one button on the right. Both states have the same measures."""
    return (tools(r, which) if which else "") + button(r, L + 7, w, label, go, ic, "off" if off else "main")
def pale(i, w): return lines(LINE + 3*i, L, w)
def own(texts, w=W):
    """What the learner wrote. It stays on its lines, before and after the check. Two lines are always there, so none has to appear while somebody writes."""
    return "".join(pale(i, w) + hand(LINE + 3*i, L, w, x) for i, x in enumerate(texts + [""] * (2 - len(texts))))
def caret(w=0): return f'<span aria-hidden="true" style="display:inline-block;width:2px;height:28px;margin-left:4px;vertical-align:-5px;background:{c("ink")}"></span>'
def solution(text, rows=1, en="", w=W, r=RESULT): return icon(r, 1, "right") + t(r, L, w, text, "head", rows=rows, color="ink", lang="vi") + (t(r + rows, L, w, en, "small", color="pencil") if en else "")
def why(r, text, rows=2, w=W): return t(r, L, w, text, rows=rows, extra="text-wrap:balance;")
def twice(r, w): return at(r, L, 1, w, "", f"margin-top:11px;height:6px;box-sizing:border-box;border:solid {c('ink')};border-width:2px 0", "div", 'aria-hidden="true" ')

def tabs():
    out = ""
    for ic, name, _, col in H.PHONE:
        on = ic == "today"
        out += f'<span style="position:relative;width:70px;height:{65 if on else 55}px;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;border-radius:0 0 10px 10px;background:{c("paper") if on else c(col)};color:{c("tab" if on else "flag")};{LEX};font-size:12px;line-height:16px;font-weight:{600 if on else 400}">{svg(ic, 24, "tab" if on else "flag")}{name}</span>'
    return f'<div style="position:absolute;left:0;right:0;bottom:0;height:97px;display:flex;justify-content:center;align-items:flex-start;gap:4px;background:{c("cover")}">{H.BARPRINT()}{out}</div>'
def keyboard(style=""):
    """Only so that one sees what it covers."""
    night = C["paper"] != LIGHT["paper"]
    bg, key, ink, dim = ("#2A2C34", "#5A5D68", "#FFFFFF", "#43464F") if night else ("#D2D5DC", "#FFFFFF", "#1E1742", "#B3B8C3")
    k = lambda x, w=34, b=None: f'<span style="width:{w}px;height:42px;border-radius:5px;display:grid;place-items:center;background:{b or key};font-size:{20 if len(x) == 1 else 14}px;line-height:24px">{x}</span>'
    row = lambda s: f'<div style="display:flex;justify-content:center;gap:5px">{s}</div>'
    body = row("".join(map(k, "qwertyuiop"))) + row("".join(map(k, "asdfghjkl"))) + row(k("", 44, dim) + "".join(map(k, "zxcvbnm")) + k("", 44, dim)) + row(k("123", 88, dim) + k("dấu cách", 190) + k("go", 88, dim))
    return f'<div aria-hidden="true" style="position:absolute;left:0;right:0;bottom:0;height:{KEYS}px;box-sizing:border-box;padding-top:54px;display:flex;flex-direction:column;gap:11px;background:{bg};color:{ink};font-family:system-ui,sans-serif;{style}">{body}</div>'
def phone(inner, keys=False):
    body = page(17, ROWS, margin() + inner, f"width:393px;height:{ROWS*K}px;overflow:hidden", False)
    return f'<div style="position:relative;width:393px;height:793px;overflow:hidden;background:{c("cover")}">{body}{tabs()}{keyboard() if keys else ""}</div>'
def computer(inner):
    return f'<div style="width:1280px;height:864px;box-sizing:border-box;position:relative;padding:24px 0;display:flex;justify-content:center;background:{c("cover")}">{sheets.coverprint.layer(c("coverprint"))}<div style="position:relative;display:flex">{sheets.side("today")}{LABEL(14, 16, 164, -2).replace("font-size:29px", "font-size:22px")}<main>{page(26, 34, margin() + inner, "", False)}</main></div></div>'

# ---------- The same two sentences everywhere
LAN = lambda: f'Lan, {hl("a little older than you,", "pink")} asks how your son is doing at school.'
SON = "My son is a good pupil."
RIGHT = "Con trai em là học sinh giỏi."
WHY = lambda: f'{vi("là")} is missing. What someone is, is said with {vi("là")}. {vi("có")} means to have.'
# The voice says the solution, so it only comes after the check.
TOOLS, AFTER = ("slips",), ("listen", "slow", "record")
ARC = lambda: f'<svg aria-hidden="true" width="90" height="22" viewBox="0 0 90 22" fill="none" stroke="{c("red")}" stroke-width="2.5" stroke-linecap="round" style="position:absolute;left:12px;top:{-K - sit("hand") + 2:.1f}px;overflow:visible"><path d="M78 22C72 4 30 2 8 10"/></svg>'

task = lambda w=W: scene(LAN(), 2, min(w, 16)) + ask(SON, 1, w)
def typed(go="H-Missing"): return head() + task() + own(["Con trai em học sinh", "giỏi" + caret()]) + foot(TOOLS, "Check", "right", go=go)
def wrong(go="H-Change"): return head() + task() + own(["Con trai em" + above("là") + " học sinh", "giỏi"]) + icon(LINE + 1, 1, "wrong", "red") + foot(AFTER, "Continue", go=go) + solution(RIGHT) + why(RESULT + 2, WHY(), 3)
def right(go="H-Change"): return head() + task() + own(["Con trai em là học", "sinh giỏi"]) + icon(LINE + 1, 1, "right") + twice(LINE + 5, W) + foot(AFTER, "Continue", go=go) + why(RESULT, f'What someone is, is said with {vi("là")}. {vi("có")} means to have.', 2)

SUNDAY = "Chủ nhật em làm việc."
neg = lambda: scene(f'Make it {hl("negative.", "pink")}', 1) + ask(SUNDAY, lang="vi", under=1)
def change(go="H-Fixed"): return head(4) + neg() + own(["Chủ nhật không em", "làm việc" + caret()]) + foot(TOOLS, "Check", "right", go=go)
def changed(go="H-Hear"): return head(4) + neg() + own(["Chủ nhật" + above("em", True, ARC()) + " không " + struck("em"), "làm việc"]) + icon(LINE + 1, 1, "wrong", "red") + foot(AFTER, "Continue", go=go) + solution("Chủ nhật em không làm việc.", 1, "I don’t work on Sundays.") + why(RESULT + 3, f'{vi("em")} belongs somewhere else. {vi("không")} stands right before the verb.', 2)
def hear():
    """Here the sound is the task, so it stands where the sentence stands elsewhere."""
    return head(5) + scene("Write what you hear.", 1) + tools(SCENE + 2, ("listen", "slow")) + own(["Bố mẹ em" + caret()]) + foot(("slips",), "Check", "right")
def slipped():
    words = [("là", 0, 0, -2), ("có", 62, 4, 1.4), ("học", 124, -2, -1), ("sinh", 196, 3, 2), ("giỏi", 0, 66, 1.5), ("chị", 76, 62, -2), ("tốt", 146, 67, 1), ("nghề", 212, 63, -1.5)]
    on = lambda r, ws: pale_on(r) + laid(r, L, W, ws, False)
    return head() + task() + on(LINE, ["Con", "trai", "em"]) + pale_on(LINE + 3) + foot(("keys",), "Check", "right") + "".join(slip(x, L*K + 2 + dx, RESULT*K + 8 + dy, a) for x, dx, dy, a in words)
def pale_on(r): return at(r, L, 2, W, "", f"background:linear-gradient(to top,{c('ink')} 1.5px,transparent 1.5px)", "div", 'aria-hidden="true" ')
def dunno(): return button(FOOT, L, 6, "I don’t know", kind="second")
def accents():
    """Right words, one wrong accent. The sentence counts, and the red pen sets the accent."""
    return head() + task() + own(["Con trai em " + word(("la", "accents", "là", "la")) + " học", "sinh giỏi"]) + icon(LINE + 1, 1, "right") + twice(LINE + 5, W) + foot(AFTER, "Continue", go="H-Change") + why(RESULT, f'{vi("là")} has the tone {vi("huyền")}: low, gently falling.', 2)
def digits():
    return head(7) + scene("Which number is it?", 1) + tools(SCENE + 2, ("listen", "slow")) + pale(0, W) + hand(LINE, L, W, struck("52", "") + above("25", False).replace("left:-6px", "left:-16px")) + icon(LINE + 1, 1, "wrong", "red") + foot(("record",), "Continue") + solution("Năm nay cháu hai mươi lăm tuổi ạ.", 2, "I’m 25 this year.")
def write(): return head(6) + scene("Write it in Vietnamese.", 1) + ask("not yet", under=1) + pale(0, W) + hand(LINE, L, W, "chua" + caret()) + t(LINE + 3, L, W, "Plain letters are enough. The accent comes next.", "small", rows=2, color="pencil", extra="text-wrap:balance;") + dunno() + foot((), "Check", "right")
def tonebox(r, col, word, tone):
    return drawn(r, col, 4, 5) + hand(r, col, 5, word, extra="text-align:center;") + at(r + 3, col, 1, 5, staff(1, 1, tone, 1, 2).replace("grid-area:2/2/span 1/span 2;", ""), "display:grid;justify-content:center")
def accent(): return head(6) + scene("Right letters. Which accent is it?", 1) + ask("not yet", under=1) + pale(0, W) + hand(LINE, L, W, "chua") + dunno() + foot((), "Check", "right", off=True) + tonebox(RESULT, L, "chưa", "ngang") + tonebox(RESULT, L + 6, "chùa", "huyen") + tonebox(RESULT + 5, L, "chứa", "sac") + tonebox(RESULT + 5, L + 6, "chữa", "nga")
def written():
    return head(7) + scene("Write it in Vietnamese.", 1) + ask("not yet", under=1) + pale(0, W) + hand(LINE, L, W, "chưa") + icon(LINE + 1, 1, "right") + twice(LINE + 2, W) + foot(AFTER, "Continue") + solution("chưa") + staff(RESULT, L + 8, "ngang", 2, 4) + why(RESULT + 2, f'{vi("chưa")} has the tone {vi("ngang")}: high, flat, steady.', 2)
def long():
    """Five rows of task. Only 7 in 100 are that long."""
    return head(7) + scene(f'Your child has been learning English for two years. Hoa, {hl("a little older than you,", "pink")} asks how it is going.', 3) + ask("My child can speak English now.", 2, under=3) + own(["Con em nói được", "tiếng Anh rồi" + caret()]) + foot(TOOLS, "Check", "right")
def talk(): return head(2, ()) + at(SCENE, 1, 1, 1, svg("listen"), "margin:-12px;padding:12px;display:block", "a", 'href="#" aria-label="Play Mai" data-ink="tap" ') + t(SCENE, L, W, f'Mai: {vi("Con gái em mấy tuổi rồi?")}') + t(SCENE + 1, L, W, f'Mai is {hl("a little older than you.", "pink")} Your daughter is four.', rows=2) + ask("My daughter is four now.", under=3) + own(["Con gái em" + caret()]) + foot(TOOLS, "Check", "right")

# ---------- On a computer: the same rows, only wider
P = 20
def pc1(): return head(3, (1,), 10) + task(P) + own([""], P) + t(LINE + 1, L, P, "Accents don’t count, but try them.", "small", color="pencil") + foot(TOOLS, "Check", "right", 9, True)
def pc2(): return head(3, (1,), 10) + task(P) + own(["Con trai em" + above("là") + " học sinh giỏi"], P) + icon(LINE + 1, 1, "wrong", "red") + foot(AFTER, "Continue", "", 9) + solution(RIGHT, w=P) + why(RESULT + 2, WHY(), 2, P)

# name: title, width, height, drawing
DESK = {
    "H-Type": ("Write a sentence", lambda: phone(typed(), True)),
    "H-Missing": ("A forgotten word", lambda: phone(wrong())),
    "H-Right": ("Right", lambda: phone(right())),
    "H-Accents": ("Right words, wrong accent", lambda: phone(accents())),
    "H-Long": ("The longest kind of task", lambda: phone(long(), True)),
    "H-Change": ("Turn it around", lambda: phone(change(), True)),
    "H-Fixed": ("A word in the wrong place", lambda: phone(changed())),
    "H-Hear": ("Write what you hear", lambda: phone(hear(), True)),
    "H-Exercise": ("Build a sentence from slips", lambda: phone(slipped())),
    "H-Write": ("Write the word", lambda: phone(write(), True)),
    "H-Accent": ("Pick the accent", lambda: phone(accent())),
    "H-Written": ("The word is right", lambda: phone(written())),
    "H-Digits": ("Listen: which number is it?", lambda: phone(digits())),
    "H-Talk": ("A conversation: your turn", lambda: phone(talk(), True)),
}

def exercises():
    """Rule sheet 8. Drawn with the page itself, so that the sheet cannot say anything else."""
    num, shift = sheets.num, sheets.shift
    page_ = shift(wrong().replace(' href="H-Change.dc.html"', "").replace('<a ', '<span ').replace('</a>', '</span>'), 2, 5)
    return (at(6, 4, 29, 1, "", f'width:2px;background:{c("margin")}') + page_ + "".join(num(r, 19, i + 1) for i, r in enumerate((6, 8, 14, 21, 24)))
        + "".join(num(6 + 3*i, 22, i + 1) + t(6 + 3*i, 24, 24, a, weight=600) + t(7 + 3*i, 24, 24, b, "small", color="pencil", rows=2) for i, (a, b) in enumerate([
            ("Kopf", "Schließen und Kästchen. Jede Aufgabe malt eins aus, eine falsche in Rot. Wiederholungen zählen nicht."),
            ("Aufgabe", "Beginnt in Reihe 4 und wächst nach unten. Situation in Textgröße, das Entscheidende markiert. Ein Kästchen darunter der Satz."),
            ("Antwort", "Zwei Linien, die erste immer in Reihe 11. Sie bleibt beim Prüfen stehen. Der Rotstift schreibt in die freie Reihe darüber."),
            ("Leiste", "Links die Hilfen, anhören erst nach dem Prüfen. Rechts der Knopf, 5 breit. Aus Check wird am selben Platz Continue."),
            ("Tastatur, danach das Ergebnis", "Beim Schreiben liegen hier Tastatur oder Wortzettel. Nach dem Prüfen die Lösung in Druckschrift und ein Grund."),
        ]))
        + t(22, 22, 26, "Nach der Antwort", "head", tag="h2") + rule(23, 22, 26)
        + icon(24, 22, "right") + t(24, 24, 24, "Richtig: doppelt unterstrichen, Ton läuft, der Grund steht dabei.") + icon(26, 22, "wrong", "red") + t(26, 24, 24, "Falsch: Nichts rückt. Was fehlt oder richtig wäre, steht rot über der Zeile.", rows=2)
        + t(29, 22, 26, "Übungen zum Antippen", "head", tag="h2") + rule(30, 22, 26) + t(31, 22, 26, "Aufgabe in 24 px, darunter Kästen oder Zettel, der Knopf unten und so breit wie die Seite.", rows=2))
sheets.sheet("R8-Uebungen", "Übungen", "Wer schreibt, findet alles immer am selben Platz. Beim Prüfen kommt nur etwas dazu.", exercises(), 36)
