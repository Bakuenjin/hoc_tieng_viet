"""All phone screens. Each one is a function, so light and dark come from the same source."""
from heft import *

SCREENS = {}
def screen(name, title, tab, draw): SCREENS[name] = (title, tab, draw)

def patch(r, col, name, color):
    """Coloured-in 2 by 2 boxes with an icon in the middle."""
    return at(r, col, 2, 2, f'<svg aria-hidden="true" width="48" height="48" viewBox="0 0 48 48" style="display:block;grid-area:1/1"><path d="M1 2C14 0 34 3 47 1C48 16 46 32 48 46C32 48 14 46 1 47C2 32-1 16 1 2Z" fill="{c(color)}"/></svg><span style="grid-area:1/1">{svg(name, 24, "flag")}</span>', "display:grid;place-items:center", "span", 'data-ink="box" ')
def tap(r, col, name, label, href, color="ink"):
    return at(r, col, 1, 1, svg(name, 24, color), "margin:-12px;padding:12px;display:block", "a", f'href="{href}.dc.html" aria-label="{label}" data-ink="tap" ')
def spread(r, words, color="ink"):
    """Handwriting with every word starting on a box: (column, width, word)."""
    return "".join(hand(r, x, w, s, color) for x, w, s in words)
def over(r, col, h, w, paths, color="red"):
    return at(r, col, h, w, f'<svg aria-hidden="true" width="{w*K}" height="{h*K}" viewBox="0 0 {w*K} {h*K}" fill="none" stroke="{c(color)}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display:block;overflow:visible"><path d="{paths}"/></svg>', "pointer-events:none;z-index:1")

def entry(r, name, state, ic, color, href, w=13):
    return at(r, 2, 2, w, "", "z-index:1", "a", f'href="{href}.dc.html" aria-label="{name}: {state}" data-ink="box" ') + patch(r, 2, ic, color) + t(r, 5, w-4, name, "head") + t(r+1, 5, w-3, state, "small", color="pencil") + icon(r, 1+w, "next")
def start():
    return (LABEL(94, 20) + t(5, 2, 13, "Do this next", "small", color="pencil") + t(6, 2, 13, hl("Not yet, already", "pink"), "title", tag="h1")
        + t(9, 2, 13, f'You swapped {vi("chưa")} and {vi("rồi")} 4 times this week.', rows=2) + button(12, 2, 7, "Practise", "H-Exercise", "fix") + button(12, 10, 5, "Explain", "H-Grammar", "", "second")
        + t(15, 2, 13, "Or open any page", "head", tag="h2") + rule(16, 2, 13)
        + entry(17, "Words", "56 known, 9 to refresh", "words", "yellow", "H-Words") + entry(20, "Grammar", "6 topics, 1 needs work", "grammar", "pink", "H-Grammar")
        + entry(23, "Tones", "hỏi and ngã get mixed up", "tones", "blue", "H-Word") + entry(26, "Reading", "2 texts, 96 % known words", "reading", "green", "H-Read")
        + tap(30, 2, "fix", "Corrections", "H-Fixes") + t(30, 4, 11, link("3 open corrections", "H-Fixes")))
screen("H-Start", "Start", "today", lambda: start())

def pattern(r, parts, col=2):
    out = ""; x = col
    for word, lab, w, hot in parts:
        out += drawn(r, x, 3, w, "", "ink", False, "pink" if hot else "box") + hand(r, x, w, word, "flagink" if hot else "ink", extra="text-align:center;") + t(r+3, x, w, lab, "small", color="pencil", extra="text-align:center;white-space:nowrap;")
        x += w
    return out
def exercise(r, name, res, col=2, w=13):
    return at(r, col, 2, w, "", "z-index:1", "a", f'href="H-Exercise.dc.html" aria-label="{name}, {res.count("1")} of {len(res)} right" data-ink="box" ') + t(r, col, 7, name, weight=500) + marks(r, col + w - 5, res)
EXS = [("Fill the gap", "11011"), ("Turn it around", "10101"), ("Find the mistake", "11111"), ("Build your own", "01")]
P1 = [("Con", "person", 3, 0), ("chưa", "not yet", 3, 1), ("ăn", "verb", 2, 0)]
P2 = [("Con", "person", 3, 0), ("ăn", "verb", 2, 0), ("rồi", "already", 3, 1)]
def grammar():
    return (tap(1, 2, "back", "Back", "H-Start") + t(1, 4, 10, "Grammar", "small", color="pencil") + t(2, 2, 13, "Not yet, already", "title", tag="h1")
        + t(5, 2, 13, f'{vi("chưa")} before the verb, {vi("rồi")} after it.') + pattern(7, P1) + t(8, 12, 3, "I haven't", "small") + pattern(12, P2) + t(13, 12, 3, "I have", "small")
        + t(17, 2, 13, "Exercises", "head", tag="h2") + rule(18, 2, 13) + t(18, 2, 13, "Any order, as often as you like", "small", color="pencil")
        + "".join(exercise(20 + 2*i, n, s) for i, (n, s) in enumerate(EXS)) + button(28, 2, 13, "Mix all four", "H-Exercise", "mix"))
screen("H-Grammar", "Grammar page", "grammar", lambda: grammar())

def head(done): return tap(1, 2, "close", "Close", "H-Grammar") + boxes(1, 5, 10, done)
def ask(): return t(3, 2, 13, "You tell your mother", "small", color="pencil") + t(4, 2, 13, "I haven't eaten yet.", "ask", tag="h1")
screen("H-Exercise", "Exercise: build a sentence", "grammar", lambda: head(4) + ask() + laid(8, 2, 13, ["Con", "chưa"])
    + slip("ăn", 58, 284, -2) + slip("cơm", 132, 296, 1.5) + slip("rồi", 222, 280, -1) + slip("ạ", 304, 292, 2) + slip("cháu", 84, 366, 1) + slip("nấu", 190, 360, -2)
    + tap(24, 2, "listen", "Listen", "H-Exercise") + t(24, 4, 6, link("Hear a hint", "H-Exercise")) + t(24, 10, 5, link("Type it", "H-Exercise"), extra="text-align:right;") + button(28, 2, 13, "Check", "H-Fixed", "right"))

def corrected(r, col=2):
    x = col
    return (spread(r, [(x, 3, "Con"), (x+3, 2, "ăn"), (x+5, 3, "chưa"), (x+8, 3, "cơm"), (x+11, 2, "ạ.")])
        + over(r-1, x, 3, 13, f"M{5*K} 62C{5.6*K} 57 {6.6*K} 65 {7.6*K} 58M{6.2*K} 40C{6*K} 6 {3.4*K} 2 {2.75*K} 30M{2.75*K} 30L{2.7*K-4} 17M{2.75*K} 30L{3.4*K} 22"))
screen("H-Fixed", "Exercise: corrected", "grammar", lambda: head(5) + ask() + corrected(9)
    + icon(12, 0, "wrong", "red") + t(12, 2, 13, f'{vi("chưa","red")} stands before the verb.', color="red") + icon(15, 0, "right") + spread(14, [(2, 3, "Con"), (5, 3, "chưa"), (8, 2, "ăn"), (10, 3, "cơm"), (13, 2, "ạ.")]) + done(16, 2, 13)
    + tap(18, 2, "listen", "Listen", "H-Fixed") + tap(18, 4, "slow", "Slowly", "H-Fixed") + tap(18, 6, "record", "Record yourself", "H-Fixed")
    + glued(118, 494, 236, f'<b style="font-weight:600">Remember</b><br><span lang="vi" style="font-weight:600;color:{LIGHT["ink"]}">chưa</span> before, <span lang="vi" style="font-weight:600;color:{LIGHT["ink"]}">rồi</span> after the verb.', 1.5, "note", "", True)
    + button(28, 2, 8, "Another like this", "H-Exercise", "repeat") + button(28, 11, 4, "Next", "H-Grammar", "", "second"))

screen("H-Word", "One word", "words", lambda: tap(1, 2, "back", "Back", "H-Words") + t(1, 4, 9, "Yet and already", "small", color="pencil") + hand(3, 2, 6, "chưa", big=True) + staff(3, 9, "ngang", 4, 5)
    + t(7, 9, 5, "ngang: level", "small", color="pencil") + t(8, 2, 13, "not yet", "title", tag="h1") + t(11, 2, 13, "“yet?” at the end of a question")
    + "".join(drawn(13, x, 2, 2) + at(13, x, 2, 2, svg(n), "display:grid;place-items:center;padding:0;border:0;background:none", "button", f'type="button" aria-label="{l}" data-ink="box" ') + t(15, x, 3, l, "small", color="pencil") for x, n, l in [(2, "listen", "Listen"), (6, "slow", "Slowly"), (10, "record", "Record")])
    + t(17, 2, 13, "In a sentence", "head", tag="h2") + rule(18, 2, 13) + hand(18, 2, 13, "Bố ăn cơm chưa ạ?") + t(20, 2, 13, "Have you eaten yet, Dad?", "small", color="pencil") + hand(21, 2, 13, "Con chưa ăn ạ.") + t(23, 2, 13, "I haven't eaten yet.", "small", color="pencil")
    + glued(66, 624, 286, f'<b style="font-weight:600">Sounds close:</b> <span lang="vi" style="font-weight:600;color:{LIGHT["ink"]}">chùa</span> is a pagoda, <span lang="vi" style="font-weight:600;color:{LIGHT["ink"]}">chữa</span> means to repair.', -1.2, "note", "", True))

def wordrow(r, w, tone, en, mark):
    m = {"bad": icon(r+1, 0, "wrong", "red"), "ok": icon(r+1, 0, "right"), "": ""}[mark]
    return m + hand(r, 2, 4, w) + staff(r+1, 6, tone, 1, 2) + t(r+1, 9, 6, en)
screen("H-Words", "Words and the limit", "words", lambda: tap(1, 2, "back", "Back", "H-WordsIndex") + t(1, 4, 9, "Words, page 6", "small", color="pencil") + t(2, 2, 13, "Yet and already", "title", tag="h1")
    + wordrow(5, "chưa", "ngang", "not yet", "bad") + wordrow(7, "rồi", "huyen", "already", "bad") + wordrow(9, "nấu", "sac", "to cook", "ok") + wordrow(11, "nhà", "huyen", "house", "ok") + wordrow(13, "dạ", "nang", "polite opener", "")
    + button(16, 2, 8, "Refresh 9 words", "H-Exercise", "repeat", "second")
    + glued(30, 480, 330, f'<div style="position:absolute;top:-16px;right:26px">{svg("clip", 40, LIGHT["ink"], 1.6)}</div><h2 style="margin:0 0 6px;font-size:18px;line-height:24px;font-weight:600">The next page is clipped shut</h2><p style="margin:0 0 14px">15 of your words have never been in a sentence. New ones come after “Not yet, already”. Everything else stays open.</p>{notebutton("Do the grammar", "H-Grammar", "grammar")}', -0.8, "yellow", "padding:20px 22px 22px"))

def fixrow(r, bad, good, why, act):
    W = {"ăn chưa": 96, "cháu": 62}[bad]
    return (hand(r, 2, 6, bad, "pencil") + over(r, 2, 2, 6, f"M-3 43C{W*.3:.0f} 37 {W*.6:.0f} 46 {W} 39") + hand(r, 9, 6, good) + t(r+2, 2, 13, why, "small", color="pencil") + tap(r+3, 2, "repeat", act, "H-Exercise") + t(r+3, 4, 11, link(act, "H-Exercise")))
screen("H-Fixes", "Corrections", "today", lambda: tap(1, 2, "back", "Back", "H-Start") + t(1, 4, 9, "Today", "small", color="pencil") + t(2, 2, 13, "Corrections", "title", tag="h1") + t(5, 2, 13, "Three good days, and a line is gone.")
    + t(7, 2, 6, "You wrote", "small", weight=600) + t(7, 9, 6, "Correct", "small", weight=600) + rule(8, 2, 13)
    + fixrow(8, "ăn chưa", "chưa ăn", "Word order, 4 of your last 6 sentences", "Build 5 sentences") + rule(13, 2, 13, "grid") + fixrow(13, "cháu", "con", "What you call yourself with parents, 3 times", "Build 5 sentences") + rule(18, 2, 13, "grid")
    + staff(19, 2, "hoi", 2, 3) + t(20, 6, 3, "hỏi", weight=500) + staff(19, 9, "nga", 2, 3) + t(20, 13, 2, "ngã", weight=500) + t(21, 2, 13, "You hear one for the other, 5 of 9 times", "small", color="pencil") + tap(22, 2, "listen", "Listen to 6 pairs", "H-Exercise") + t(22, 4, 11, link("Listen to 6 pairs", "H-Exercise"))
    + button(28, 2, 13, "Work through all three", "H-Exercise", "fix"))

def say(r, who, text, n=1): return tap(r+1, 0, "listen", f"Play {who}", "H-Read") + t(r, 2, 6, who, "small", color="pencil", lang="vi") + t(r+1, 2, 13, text, "head", rows=n, weight=400, lang="vi")
screen("H-Read", "Reading", "reading", lambda: tap(1, 2, "back", "Back", "H-Start") + t(1, 4, 8, "Reading", "small", color="pencil") + tap(1, 14, "listen", "Play everything", "H-Read") + t(2, 2, 13, "Family dinner", "title", tag="h1") + t(5, 2, 13, "Tap a word to look it up.")
    + say(7, "Mẹ", "Các con ăn cơm chưa?") + say(10, "Lan", "Chưa ạ. Con đói quá!") + say(13, "Mẹ", f'Mẹ {hl("nấu","yellow","vi")} cơm rồi.') + say(16, "Tom", "Con mời bố mẹ ăn cơm ạ.") + say(19, "Bố", "Ừ, các con ăn đi.") + say(22, "Tom", "Món này ngon quá!")
    + glued(196, 300, 172, f'<b lang="vi" style="font-weight:600;font-size:18px;color:{LIGHT["ink"]}">nấu</b><br>to cook', 2, "note", "", True)
    + button(28, 2, 8, "Answer 4 questions", "H-Exercise") + button(28, 11, 4, "English", "H-Read", "", "second"))


# ---------- Overviews

def pagerow(r, n, name, state, kind=""):
    """A word page: its number in a drawn box, filled once all words are in."""
    right = {"": "next", "done": "next", "shut": "clip"}[kind]
    num = drawn(r, 2, 2, 2, f'<span style="font-size:20px;font-weight:600;color:{c("flag" if kind == "done" else "ink")}">{n}</span>', "ink" if kind != "shut" else "staff", kind == "shut", "yellow" if kind == "done" else None, "display:grid;place-items:center;")
    return at(r, 2, 2, 13, "", "z-index:1", "a", f'href="H-Words.dc.html" aria-label="Page {n}: {name}, {state}" data-ink="box" ') + num + t(r, 5, 9, name, "head") + t(r+1, 5, 9, state, "small", color="pencil") + icon(r, 14, right)
screen("H-WordsIndex", "All word pages", "words", lambda: t(1, 2, 8, "Words", "title", tag="h1") + tap(2, 14, "search", "Search", "H-WordsIndex") + t(4, 2, 13, "56 known, 9 to refresh")
    + button(6, 2, 8, "Refresh 9 words", "H-Write", "repeat") + t(10, 2, 13, "Pages", "head", tag="h2") + rule(11, 2, 13)
    + "".join(pagerow(12 + 3*i, i+1, n, s, k) for i, (n, s, k) in enumerate([("Hello", "11 of 11 known", "done"), ("How are you?", "11 of 11 known", "done"), ("This is my family", "7 of 12 known", ""), ("Inviting", "New, 8 words", ""), ("At the market", "Clipped shut", "shut")]))
    + tap(28, 2, "family", "Family tree", "H-Family") + t(28, 4, 11, link("Family tree", "H-Family")))

def topicrow(r, name, state, mark=""):
    m = {"ok": icon(r, 0, "right"), "bad": icon(r, 0, "wrong", "red"), "": ""}[mark]
    return m + at(r, 2, 2, 13, "", "z-index:1", "a", f'href="H-Grammar.dc.html" aria-label="{name}: {state}" data-ink="box" ') + t(r, 2, 11, name, "head") + t(r+1, 2, 11, state, "small", color="pencil") + icon(r, 14, "next")
screen("H-GrammarIndex", "All grammar topics", "grammar", lambda: t(1, 2, 13, "Grammar", "title", tag="h1") + t(4, 2, 13, "Open whatever you like.")
    + "".join(topicrow(6 + 3*i, n, s, k) for i, (n, s, k) in enumerate([("Greeting someone", "Works", "ok"), ("Yes/no questions", "Works", "ok"), ("A is B", "Works", "ok"), ("Please enjoy the meal", "Started", ""), ("Tasty, hungry, full", "New", ""), ("Not yet, already", "Needs care", "bad")]))
    + t(25, 2, 13, "Test yourself", "head", tag="h2") + rule(26, 2, 13) + topicrow(27, "Meeting the family", "Seven sentences you have never seen"))

TONES6 = [("ngang", "ngang", "Level, fairly high", "con"), ("huyen", "huyền", "Low, gently falling", "bà"), ("sac", "sắc", "Rising", "bố"), ("hoi", "hỏi", "Drops low", "khỏe"), ("nga", "ngã", "Rises, with a catch", "cũng"), ("nang", "nặng", "Low, short, cut off", "mẹ")]
def tonerow(r, key, name, how, word):
    return staff(r, 2, key, 2, 3) + t(r, 6, 5, name, "head", lang="vi") + t(r+1, 6, 7, how, "small", color="pencil") + t(r, 11, 3, vi(word), "head") + tap(r, 14, "listen", f"Play {word}", "H-Tones")
screen("H-Tones", "Six tones", "tones", lambda: t(1, 2, 13, "Six tones", "title", tag="h1") + t(4, 2, 13, "The tone is part of the word.") + "".join(tonerow(6 + 3*i, *x) for i, x in enumerate(TONES6))
    + t(25, 2, 13, "Train your ears", "head", tag="h2") + rule(26, 2, 13) + button(27, 2, 9, "Listen to 12 words", "H-ToneQuiz", "listen") + button(27, 12, 3, "Pairs", "H-ToneQuiz", "", "second"))

screen("H-First", "Very first start", "today", lambda: LABEL(94, 20) + t(5, 2, 13, "Start here", "small", color="pencil") + t(6, 2, 13, hl("Your first words", "yellow"), "title", tag="h1") + t(9, 2, 13, "Eleven words for saying hello in a Vietnamese family.", rows=2)
    + button(12, 2, 7, "Start", "H-NewWord", "words") + button(12, 10, 5, "Look first", "H-Words", "", "second") + t(15, 2, 13, "Or open any page", "head", tag="h2") + rule(16, 2, 13)
    + entry(17, "Words", "56 words on 6 pages", "words", "yellow", "H-WordsIndex") + entry(20, "Grammar", "6 topics", "grammar", "pink", "H-GrammarIndex") + entry(23, "Tones", "Six tones, one page", "tones", "blue", "H-Tones") + entry(26, "Reading", "2 texts", "reading", "green", "H-Read"))

# ---------- Learning words

def threeicons(r, names=(("Him", "listen"), ("Her", "listen"), ("Slowly", "slow"))):
    return "".join(drawn(r, x, 2, 2) + at(r, x, 2, 2, svg(ic), "display:grid;place-items:center;padding:0;border:0;background:none", "button", f'type="button" aria-label="{l}" data-ink="box" ') + t(r+2, x, 3, l, "small", color="pencil") for x, (l, ic) in zip((2, 6, 10), names))
screen("H-NewWord", "A new word", "words", lambda: head(2) + t(3, 2, 13, "New word", "small", color="pencil") + hand(4, 2, 6, "chưa", big=True) + staff(4, 9, "ngang", 4, 5) + t(8, 9, 5, "ngang: level", "small", color="pencil")
    + t(10, 2, 13, "not yet", "title", tag="h1") + t(13, 2, 13, "At the end of a question it means “yet?”", rows=2) + threeicons(16) + button(28, 2, 13, "Got it", "H-Meaning"))
def choice(r, text, state="", col=2, w=13):
    """An answer to tap. The result stands in the box, not only in the colour."""
    colr = {"no": "red", "off": "staff"}.get(state, "ink")
    mark = {"ok": svg("right"), "no": svg("wrong", 24, "red")}.get(state, "")
    deco = f'text-decoration:line-through 2px {c("red")};' if state == "no" else ""
    return drawn(r, col, 2, w, "", colr, False, "blue" if state == "on" else None) + at(r, col, 2, w, f'<span style="{deco}">{text}</span>{mark}', f'display:flex;align-items:center;justify-content:space-between;padding:0 14px;border:0;background:none;{LEX};font-size:16px;color:{c("pencil" if state in ("no", "off") else "flag" if state == "on" else "text")};text-align:left', "button", 'type="button" data-ink="box" ')
def said(r, right, text=""):
    """The verdict in the margin and in words."""
    return icon(r, 0, "right" if right else "wrong", "ink" if right else "red") + t(r, 2, 13, text, color="text" if right else "red")
screen("H-Meaning", "What does it mean?", "words", lambda: head(4) + t(3, 2, 13, "What does it mean?", "small", color="pencil") + hand(4, 2, 7, "chưa", big=True) + drawn(5, 12, 2, 2) + at(5, 12, 2, 2, svg("listen"), "display:grid;place-items:center;padding:0;border:0;background:none", "button", 'type="button" aria-label="Listen" data-ink="box" ')
    + choice(10, "to cook", "off") + choice(13, "not yet", "ok") + choice(16, "already", "no") + choice(19, "house, home", "off") + said(23, False, f'{vi("chưa", "red")} means not yet.') + button(28, 2, 13, "Continue", "H-Write"))
screen("H-Write", "Write the word", "words", lambda: head(5) + t(3, 2, 13, "Write it in Vietnamese", "small", color="pencil") + t(4, 2, 13, "not yet", "title", tag="h1") + lines(8, 2, 13) + hand(8, 2, 8, "chua") + at(9, 5, 1, 1, "", f"width:2px;background:{c('ink')};margin:2px 0 0 4px;height:20px", "span")
    + t(11, 2, 13, "Plain letters are enough. The accent comes next.", "small", color="pencil") + button(28, 2, 8, "Check", "H-Accent", "right") + t(29, 11, 5, link("I don't know", "H-Accent"), "small", extra="white-space:nowrap;"))
def tonebox(r, col, word, tone, label="", state=""):
    colr = {"off": "staff", "no": "red"}.get(state, "ink")
    h = 7 if label else 5
    return drawn(r, col, h, 6, "", colr) + hand(r+1, col, 6, word, "pencil" if state == "off" else "ink", extra="text-align:center;") + staff(r+4, col+2, tone, 1, 2, "staff" if state == "off" else "ink") + (t(r+5, col, 6, label, "small", color="pencil", extra="text-align:center;") if label else "") + at(r, col, h, 6, "", "border:0;background:none", "button", f'type="button" aria-label="{word}" data-ink="box" ')
screen("H-Accent", "Pick the accent", "words", lambda: head(5) + t(3, 2, 13, "Right letters. Which one is it?", "small", color="pencil") + t(4, 2, 13, "not yet", "title", tag="h1") + tonebox(8, 2, "chưa", "ngang") + tonebox(8, 9, "chùa", "huyen") + tonebox(14, 2, "chứa", "sac") + tonebox(14, 9, "chữa", "nga"))

# ---------- Exercises

screen("H-Gap", "Fill the gap", "grammar", lambda: head(3) + t(3, 2, 13, "You tell your mother", "small", color="pencil") + t(4, 2, 13, "I haven't eaten yet.", "ask", tag="h1") + hand(8, 2, 3, "Con") + drawn(7, 5, 3, 3, "", "ink", True) + spread(8, [(9, 2, "ăn"), (11, 3, "cơm"), (14, 1, "ạ.")])
    + "".join(drawn(13, x, 3, 4) + hand(13, x, 4, w, extra="text-align:center;") + at(13, x, 3, 4, "", "border:0;background:none", "button", f'type="button" aria-label="{w}" data-ink="box" ') for x, w in [(2, "chưa"), (6, "rồi"), (10, "quá")])
    + t(17, 2, 13, "Tap the word that fits.", "small", color="pencil"))
screen("H-Spot", "Find the mistake: tap a word", "grammar", lambda: head(5) + t(3, 2, 13, "You tell your mother", "small", color="pencil") + t(4, 2, 13, "I haven't eaten yet.", "ask", tag="h1") + laid(8, 2, 13, ["Con", "ăn", "chưa", "cơm", "ạ."], False)
    + t(11, 2, 13, "One word is wrong or in the wrong place. Tap it.", "small", color="pencil"))
screen("H-Mistake", "Find the mistake: solved", "grammar", lambda: head(6) + t(3, 2, 13, "One word is in the wrong place", "small", color="pencil") + t(4, 2, 13, "I haven't eaten yet.", "ask", tag="h1") + spread(8, [(2, 3, "Con"), (5, 2, "ăn"), (7, 3, "chưa"), (10, 3, "cơm"), (13, 2, "ạ.")])
    + over(8, 7, 2, 3, "M34 8C6 6-10 34 8 50S60 56 66 34S46 8 20 14") + said(12, True, f'{vi("chưa")} belongs before the verb.') + icon(15, 0, "right") + spread(14, [(2, 3, "Con"), (5, 3, "chưa"), (8, 2, "ăn"), (10, 3, "cơm"), (13, 2, "ạ.")]) + done(16, 2, 13)
    + tap(18, 2, "listen", "Listen", "H-Mistake") + tap(18, 4, "slow", "Slowly", "H-Mistake") + button(28, 2, 13, "Continue", "H-Who"))
screen("H-Who", "Listen: who is talking?", "grammar", lambda: head(7) + t(3, 2, 13, "Listen", "small", color="pencil") + t(4, 2, 13, "Who is talking to whom?", "ask", tag="h1", extra="font-size:24px;") + threeicons(8, (("Again", "listen"), ("Slowly", "slow")))
    + choice(13, "A child to their mother", "on") + choice(16, "A grandchild to their grandmother") + choice(19, "A mother to her child") + button(28, 2, 13, "Check", "H-Family", "right"))
screen("H-ToneQuiz", "Which word do you hear?", "tones", lambda: head(4) + t(3, 2, 13, "Listen", "small", color="pencil") + t(4, 2, 13, "Which word is it?", "ask", tag="h1") + threeicons(7, (("Again", "listen"), ("Slowly", "slow"))) + tonebox(12, 2, "bố", "sac", "father") + tonebox(12, 9, "bồ", "huyen", "lover") + tonebox(20, 2, "bổ", "hoi", "nutritious") + tonebox(20, 9, "bộ", "nang", "set"))

# ---------- Family, reading, results, settings

def person(r, col, w, word, who, hot=False, you=False):
    return drawn(r, col, 2, w, "", "ink", you, "pink" if hot else None) + t(r, col, w, "You" if you else word, "head", rows=1, color="flagink" if hot else "text" if you else "ink", lang="" if you else "vi", extra="text-align:center;") + t(r+1, col, w, who, "small", color="flag" if hot else "pencil", extra="text-align:center;white-space:nowrap;")
screen("H-Family", "Family tree", "words", lambda: tap(1, 2, "back", "Back", "H-WordsIndex") + t(1, 4, 9, "Words", "small", color="pencil") + t(2, 2, 13, "Family", "title", tag="h1") + person(5, 2, 6, "ông", "grandfather") + person(5, 9, 6, "bà", "grandmother")
    + at(7, 4, 2, 9, f'<svg aria-hidden="true" width="216" height="48" viewBox="0 0 216 48" fill="none" stroke="{c("ink")}" stroke-width="2" style="display:block"><path d="M24 0V24H192V0M24 24V48M192 24V48"/></svg>')
    + t(9, 2, 6, "Father's side", "small", color="pencil", extra="text-align:center;") + t(9, 9, 6, "Mother's side", "small", color="pencil", extra="text-align:center;")
    + "".join(person(10 + 2*i, 2, 6, a, x, h) + person(10 + 2*i, 9, 6, b, y) for i, (a, x, b, y, h) in enumerate([("bác", "older sibling", "bác", "older sibling", False), ("bố", "father", "mẹ", "mother", False), ("chú", "younger brother", "cậu", "younger brother", True), ("cô", "younger sister", "dì", "younger sister", False)]))
    + person(20, 2, 5, "anh", "older brother") + person(20, 7, 4, "chị", "older sister") + person(20, 11, 4, "", "in between", False, True)
    + glued(64, 590, 270, f'You call him <b lang="vi" style="font-weight:600;color:{LIGHT["ink"]}">chú</b>.<br>To him, you are <b lang="vi" style="font-weight:600;color:{LIGHT["ink"]}">cháu</b>.', -1.2, "note", "", True))
def aloud(r, text, en, rec=None, mine=False):
    out = t(r, 2, 13, text, "head", weight=400, lang="vi") + t(r+1, 2, 13, en, "small", color="pencil") + tap(r+2, 2, "listen", "Listen", "H-Aloud") + tap(r+2, 4, "slow", "Slowly", "H-Aloud") + tap(r+2, 6, "stop" if rec else "record", "Stop" if rec else "Record", "H-Aloud")
    if rec: out += boxes(r+2, 8, 7, rec)
    if mine: out += t(r+2, 8, 6, link("Play mine", "H-Aloud"))
    return out
screen("H-Aloud", "Read aloud", "reading", lambda: tap(1, 2, "back", "Back", "H-Read") + t(1, 4, 9, "Family dinner", "small", color="pencil") + t(2, 2, 13, "You are Tom", "title", tag="h1") + t(5, 2, 13, "Listen, say it, compare.")
    + aloud(7, "Con chào bố mẹ ạ!", "Hello, Mum and Dad!", None, True) + aloud(12, "Cháu chào cậu Minh ạ!", "Hello, uncle Minh!", 3) + aloud(17, "Con mời bố mẹ ăn cơm ạ.", "Please enjoy the meal, Mum and Dad.") + aloud(22, "Món này ngon quá!", "This dish is so good!") + t(26, 2, 13, "Your recordings stay on this device.", "small", color="pencil") + button(28, 2, 13, "Done", "H-Read", "right"))
def resrow(r, ok, text, en): return icon(r, 0, "right" if ok else "wrong", "ink" if ok else "red") + t(r, 2, 11, text, weight=500, lang="vi", extra="white-space:nowrap;") + t(r+1, 2, 11, en, "small", color="pencil") + tap(r, 14, "listen", "Listen", "H-Result")
screen("H-Result", "Test result", "grammar", lambda: t(1, 2, 13, "Test: Meeting the family", "small", color="pencil") + t(2, 2, 10, "6 of 7", "display", tag="h1", extra="white-space:nowrap;") + rule(5, 2, 9, "ink", True) + t(6, 2, 13, "It works in sentences you had never seen.")
    + "".join(resrow(9 + 2*i, k, a, b) for i, (k, a, b) in enumerate([(1, "Cháu chào dì ạ.", "Hello."), (1, "Em tên là gì?", "What is your name?"), (0, "Cháu khỏe ạ, còn cô?", "I'm well, and you?"), (1, "Đây là mẹ cháu ạ.", "This is my mother."), (1, "Con không khỏe ạ.", "I'm not well."), (1, "Anh có khỏe không ạ?", "How are you?"), (1, "Dì có khỏe không ạ?", "How are you?")]))
    + button(28, 2, 8, "Back to Grammar", "H-GrammarIndex") + button(28, 11, 4, "Again", "H-Exercise", "", "second"))
def check(r, col, w, text, on, name=""):
    return drawn(r, col, 1, 1) + (icon(r, col, "right") if on else "") + t(r, col+2, w-2, text) + at(r, col, 1, w, "", "border:0;background:none;z-index:1", "button", f'type="button" role="checkbox" aria-checked="{"true" if on else "false"}" aria-label="{name}{text}" data-ink="box" ')
screen("H-Settings", "Settings", "today", lambda: tap(1, 2, "back", "Back", "H-Start") + t(1, 4, 9, "Today", "small", color="pencil") + t(2, 2, 13, "Settings", "title", tag="h1")
    + t(6, 2, 13, "Speech", "head", tag="h2") + rule(7, 2, 13) + check(8, 2, 4, "Slow", False, "Speech: ") + check(8, 6, 4, "Calm", True, "Speech: ") + check(8, 10, 5, "Natural", False, "Speech: ")
    + t(11, 2, 13, "Paper", "head", tag="h2") + rule(12, 2, 13) + check(13, 2, 4, "Auto", True, "Paper: ") + check(13, 6, 5, "White", False, "Paper: ") + check(13, 11, 4, "Dark", False, "Paper: ")
    + t(16, 2, 13, "Your progress", "head", tag="h2") + rule(17, 2, 13) + t(17, 2, 13, "Stored on this device only.", "small", color="pencil") + button(19, 2, 6, "Save a file", "", "", "second") + button(19, 9, 6, "Load a file", "", "", "second")
    + t(23, 2, 13, "More", "head", tag="h2") + rule(24, 2, 13) + tap(25, 2, "fix", "Check the sentences", "H-Settings") + t(25, 4, 11, link("Check all sentences", "H-Settings")) + tap(27, 2, "repeat", "Start over", "H-Settings") + t(27, 4, 11, link("Start over", "H-Settings")) + t(29, 2, 13, "Voices: VieNeu-TTS v3 Turbo, computer-made", "small", color="pencil"))
def confirm():
    return (start() + at(0, 0, 32, 17, "", f'background:{c("cover")};opacity:.55;z-index:2', "div", 'aria-hidden="true" ')
        + dialog(36, 250, "Start over?", "This deletes all progress on this device. It cannot be undone.", "Keep it", "Delete"))
screen("H-Confirm", "A question before deleting", "today", confirm)
