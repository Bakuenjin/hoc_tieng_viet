"""All phone screens. Each one is a function, so light and dark come from the same source."""
from heft import *

SCREENS = {}
def screen(name, title, tab, draw): SCREENS[name] = (title, tab, draw)

def patch(r, col, name, color):
    """Coloured-in 2 by 2 boxes with an icon in the middle."""
    return at(r, col, 2, 2, f'<svg aria-hidden="true" width="48" height="48" viewBox="0 0 48 48" style="display:block;grid-area:1/1"><path d="M1 2C14 0 34 3 47 1C48 16 46 32 48 46C32 48 14 46 1 47C2 32-1 16 1 2Z" fill="{c(color)}"/></svg><span style="grid-area:1/1">{svg(name, 24, "flag")}</span>', "display:grid;place-items:center", "span", 'data-ink="box" ')
def tap(r, col, name, label, href, color="ink"):
    return at(r, col, 1, 1, svg(name, 24, color), "margin:-12px;padding:12px;display:block", "a", f'href="{href}.dc.html" aria-label="{label}" data-ink="tap" ')
def pen(d, style, box, w="100%", h="100%", color="red"):
    """A stroke of the pen that belongs to one word."""
    return f'<svg aria-hidden="true" viewBox="{box}" preserveAspectRatio="none" fill="none" stroke="{c(color)}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="position:absolute;width:{w};height:{h};overflow:visible;pointer-events:none;{style}"><path vector-effect="non-scaling-stroke" d="{d}"/></svg>'
def word(x):
    """A written word: plain, or (text, mark). Accents carry two more: the right word and the letters without accent."""
    if isinstance(x, str): return x
    text, mark, *more = x
    colr, inner = {"struck": "pencil", "added": "red"}.get(mark, "ink"), text
    if mark == "struck": inner += pen("M0 6C30 1 60 9 100 3", "left:-3px;top:18.4px", "0 0 100 10", "calc(100% + 6px)", "9.6px")
    if mark == "added": inner += pen("M1 8.5C3 6 5 3 6 .5C7 3 9 6 11 8.5", "left:-12px;top:38.2px", "0 0 12 9", "12px", "9px")
    if mark == "gap": inner = f'<span aria-hidden="true" style="position:absolute;left:0;top:-36.8px;width:72px;height:73px;box-sizing:border-box;border:2px dashed {c("ink")};border-radius:3px"></span>'
    if mark == "accents":
        layer = lambda s, col, edge="": f'<span aria-hidden="true" style="position:absolute;left:0;top:0;color:{c(col)};{f"-webkit-text-stroke:{edge} {c(col)}" if edge else ""}">{s}</span>'
        right, base = more
        inner = layer(text, "pencil") + layer(right, "red", ".7px") + layer(base, "paper", "1.8px") + f'<span style="position:relative">{base}</span>'
    if mark in ("ring", "accents"): inner += pen("M44 6C12 2-4 30 10 48S86 62 96 34S66 2 26 12", "left:-7px;top:-3.2px", "0 0 100 60", "calc(100% + 14px)", "53.6px")
    return f'<span style="position:relative;display:inline-block;vertical-align:bottom;height:48px;{"width:72px;" if mark == "gap" else ""}color:{c(colr)}">{inner}</span>'
def flowing(r, *words, col=2, w=13, color="ink"):
    """One line of handwriting. It starts on a box, and all words keep the same space."""
    return hand(r, col, w, " ".join(word(x) for x in words), color)
def over(r, col, h, w, paths, color="red"):
    return at(r, col, h, w, f'<svg aria-hidden="true" width="{w*K}" height="{h*K}" viewBox="0 0 {w*K} {h*K}" fill="none" stroke="{c(color)}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display:block;overflow:visible"><path d="{paths}"/></svg>', "pointer-events:none;z-index:1")

def entry(r, name, state, ic, color, href, w=13):
    return at(r, 2, 2, w, "", "z-index:1", "a", f'href="{href}.dc.html" aria-label="{name}: {state}" data-ink="box" ') + patch(r, 2, ic, color) + t(r, 5, w-4, name, "head") + t(r+1, 5, w-3, state, "small", color="pencil") + icon(r, 1+w, "next")
def mark(what, color):
    """What stands in the box of a step: a number or an icon."""
    if isinstance(what, int): return f'<span style="font-size:20px;font-weight:600;color:{c(color)}">{what}</span>'
    return svg(what, 24, color)
def step(r, what, name, state, kind, last=False, end=None):
    """A step: coloured in is done, outlined is now, dashed comes later. The line shows the way."""
    done, now = kind == "done", kind == "now"
    box = drawn(r, 2, 2, 2, mark(what, "flag" if done else "ink" if now else "pencil"), "ink" if done or now else "staff", not (done or now), "yellow" if done else "box" if now else None, "display:grid;place-items:center;")
    line = "" if last else at(r + 2, 3, 1, 1, "", f"width:0;border-left:2px {'solid' if done else 'dashed'} {c('ink' if done else 'staff')};margin-left:-1px", "div", 'aria-hidden="true" ')
    return box + line + t(r, 5, 9, name, "head", color="text" if done or now else "pencil", weight=600 if done or now else 500) + t(r+1, 5, 9 if done else 11, state, "small", color="pencil") + (icon(r, 14, end or "right") if done or end else "")
def longline(r, h):
    """The way past the open step."""
    return at(r, 3, h, 1, "", f"width:0;border-left:2px dashed {c('staff')};margin-left:-1px", "div", 'aria-hidden="true" ')

LATER = [(3, "This is my family", "12 words, then “A is B”"), ("reading", "Tom meets the family", "A short text"), ("right", "Test", "7 sentences you have never seen")]
def later(r, first=0): return "".join(step(r + 3*i, a, b, d, "later", i == len(LATER) - 1) for i, (a, b, d) in enumerate(LATER))

def halves(r, words, topic, open=True):
    """The two halves of a lesson. Underlined once it is open."""
    return icon(r, 5, "right") + t(r, 7, 8, link(words, "H-Words")) + icon(r+2, 5, "grammar") + t(r+2, 7, 8, link(topic, "H-Grammar") if open else topic, color="text" if open else "pencil")
def start():
    return (tap(1, 2, "back", "Back", "H-Chapters") + t(1, 4, 9, "All chapters", "small", color="pencil") + t(2, 2, 13, "Meeting the family", "ask", tag="h1")
        + step(5, "tones", "Six tones", "Heard", "done") + step(8, 1, "Hello", "11 words, “Greeting someone”", "done")
        + step(11, 2, hl("How are you?", "pink"), "The words are in. Now the grammar.", "now", True) + longline(13, 9)
        + halves(14, "11 words", "Yes/no questions") + button(18, 5, 10, "Start the grammar", "H-Grammar", "grammar") + later(22))
screen("H-Start", "Learn: the path", "today", start)

def chapters():
    """All chapters, drawn like the steps inside them. The whole row can be tapped."""
    rows = [("Meeting the family", "Done, 7 of 7 in the test", "done"), ("At the table", "Step 2 of 5: Taste and hunger", "now"), ("A later chapter", "3 lessons, 24 words", "later")]
    out = t(1, 2, 13, "All chapters", "title", tag="h1")
    for i, (name, state, kind) in enumerate(rows):
        r, now = 4 + 3*i, kind == "now"
        line = "" if i == len(rows) - 1 else at(r + 2, 3, 1, 1, "", f"width:0;border-left:2px {'solid' if kind == 'done' else 'dashed'} {c('ink' if kind == 'done' else 'staff')};margin-left:-1px", "div", 'aria-hidden="true" ')
        out += step(r, i + 1, hl(name, "yellow") if now else name, state, kind, True, "next") + line + at(r, 2, 2, 13, "", "z-index:1", "a", f'href="H-Start.dc.html" aria-label="{name}: {state}" data-ink="box" ')
    return out
screen("H-Chapters", "All chapters", "today", chapters)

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
M1 = [("Mẹ", "person", 3, 0), ("có", "", 2, 1), ("khỏe", "quality", 3, 0), ("không", "", 4, 1)]
M2 = [("Mẹ", "person", 3, 0), ("không", "not", 4, 1), ("khỏe", "quality", 3, 0)]
def grammar():
    """A lesson: the explanation, then its parts one after the other. Free practice only once it is done."""
    return (tap(1, 2, "back", "Back", "H-Start") + t(1, 4, 9, "Your path", "small", color="pencil") + t(2, 2, 13, "Yes/no questions", "title", tag="h1")
        + t(5, 2, 13, f'{vi("có")} and {vi("không")} stand around the quality.') + pattern(7, M1) + t(11, 2, 13, "Is Mum well?") + pattern(13, M2) + t(17, 2, 13, "Mum is not well.")
        + t(20, 2, 13, "Your lesson", "head", tag="h2") + rule(21, 2, 13) + boxes(22, 2, 6, 2) + t(22, 9, 6, "2 of 6 parts", color="pencil") + t(24, 2, 13, "Next: find the mistake", weight=600) + button(26, 2, 13, "Continue", "H-Exercise"))
screen("H-Grammar", "A grammar lesson", "today", lambda: grammar())

def head(done, *wrong): return tap(1, 2, "close", "Close", "H-Grammar") + boxes(1, 5, 10, done, wrong=wrong)
def ask(): return t(3, 2, 13, "You tell your mother", "small", color="pencil") + t(4, 2, 13, "I haven't eaten yet.", "ask", tag="h1")
screen("H-Exercise", "Exercise: build a sentence", "today", lambda: head(4) + ask() + laid(8, 2, 13, ["Con", "chưa"])
    + slip("ăn", 58, 284, -2) + slip("cơm", 132, 296, 1.5) + slip("rồi", 222, 280, -1) + slip("ạ", 304, 292, 2) + slip("cháu", 84, 366, 1) + slip("nấu", 190, 360, -2)
    + tap(24, 2, "listen", "Listen", "H-Exercise") + t(24, 4, 6, link("Hear a hint", "H-Exercise")) + t(24, 10, 5, link("Type it", "H-Exercise"), extra="text-align:right;") + button(28, 2, 13, "Check", "H-Fixed", "right"))

SOLVED = "Con chưa ăn cơm ạ."
def corrected(r, col=2):
    return flowing(r, "Con", ("chưa", "added"), "ăn", ("chưa", "struck"), "cơm", col=col) + flowing(r + 2, "ạ.", col=col)
screen("H-Fixed", "Exercise: corrected", "today", lambda: head(5, 2) + ask() + corrected(9)
    + icon(14, 0, "wrong", "red") + t(14, 2, 13, f'{vi("chưa","red")} stands before the verb.', color="red") + icon(17, 0, "right") + flowing(16, SOLVED) + done(18, 2, 13)
    + tap(20, 2, "listen", "Listen", "H-Fixed") + tap(20, 4, "slow", "Slowly", "H-Fixed") + tap(20, 6, "record", "Record yourself", "H-Fixed")
    + glued(118, 542, 236, f'<b style="font-weight:600">Remember</b><br><span lang="vi" style="font-weight:600;color:{LIGHT["ink"]}">chưa</span> before, <span lang="vi" style="font-weight:600;color:{LIGHT["ink"]}">rồi</span> after the verb.', 1.5, "note", "", True)
    + button(28, 2, 8, "Another like this", "H-Exercise", "repeat") + button(28, 11, 4, "Next", "H-Grammar", "", "second"))

screen("H-Word", "One word", "search", lambda: tap(1, 2, "back", "Back", "H-Words") + t(1, 4, 9, "Yet and already", "small", color="pencil") + hand(3, 2, 6, "chưa", big=True) + staff(3, 9, "ngang", 4, 5)
    + t(7, 9, 5, "ngang: level", "small", color="pencil") + t(8, 2, 13, "not yet", "title", tag="h1") + t(11, 2, 13, "“yet?” at the end of a question")
    + "".join(drawn(13, x, 2, 2) + at(13, x, 2, 2, svg(n), "display:grid;place-items:center;padding:0;border:0;background:none", "button", f'type="button" aria-label="{l}" data-ink="box" ') + t(15, x, 3, l, "small", color="pencil") for x, n, l in [(2, "listen", "Listen"), (6, "slow", "Slowly"), (10, "record", "Record")])
    + t(17, 2, 13, "In a sentence", "head", tag="h2") + rule(18, 2, 13) + hand(18, 2, 13, "Bố ăn cơm chưa ạ?") + t(20, 2, 13, "Have you eaten yet, Dad?", "small", color="pencil") + hand(21, 2, 13, "Con chưa ăn ạ.") + t(23, 2, 13, "I haven't eaten yet.", "small", color="pencil")
    + glued(66, 624, 286, f'<b style="font-weight:600">Sounds close:</b> <span lang="vi" style="font-weight:600;color:{LIGHT["ink"]}">chùa</span> is a pagoda, <span lang="vi" style="font-weight:600;color:{LIGHT["ink"]}">chữa</span> means to repair.', -1.2, "note", "", True))

def wordrow(r, w, tone, en, mark):
    m = {"bad": icon(r+1, 0, "wrong", "red"), "ok": icon(r+1, 0, "right"), "": ""}[mark]
    return m + hand(r, 2, 4, w) + staff(r+1, 6, tone, 1, 2) + t(r+1, 9, 6, en)
screen("H-Words", "The words of a lesson", "today", lambda: tap(1, 2, "back", "Back", "H-WordsIndex") + t(1, 4, 9, "Your path", "small", color="pencil") + t(2, 2, 13, "Yet and already", "title", tag="h1")
    + wordrow(5, "chưa", "ngang", "not yet", "bad") + wordrow(7, "rồi", "huyen", "already", "bad") + wordrow(9, "nấu", "sac", "to cook", "ok") + wordrow(11, "nhà", "huyen", "house", "ok") + wordrow(13, "dạ", "nang", "polite opener", "")
    + button(16, 2, 13, "Now the grammar", "H-Grammar", "grammar"))

def fixrow(r, bad, good, why, act):
    return (flowing(r, *((x, "struck") for x in bad.split()), w=6) + hand(r, 9, 6, good) + t(r+2, 2, 13, why, "small", color="pencil") + tap(r+3, 2, "repeat", act, "H-Exercise") + t(r+3, 4, 11, link(act, "H-Exercise")))
screen("H-Fixes", "Corrections", "repeat", lambda: tap(1, 2, "back", "Back", "H-Start") + t(1, 4, 9, "Practise", "small", color="pencil") + t(2, 2, 13, "Corrections", "title", tag="h1") + t(5, 2, 13, "Three good days, and a line is gone.")
    + t(7, 2, 6, "You wrote", "small", weight=600) + t(7, 9, 6, "Correct", "small", weight=600) + rule(8, 2, 13)
    + fixrow(8, "ăn chưa", "chưa ăn", "Word order, 4 of your last 6 sentences", "Build 5 sentences") + rule(13, 2, 13, "grid") + fixrow(13, "cháu", "con", "What you call yourself with parents, 3 times", "Build 5 sentences") + rule(18, 2, 13, "grid")
    + staff(19, 2, "hoi", 2, 3) + t(20, 6, 3, "hỏi", weight=500) + staff(19, 9, "nga", 2, 3) + t(20, 13, 2, "ngã", weight=500) + t(21, 2, 13, "You hear one for the other, 5 of 9 times", "small", color="pencil") + tap(22, 2, "listen", "Listen to 6 pairs", "H-Exercise") + t(22, 4, 11, link("Listen to 6 pairs", "H-Exercise"))
    + button(28, 2, 13, "Work through all three", "H-Exercise", "fix"))

def say(r, who, text, n=1): return tap(r+1, 0, "listen", f"Play {who}", "H-Read") + t(r, 2, 6, who, "small", color="pencil", lang="vi") + t(r+1, 2, 13, text, "head", rows=n, weight=400, lang="vi")
screen("H-Read", "Reading", "today", lambda: tap(1, 2, "back", "Back", "H-Start") + t(1, 4, 8, "Reading", "small", color="pencil") + tap(1, 14, "listen", "Play everything", "H-Read") + t(2, 2, 13, "Family dinner", "title", tag="h1") + t(5, 2, 13, "Tap a word to look it up.")
    + say(7, "Mẹ", "Các con ăn cơm chưa?") + say(10, "Lan", "Chưa ạ. Con đói quá!") + say(13, "Mẹ", f'Mẹ {hl("nấu","yellow","vi")} cơm rồi.') + say(16, "Tom", "Con mời bố mẹ ăn cơm ạ.") + say(19, "Bố", "Ừ, các con ăn đi.") + say(22, "Tom", "Món này ngon quá!")
    + glued(196, 300, 172, f'<b lang="vi" style="font-weight:600;font-size:18px;color:{LIGHT["ink"]}">nấu</b><br>to cook', 2, "note", "", True)
    + button(28, 2, 8, "Answer 4 questions", "H-Exercise") + button(28, 11, 4, "English", "H-Read", "", "second"))


# ---------- Overviews

def pagerow(r, n, name, state, kind=""):
    """A word page: its number in a drawn box, filled once all words are in."""
    right = {"": "next", "done": "next", "shut": "clip"}[kind]
    num = drawn(r, 2, 2, 2, f'<span style="font-size:20px;font-weight:600;color:{c("flag" if kind == "done" else "ink")}">{n}</span>', "ink" if kind != "shut" else "staff", kind == "shut", "yellow" if kind == "done" else None, "display:grid;place-items:center;")
    return at(r, 2, 2, 13, "", "z-index:1", "a", f'href="H-Words.dc.html" aria-label="Page {n}: {name}, {state}" data-ink="box" ') + num + t(r, 5, 9, name, "head") + t(r+1, 5, 9, state, "small", color="pencil") + icon(r, 14, right)
screen("H-WordsIndex", "My words", "search", lambda: tap(1, 2, "back", "Back", "H-LookUp") + t(1, 4, 9, "Look up", "small", color="pencil") + t(2, 2, 13, "My words", "title", tag="h1")
    + pagerow(5, 1, "Hello", "11 of 11 learned", "done") + pagerow(8, 2, "How are you?", "11 of 11 learned", "done") + pagerow(11, 3, "This is my family", "7 of 12 learned"))

def topicrow(r, name, state, mark=""):
    m = {"ok": icon(r, 0, "right"), "bad": icon(r, 0, "wrong", "red"), "": ""}[mark]
    return m + at(r, 2, 2, 13, "", "z-index:1", "a", f'href="H-Grammar.dc.html" aria-label="{name}: {state}" data-ink="box" ') + t(r, 2, 11, name, "head") + t(r+1, 2, 11, state, "small", color="pencil") + icon(r, 14, "next")
screen("H-GrammarIndex", "My grammar", "search", lambda: tap(1, 2, "back", "Back", "H-LookUp") + t(1, 4, 9, "Look up", "small", color="pencil") + t(2, 2, 13, "My grammar", "title", tag="h1")
    + topicrow(5, "Greeting someone", "Finished", "ok") + topicrow(8, "Yes/no questions", "Finished, but a bit shaky", "bad") + topicrow(11, "A is B", "Started"))

TONES6 = [("ngang", "ngang", "Level, fairly high", "con"), ("huyen", "huyền", "Low, gently falling", "bà"), ("sac", "sắc", "Rising", "bố"), ("hoi", "hỏi", "Drops low", "khỏe"), ("nga", "ngã", "Rises, with a catch", "cũng"), ("nang", "nặng", "Low, short, cut off", "mẹ")]
def tonerow(r, key, name, how, word):
    return staff(r, 2, key, 2, 3) + t(r, 6, 5, name, "head", lang="vi") + t(r+1, 6, 7, how, "small", color="pencil") + t(r, 11, 3, vi(word), "head") + tap(r, 14, "listen", f"Play {word}", "H-Tones")
screen("H-Tones", "Six tones", "today", lambda: t(1, 2, 13, "Six tones", "title", tag="h1") + t(4, 2, 13, "The tone is part of the word.") + "".join(tonerow(6 + 3*i, *x) for i, x in enumerate(TONES6))
    + t(25, 2, 13, "Train your ears", "head", tag="h2") + rule(26, 2, 13) + button(27, 2, 9, "Listen to 12 words", "H-ToneQuiz", "listen") + button(27, 12, 3, "Pairs", "H-ToneQuiz", "", "second"))

screen("H-First", "Learn, very first start", "today", lambda: LABEL(94, 20) + tap(5, 2, "back", "Back", "H-Chapters") + t(5, 4, 9, "All chapters", "small", color="pencil") + t(6, 2, 13, "Meeting the family", "ask", tag="h1")
    + step(9, "tones", hl("Six tones", "blue"), "Just listen, 3 minutes", "now", True) + longline(11, 4) + button(12, 5, 10, "Start", "H-First", "listen")
    + step(15, 1, "Hello", "11 words, then “Greeting someone”", "later") + step(18, 2, "How are you?", "11 words, then “Yes/no questions”", "later") + later(21))

screen("H-Locked", "Learn: a later step was tapped", "today", lambda: start()
    + glued(66, 562, 296, f'<h2 style="margin:0 0 4px;font-size:18px;line-height:24px;font-weight:600">Not open yet</h2><p style="margin:0 0 12px">First comes “How are you?”. If you know all of this chapter already, take its test and move on.</p>{notebutton("Take the test", "H-Exercise")}', -.8, "yellow", "padding:18px 20px 20px;z-index:2"))
screen("H-Practise", "Practise", "repeat", lambda: t(1, 2, 13, "Practise", "title", tag="h1")
    + t(4, 2, 13, hl("Refresh 9 words", "yellow"), "ask", tag="h2") + t(6, 2, 13, "A few minutes now, and they stay.") + button(8, 2, 8, "Refresh", "H-Practise", "repeat")
    + t(12, 2, 13, "Your weak spots", "head", tag="h2") + rule(13, 2, 13) + entry(14, "huyền or sắc", "Wrong 4 of the last 7 times", "tones", "blue", "H-Practise") + entry(17, "con or cháu", "Wrong 3 of the last 5 times", "fix", "pink", "H-Practise")
    + tap(20, 2, "fix", "Corrections", "H-Fixes") + t(20, 4, 11, link("See the corrections", "H-Fixes")) + t(23, 2, 13, "Anything you have finished", "head", tag="h2") + rule(24, 2, 13) + entry(25, "Mixed sentences", "From what you have finished", "mix", "pink", "H-Practise") + entry(28, "All six tones", "12 words to hear", "listen", "blue", "H-Practise"))

screen("H-LookUp", "Look up", "search", lambda: t(1, 2, 13, "Look up", "title", tag="h1") + lines(4, 2, 13) + t(7, 2, 13, "Your words, in English or Vietnamese", "small", color="pencil")
    + entry(10, "My words", "22 learned", "words", "yellow", "H-LookUp") + entry(13, "My grammar", "1 topic finished", "grammar", "pink", "H-LookUp") + entry(16, "My texts", "After three lessons", "reading", "green", "H-LookUp") + entry(19, "Six tones", "And letters that surprise", "tones", "blue", "H-Tones") + entry(22, "Family tree", "Who is called what", "family", "blue", "H-Family"))

# ---------- Learning words

def threeicons(r, names=(("Him", "listen"), ("Her", "listen"), ("Slowly", "slow"))):
    return "".join(drawn(r, x, 2, 2) + at(r, x, 2, 2, svg(ic), "display:grid;place-items:center;padding:0;border:0;background:none", "button", f'type="button" aria-label="{l}" data-ink="box" ') + t(r+2, x, 3, l, "small", color="pencil") for x, (l, ic) in zip((2, 6, 10), names))
screen("H-NewWord", "A new word", "today", lambda: head(2) + t(3, 2, 13, "New word", "small", color="pencil") + hand(4, 2, 6, "chưa", big=True) + staff(4, 9, "ngang", 4, 5) + t(8, 9, 5, "ngang: level", "small", color="pencil")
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
screen("H-Meaning", "What does it mean?", "today", lambda: head(4) + t(3, 2, 13, "What does it mean?", "small", color="pencil") + hand(4, 2, 7, "chưa", big=True) + drawn(5, 12, 2, 2) + at(5, 12, 2, 2, svg("listen"), "display:grid;place-items:center;padding:0;border:0;background:none", "button", 'type="button" aria-label="Listen" data-ink="box" ')
    + choice(10, "to cook", "off") + choice(13, "not yet", "ok") + choice(16, "already", "no") + choice(19, "house, home", "off") + said(23, False, f'{vi("chưa", "red")} means not yet.') + button(28, 2, 13, "Continue", "H-Write"))
screen("H-Write", "Write the word", "today", lambda: head(5) + t(3, 2, 13, "Write it in Vietnamese", "small", color="pencil") + t(4, 2, 13, "not yet", "title", tag="h1") + lines(8, 2, 13) + hand(8, 2, 8, "chua") + at(9, 5, 1, 1, "", f"width:2px;background:{c('ink')};margin:2px 0 0 4px;height:20px", "span")
    + t(11, 2, 13, "Plain letters are enough. The accent comes next.", "small", color="pencil") + button(28, 2, 8, "Check", "H-Accent", "right") + t(29, 11, 5, link("I don't know", "H-Accent"), "small", extra="white-space:nowrap;"))
def tonebox(r, col, word, tone, label="", state=""):
    colr = {"off": "staff", "no": "red"}.get(state, "ink")
    h = 7 if label else 5
    return drawn(r, col, h, 6, "", colr) + hand(r+1, col, 6, word, "pencil" if state == "off" else "ink", extra="text-align:center;") + staff(r+4, col+2, tone, 1, 2, "staff" if state == "off" else "ink") + (t(r+5, col, 6, label, "small", color="pencil", extra="text-align:center;") if label else "") + at(r, col, h, 6, "", "border:0;background:none", "button", f'type="button" aria-label="{word}" data-ink="box" ')
screen("H-Accent", "Pick the accent", "today", lambda: head(5) + t(3, 2, 13, "Right letters. Which one is it?", "small", color="pencil") + t(4, 2, 13, "not yet", "title", tag="h1") + tonebox(8, 2, "chưa", "ngang") + tonebox(8, 9, "chùa", "huyen") + tonebox(14, 2, "chứa", "sac") + tonebox(14, 9, "chữa", "nga"))

# ---------- Exercises

screen("H-Gap", "Fill the gap", "today", lambda: head(3) + t(3, 2, 13, "I haven't eaten yet.", "ask", tag="h1") + flowing(7, "Con", ("", "gap"), "ăn cơm ạ.")
    + "".join(drawn(11, x, 3, 4) + hand(11, x, 4, w, extra="text-align:center;") + at(11, x, 3, 4, "", "border:0;background:none", "button", f'type="button" aria-label="{w}" data-ink="box" ') for x, w in [(2, "chưa"), (6, "rồi"), (10, "quá")]))
screen("H-Change", "Turn it around", "today", lambda: head(4) + t(3, 2, 13, "Make it negative.", "ask", tag="h1") + flowing(5, "Đây là cậu Minh.") + laid(8, 2, 13, ["Đây", "không"])
    + slip("phải", 58, 284, -2) + slip("là", 148, 296, 1.5) + slip("cậu", 214, 280, -1) + slip("Minh", 298, 292, 2) + slip("có", 84, 366, 1) + slip("cháu", 168, 360, -2)
    + tap(26, 2, "listen", "Hear it", "H-Change") + t(26, 4, 6, link("Hear it", "H-Change")) + t(26, 10, 5, link("Type it", "H-Change"), extra="text-align:right;") + button(28, 2, 13, "Check", "H-Fixed", "right"))
screen("H-Type", "Type a long sentence", "today", lambda: head(4) + t(3, 2, 13, "To someone you call bác", "small", color="pencil") + t(4, 2, 13, "This is not my husband. This is my older brother.", "ask", rows=4, tag="h1")
    + writing(9, 2, 13, ["Đây không phải là", "chồng của cháu. Đây", "là anh trai của cháu ạ."]) + t(18, 2, 13, "Accents don't count here. Try them anyway.", "small", color="pencil")
    + tap(26, 2, "listen", "Hear it", "H-Type") + t(26, 4, 6, link("Hear it", "H-Type")) + t(26, 9, 6, link("Use word slips", "H-Exercise"), extra="text-align:right;white-space:nowrap;") + button(28, 2, 13, "Check", "H-Fixed", "right"))
screen("H-Accents", "Right words, wrong accents", "today", lambda: head(4) + t(3, 2, 13, "Is this chú Hùng?", "ask", tag="h1") + icon(7, 0, "right") + flowing(6, "Đây có phải", ("la", "accents", "là", "la"), "chú") + flowing(8, "Hùng không", ("à?", "accents", "ạ?", "a?")) + done(10, 2, 13)
    + t(12, 2, 13, f'Look at the accents of {vi("là")} and {vi("ạ")}.') + tap(14, 2, "listen", "Listen", "H-Accents") + tap(14, 4, "slow", "Slowly", "H-Accents") + tap(14, 6, "record", "Record yourself", "H-Accents") + button(28, 2, 13, "Continue", "H-Who"))
screen("H-Missing", "A forgotten and a wrong word", "today", lambda: head(5, 1, 3) + t(3, 2, 13, "To someone you call bác", "small", color="pencil") + t(4, 2, 13, "This is not my husband.", "ask", tag="h1") + flowing(7, "Đây không", ("phải", "added"), "là", ("vợ", "struck")) + flowing(9, ("chồng", "added"), "cháu.")
    + icon(12, 0, "wrong", "red") + t(12, 2, 13, "Compare it with the right one.", color="red")
    + icon(15, 0, "right") + flowing(14, "Đây không phải là") + flowing(16, "chồng cháu.") + done(18, 2, 13) + tap(20, 2, "listen", "Listen", "H-Missing") + tap(20, 4, "slow", "Slowly", "H-Missing") + button(28, 2, 13, "Continue", "H-Who"))
screen("H-Spot", "Find the mistake: tap a word", "today", lambda: head(5) + t(3, 2, 13, "You greet your father.", "small", color="pencil") + t(4, 2, 13, "Tap the mistake", "ask", tag="h1") + t(6, 2, 13, "It should mean: Hello, Dad.") + laid(8, 2, 13, ["Cháu", "chào", "bố", "ạ."], False))
screen("H-Mistake", "Find the mistake: solved", "today", lambda: head(6, 3) + t(3, 2, 13, "Tap the mistake", "ask", tag="h1") + t(5, 2, 13, "It should mean: I haven't eaten yet.") + flowing(7, "Con ăn", ("chưa", "ring"), "cơm ạ.")
    + said(10, True, f'{vi("chưa")} belongs before the verb.') + icon(13, 0, "right") + flowing(12, SOLVED) + done(14, 2, 13)
    + tap(16, 2, "listen", "Listen", "H-Mistake") + tap(16, 4, "slow", "Slowly", "H-Mistake") + button(28, 2, 13, "Continue", "H-Who"))
screen("H-Who", "Listen: who is talking?", "today", lambda: head(7, 2, 5) + t(3, 2, 13, "Who is talking to whom?", "ask", tag="h1") + threeicons(6, (("Again", "listen"), ("Slowly", "slow")))
    + choice(10, "A child to their mother", "on") + choice(13, "A grandchild to their grandmother") + choice(16, "A mother to her child") + button(28, 2, 13, "Check", "H-Family", "right"))
def heard(r, text, en=""):
    """What someone else said, in print. Handwriting is for what the learner writes."""
    return t(r, 2, 13, text, weight=600, lang="vi") + (t(r+1, 2, 13, en, "small", color="pencil") if en else "")
def echo(r, here): return tap(r, 2, "listen", "Listen", here) + tap(r, 4, "slow", "Slowly", here) + tap(r, 6, "record", "Record yourself", here)
screen("H-Mean", "Listen: what does it mean?", "today", lambda: head(2) + t(3, 2, 13, "What does it mean?", "ask", tag="h1") + threeicons(6, (("Again", "listen"), ("Slowly", "slow")))
    + choice(10, "Would you like some more rice?") + choice(13, "Are you hungry?", "on") + choice(16, "Is this rice good?") + button(28, 2, 13, "Check", "H-Reply", "right"))
screen("H-Reply", "Listen: what do you answer?", "today", lambda: head(4) + t(3, 2, 13, "What do you answer?", "ask", tag="h1") + heard(5, "Cháu có em trai không?", "Do you have a younger brother?")
    + choice(8, "Em trai cháu ăn cơm rồi ạ.", "no") + choice(11, "Cháu có ba em trai ạ.", "ok") + choice(14, "Cháu không phải là em trai ạ.", "off") + t(16, 2, 13, "I have three younger brothers.", "small", color="pencil")
    + said(18, False, f'The answer needs {vi("có", "red")}.') + echo(20, "H-Reply") + button(28, 2, 13, "Continue", "H-Digits"))
screen("H-Digits", "Listen: which number is it?", "today", lambda: head(5, 4) + t(3, 2, 13, "Which number is it?", "ask", tag="h1") + flowing(5, ("52", "struck"))
    + icon(8, 0, "right") + flowing(7, "25") + done(9, 2, 13) + heard(11, "Năm nay cháu hai mươi lăm tuổi ạ.", "I’m 25 this year.") + echo(14, "H-Digits") + button(28, 2, 13, "Continue", "H-Talk"))
screen("H-Talk", "A conversation: your turn", "today", lambda: head(2) + say(3, "Mai", "Con gái em mấy tuổi rồi?") + t(6, 2, 13, "She is four.", "small", color="pencil") + t(7, 2, 13, "My daughter is four now.", "ask", tag="h1", rows=2) + laid(10, 2, 13, ["Con", "gái"])
    + slip("em", 58, 332, -2) + slip("bốn", 132, 344, 1.5) + slip("tuổi", 222, 328, -1) + slip("rồi", 304, 340, 2) + slip("chị", 84, 414, 1) + slip("người", 190, 408, -2)
    + tap(26, 2, "listen", "Hear it", "H-Talk") + t(26, 4, 6, link("Hear it", "H-Talk")) + t(26, 10, 5, link("Type it", "H-Talk"), extra="text-align:right;") + button(28, 2, 13, "Check", "H-Talked", "right"))
screen("H-Talked", "A conversation: all of it", "today", lambda: head(10) + t(3, 2, 13, "At the playground", "small", color="pencil") + t(4, 2, 13, "5 of 6 lines right", "ask", tag="h1")
    + "".join(say(6 + 4*i, a, b) + t(8 + 4*i, 2, 13, d, "small", color="pencil") for i, (a, b, d) in enumerate([("Mai", "Chào em! Em có mấy con?", "Hello! How many children do you have?"), ("You", "Em có một con gái.", "I have one daughter."), ("Mai", "Con gái em mấy tuổi rồi?", "How old is your daughter?"), ("You", "Con gái em bốn tuổi rồi.", "My daughter is four now.")]))
    + button(28, 2, 7, "Done", "H-Start", "right") + button(28, 10, 5, "Listen", "H-Talked", "listen", "second"))
screen("H-ToneQuiz", "Which word do you hear?", "repeat", lambda: head(4) + t(3, 2, 13, "Which word do you hear?", "ask", tag="h1") + threeicons(6, (("Again", "listen"), ("Slowly", "slow"))) + tonebox(10, 2, "bố", "sac", "father") + tonebox(10, 9, "bồ", "huyen", "lover") + tonebox(18, 2, "bổ", "hoi", "nutritious") + tonebox(18, 9, "bộ", "nang", "set"))

# ---------- Family, reading, results, settings

def person(r, col, w, word, who, hot=False, you=False):
    return drawn(r, col, 2, w, "", "ink", you, "pink" if hot else None) + t(r, col, w, "You" if you else word, "head", rows=1, color="flagink" if hot else "text" if you else "ink", lang="" if you else "vi", extra="text-align:center;") + t(r+1, col, w, who, "small", color="flag" if hot else "pencil", extra="text-align:center;white-space:nowrap;")
screen("H-Family", "Family tree", "search", lambda: tap(1, 2, "back", "Back", "H-WordsIndex") + t(1, 4, 9, "Look up", "small", color="pencil") + t(2, 2, 13, "Family", "title", tag="h1") + person(5, 2, 6, "ông", "grandfather") + person(5, 9, 6, "bà", "grandmother")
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
screen("H-Aloud", "Read aloud", "today", lambda: tap(1, 2, "back", "Back", "H-Read") + t(1, 4, 9, "Family dinner", "small", color="pencil") + t(2, 2, 13, "You are Tom", "title", tag="h1") + t(5, 2, 13, "Listen, say it, compare.")
    + aloud(7, "Con chào bố mẹ ạ!", "Hello, Mum and Dad!", None, True) + aloud(12, "Cháu chào cậu Minh ạ!", "Hello, uncle Minh!", 3) + aloud(17, "Con mời bố mẹ ăn cơm ạ.", "Please enjoy the meal, Mum and Dad.") + aloud(22, "Món này ngon quá!", "This dish is so good!") + t(26, 2, 13, "Your recordings stay on this device.", "small", color="pencil") + button(28, 2, 13, "Done", "H-Read", "right"))
def stamp(r, note):
    """The one big moment. Only for a passed test."""
    return at(r, 8, 4, 7, f'<svg viewBox="0 0 168 100" width="168" height="100" role="img" aria-label="Đạt" style="display:block;overflow:visible;transform:rotate(-8deg);color:{c("ink")}"><g fill="none" stroke="currentColor"><rect x="4" y="4" width="160" height="92" rx="12" stroke-width="5"/><rect x="12" y="12" width="144" height="76" rx="7" stroke-width="1.6"/></g><g fill="currentColor" text-anchor="middle" style="{LEX};font-weight:600"><text x="86" y="54" font-size="38" letter-spacing="4">ĐẠT</text><text x="84" y="80" font-size="8.5" letter-spacing="1">{note}</text></g></svg>', "pointer-events:none")
def resrow(r, ok, text, en): return icon(r, 0, "right" if ok else "wrong", "ink" if ok else "red") + t(r, 2, 11, text, weight=500, lang="vi", extra="white-space:nowrap;") + t(r+1, 2, 11, en, "small", color="pencil") + tap(r, 14, "listen", "Listen", "H-Result")
screen("H-Result", "Test result", "today", lambda: t(1, 2, 13, "Test: Meeting the family", "small", color="pencil") + t(2, 2, 10, "6 of 7", "display", tag="h1", extra="white-space:nowrap;") + rule(5, 2, 9, "ink", True) + stamp(5, "CHAPTER 1 · 29/12/2026").replace("grid-area:6/9/","margin-top:6px;grid-area:6/9/") + t(10, 2, 13, "It works in sentences you had never seen.")
    + "".join(resrow(13 + 2*i, k, a, b) for i, (k, a, b) in enumerate([(1, "Cháu chào dì ạ.", "Hello."), (1, "Em tên là gì?", "What is your name?"), (0, "Cháu khỏe ạ, còn cô?", "I'm well, and you?"), (1, "Đây là mẹ cháu ạ.", "This is my mother."), (1, "Con không khỏe ạ.", "I'm not well."), (1, "Anh có khỏe không ạ?", "How are you?"), (1, "Dì có khỏe không ạ?", "How are you?")]))
    + button(29, 2, 8, "Back to your path", "H-Start") + button(29, 11, 4, "Again", "H-Exercise", "", "second"))
def check(r, col, w, text, on, name=""):
    return drawn(r, col, 1, 1) + (icon(r, col, "right") if on else "") + t(r, col+1, w-1, text, extra="padding-left:8px;white-space:nowrap;") + at(r, col, 1, w, "", "border:0;background:none;z-index:1", "button", f'type="button" role="checkbox" aria-checked="{"true" if on else "false"}" aria-label="{name}{text}" data-ink="box" ')
screen("H-Settings", "Settings", "settings", lambda: t(1, 2, 13, "Settings", "title", tag="h1")
    + t(5, 2, 13, "Speech", "head", tag="h2") + rule(6, 2, 13) + check(7, 2, 4, "Slow", False, "Speech: ") + check(7, 6, 4, "Calm", True, "Speech: ") + check(7, 10, 4, "Natural", False, "Speech: ")
    + t(10, 2, 13, "Sounds", "head", tag="h2") + rule(11, 2, 13) + check(12, 2, 8, "Pen and paper", True)
    + t(15, 2, 13, "Paper", "head", tag="h2") + rule(16, 2, 13) + check(17, 2, 4, "Auto", True, "Paper: ") + check(17, 6, 4, "White", False, "Paper: ") + check(17, 10, 4, "Dark", False, "Paper: ")
    + t(20, 2, 13, "Your progress", "head", tag="h2") + rule(21, 2, 13) + t(21, 2, 13, "Stored on this device only.", "small", color="pencil")
    + at(23, 2, 2, 13, "", "z-index:1", "a", 'href="H-Sync.dc.html" aria-label="Sync: Off" data-ink="box" ') + t(23, 2, 11, "Sync", "head") + t(24, 2, 11, "Off", "small", color="pencil") + icon(23, 14, "next")
    + button(26, 2, 6, "Save a file", "", "", "second") + button(26, 9, 6, "Load a file", "", "", "second"))

def code(r, digits, writing=False, col=2):
    """The sync code: four groups of five, one digit per box. A group that is not full yet is dashed, the next box is blue."""
    out = ""
    for g in range(4):
        y, x, part = r + 2*(g // 2), col + 6*(g % 2), digits[5*g:5*g + 5]
        if writing and 5*g <= len(digits) < 5*g + 5:
            out += at(y, x + len(part), 1, 1, "", f'margin:4px {3 if len(part) == 4 else 1}px 3px {2 if part else 4}px;border-radius:1px;background:{c("blue")}', "span", 'aria-hidden="true" ')
        out += drawn(y, x, 1, 5, "", "ink", len(part) < 5) + "".join(t(y, x + i, 1, d, "head", extra="text-align:center;") for i, d in enumerate(part))
    return out
CODE = "38204719566031824597"
def syncpage(back, title): return tap(1, 2, "back", "Back", "H-Settings") + t(1, 4, 9, back, "small", color="pencil") + t(2, 2, 13, title, "title", tag="h1")
screen("H-Sync", "Sync: off", "settings", lambda: syncpage("Settings", "Sync") + t(5, 2, 13, "The same progress on your phone and your computer. No account, just a code.", rows=2)
    + button(8, 2, 6, "Make a code", "H-SyncOn") + button(8, 9, 6, "I have a code", "H-SyncEnter", "", "second")
    + t(11, 2, 13, "Your progress is then also kept on the server of this app, without your name. After a year without use it is deleted there.", "small", color="pencil", rows=3))
def enter(r, digits):
    return (t(r, 2, 13, "You find it on your other device: Settings, then Sync.", rows=2) + code(r + 3, digits, True)
        + t(r + 7, 2, 13, "Nothing gets lost. What you learned on either device counts on both.", "small", color="pencil", rows=2) + button(r + 10, 2, 13, "Connect", "H-SyncOn" if len(digits) == 20 else "", "", "main" if len(digits) == 20 else "off"))
screen("H-SyncEnter", "Sync: enter the code", "settings", lambda: syncpage("Sync", "Enter the code") + enter(5, CODE[:8]))
screen("H-SyncWrong", "Sync: unknown code", "settings", lambda: syncpage("Sync", "Enter the code") + glued(52, 116, 306, "Nothing is kept under this code. Compare it digit by digit.", .4, "card", "", True) + enter(9, CODE[:18] + "79"))
def syncon():
    return (syncpage("Settings", "Sync") + icon(5, 0, "right") + t(5, 2, 13, "Up to date, today at 14:32")
        + t(8, 2, 13, "Your code", "head", tag="h2") + rule(9, 2, 13) + code(10, CODE) + t(14, 2, 13, "Enter it on your other device: Settings, Sync, “I have a code”.", rows=2) + button(17, 2, 6, "Copy it", "", "", "second")
        + t(20, 2, 13, "Anyone with this code can see and change your progress.", "small", color="pencil", rows=2)
        + t(24, 2, 13, "End it", "head", tag="h2") + rule(25, 2, 13) + icon(26, 2, "stop") + t(26, 4, 11, link("Stop on this device", "H-Sync")) + icon(28, 2, "close") + t(28, 4, 11, link("Delete from the server", "H-SyncDelete")))
screen("H-SyncOn", "Sync: on", "settings", syncon)
screen("H-SyncDelete", "Sync: a question before deleting", "settings", lambda: syncon() + at(0, 0, 32, 17, "", f'background:{c("cover")};opacity:.55;z-index:2', "div", 'aria-hidden="true" ')
    + dialog(36, 250, "Delete from the server?", "Sync ends on all your devices. Each one keeps the progress it has.", "Keep it", "Delete"))
def confirm():
    return (start() + at(0, 0, 32, 17, "", f'background:{c("cover")};opacity:.55;z-index:2', "div", 'aria-hidden="true" ')
        + dialog(36, 250, "Start over?", "This deletes all progress on this device. It cannot be undone.", "Keep it", "Delete"))
screen("H-Confirm", "A question before deleting", "settings", confirm)
