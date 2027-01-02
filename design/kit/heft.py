"""The exercise book kit. Every position and size is given in boxes (24 px).

Screens are in screens.py, rule sheets in sheets.py. build.py draws everything.
"""
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
BOARDS = ROOT / "boards"        # to look at in a browser
CANVAS = ROOT / ".canvas"       # source files for the shared design canvas
FONTS = "https://fonts.googleapis.com/css2?family=Lexend:wght@400;500;600&family=Playwrite+DE+Grund:wght@100..400&display=swap"

def write(name, title, w, h, body, folder, lang="en"):
    """Saves a board twice: for the browser and for the canvas."""
    link = f'<link rel="stylesheet" href="{FONTS.replace("&", "&amp;")}">'
    base = "body{margin:0}\nbutton{font:inherit;cursor:pointer}\na{color:#43248A}a:hover{color:#2B1B5E}"
    size = f'data-props=\'{{"$preview":{{"width":{w},"height":{h}}}}}\''
    clean = re.sub(r' data-ink="[^"]*"', "", body)
    CANVAS.mkdir(exist_ok=True)
    (CANVAS / f"{name}.dc.html").write_text(f"""<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
{link}
<style>
{base}
</style>
</helmet>
{clean}
</x-dc>
<script type="text/x-dc" data-dc-script {size}>
class Component extends DCLogic {{
renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
""", "utf-8")
    out = BOARDS / folder
    out.mkdir(parents=True, exist_ok=True)
    (out / f"{name}.html").write_text(f'<!doctype html><html lang="{lang}"><meta charset="utf-8"><title>{title}</title>{link}<style>{base}</style><body>{body.replace(".dc.html", ".html")}</body></html>', "utf-8")

K = 24
LIGHT = dict(paper="#FEFEFF", grid="#DDE2F3", sub="#EDF0F9", ink="#43248A", text="#1E1742", pencil="#655F80", red="#C4212E", margin="#F0A9AE", staff="#B9B1DB", cover="#2B1B5E", coverprint="#3F2D7C", on="#FFFFFF", box="#FFFFFF",
             yellow="#FFE55C", pink="#FFB8D0", blue="#AEDCFF", green="#BDEFA6", grey="#E4E2EE", note="#FFF3A8", shadow="0 1px 2px rgba(30,23,66,.22),0 6px 14px rgba(30,23,66,.12)", tab="#1E1742", flag="#1E1742", flagink="#43248A", label="#FFFFFF", card="#FFFFFF", cardtext="#1E1742", cardink="#43248A", onnote="#1E1742", btn="#43248A", btnon="#FFFFFF", hlfit="0 62%/100% 66%")
def mix(a, b, k):
    A, B = ([int(x[i:i+2], 16) for i in (1, 3, 5)] for x in (a, b))
    return "#" + "".join(f"{round(p + (q - p) * k):02X}" for p, q in zip(A, B))
def dark(paper, grid=.085, ink="#C8BBFF", btn="#6B4FD3", btnon="#FFFFFF", fresh=True):
    """Black paper and gel pens. Everything follows from the paper colour."""
    m = dict(yellow="#F5DC5A", pink="#F3A9C3", blue="#9FCFF3", green="#ABDD94", grey="#C9C6D6", flag="#1E1742", flagink="#43248A") if fresh else dict(yellow="#655A22", pink="#6E3B51", blue="#2F5573", green="#40602F", grey=mix(paper, "#FFFFFF", .16), flag="#F3F1F7", flagink="#F3F1F7")
    return dict(paper=paper, grid=mix(paper, "#FFFFFF", grid), sub=mix(paper, "#FFFFFF", grid*.55), staff=mix(paper, "#FFFFFF", .3), margin=mix(paper, "#FF6B78", .42), pencil=mix(paper, "#FFFFFF", .6), cover=mix(paper, "#000000", .45), coverprint=paper,
                ink=ink, text="#F3F1F7", red="#FF8A80", on="#1E1742", box=paper, note="#F4E48C", label="#ECE9F4", card=mix(paper, ink, .2), cardtext="#F3F1F7", cardink=ink, onnote="#1E1742", tab="#F3F1F7", btn=btn, btnon=btnon, hlfit="0 60%/100% 96%", shadow="0 2px 10px rgba(0,0,0,.5)", **m)
DARK = dark("#1E2130")
C = dict(LIGHT)
def theme(d): C.clear(); C.update(d)
def c(name): return C.get(name, name)

LEX = "font-family:'Lexend','Verdana',sans-serif"
# Half a box between two words: 12 px at 23 px, where the space of the font is 0.3em.
HANDF = "font-family:'Playwrite DE Grund','Lexend',cursive;font-weight:300;word-spacing:.2217em"
# size, rows, weight, shift down so that the baseline sits on the lower line
STYLES = {
    "display": (68, 3, 600, LEX), "title": (34, 2, 600, LEX), "ask": (24, 2, 600, LEX), "head": (18, 1, 600, LEX), "text": (16, 1, 400, LEX), "small": (13, 1, 400, LEX),
    "hand": (23, 2, 300, HANDF), "handL": (46, 4, 300, HANDF),
}
def sit(style):
    size, rows, _, fam = STYLES[style]; L = rows * K
    base = L / 2 + (0.375 if fam is LEX else 0.4545) * size
    # Print floats 4 px above the line so the grid never strikes through it. Handwriting sits on the line.
    return L - base - (4 if fam is LEX else 0)
def page(cols, rows, inner, extra="", margin=True):
    """Ruled paper with a box grid on top. Children say where they sit in boxes."""
    red = f'<div aria-hidden="true" style="position:absolute;left:{K}px;top:0;bottom:0;width:2px;background:{c("margin")}"></div>' if margin else ""
    return f'<div data-ink="page" style="position:relative;display:grid;grid-template-columns:repeat({cols},{K}px);grid-template-rows:repeat({rows},{K}px);background-color:{c("paper")};background-image:linear-gradient({c("grid")} 1px,transparent 1px),linear-gradient(90deg,{c("grid")} 1px,transparent 1px);background-size:{K}px {K}px;color:{c("text")};{LEX};{extra}">{red}{inner}</div>'
def at(r, col, h, w, inner="", style="", tag="div", attrs=""):
    """r and col count from 0."""
    return f'<{tag} {attrs}style="grid-area:{r+1}/{col+1}/span {h}/span {w};min-width:0;{style}">{inner}</{tag}>'
def t(r, col, w, text, style="text", rows=None, color="text", tag="p", extra="", lang="", weight=None):
    size, lines, wt, fam = STYLES[style]
    la = 'lang="vi" ' if lang == "vi" or fam is HANDF else ""
    return at(r, col, rows or lines, w, text, f"margin:0;position:relative;top:{sit(style):.2f}px;{fam};font-weight:{weight or wt};font-size:{size}px;line-height:{lines*K}px;color:{c(color)};{extra}", tag, f'{la}data-ink="{style}" ')
def score(good, of):
    """Only the numbers are big, so "10 von 10" fits on the smallest phone."""
    return f'{good}<small style="font-size:34px;line-height:0"> of </small>{of}'
def hand(r, col, w, text, color="ink", big=False, extra=""): return t(r, col, w, text, "handL" if big else "hand", None, color, "p", "white-space:nowrap;" + extra)
def vi(text, color="ink"): return f'<b lang="vi" style="font-weight:600;color:{c(color)}">{text}</b>'
def hl(text, color="yellow", lang=""):
    """Marker: one row high, a little longer than the words."""
    la = ' lang="vi"' if lang else ""
    return f'<span{la} style="color:{c("flag")};background:linear-gradient({c(color)},{c(color)}) no-repeat {c("hlfit")};padding:0 5px;margin:0 -5px;border-radius:3px;box-decoration-break:clone;-webkit-box-decoration-break:clone">{text}</span>'
def link(text, href, extra=""): return f'<a href="{href}.dc.html" style="color:{c("ink")};font-weight:500;text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:4px;{extra}">{text}</a>'

ICONS = {
    "today": "M9 4H19V20H5V4M9 4V20M12.5 9H15.5",
    "words": "M7.5 6.5V3.5H21V17H18M6 6.5H17.5V21H3V9M12.8 13V18M12.8 15.5A2.5 2.5 0 1 1 7.8 15.5A2.5 2.5 0 1 1 12.8 15.5M8 9.6C8.8 11 11.2 11 12 9.6",
    "grammar": "M3 13H9V20H3V15M15 13H21V20H15V15M6 9C8 3.500 16 3.500 18 9M18 9L14.500 8M18 9L19 5.500",
    "tones": "M3 20H21M3 4H12M3 13C6 18.500 9.500 17.500 12.500 13S17 6.500 21 6",
    "reading": "M12 7C9.500 5 6 4.800 3 5.500V18.500C6 17.800 9.500 18 12 20C14.500 18 18 17.800 21 18.500V5.500C18.500 5 16 5.200 14.500 5.800M12 7V20",
    "talk": "M9 5H20V15.500H12L7.500 19.500V15.500H4V5H6M8 9H16M8 12H13",
    "fix": "M5 19L6 14.500L15.500 5L19 8.500L9.500 18L5 19M13 7.500L16.500 11",
    "settings": "M3 7H12M17 7H21M3 17H7M12 17H21M14.500 4.500V9.500M9.500 14.500V19.500",
    "search": "M15.500 15.500L20 20M17 10.500A6.500 6.500 0 1 1 13 4.500",
    "listen": "M4 9.500V14.500H7.500L12.500 19V5L7.500 9.500H6M16 9C17.300 10.800 17.300 13.200 16 15M19 6.500C21.300 9.800 21.300 14.200 19 17.500",
    "slow": "M2 13a6 6 0 1 0 12 0 4 4 0 1 0-8 0 2 2 0 0 0 4 0M18 13A8 8 0 1 1 2 13A8 8 0 1 1 18 13M2 21h12c4.4 0 8-3.6 8-8V7a2 2 0 1 0-4 0v6M18 3l1.1 2.2M22 3l-1.1 2.2",  # "snail" from Lucide, ISC, see public/licenses.txt
    "record": "M9 11V6.500A3 3 0 0 1 15 6.500V11A3 3 0 0 1 10 13.200M5.500 11.500A6.500 6.500 0 0 0 18.500 11.500M12 18V21",
    "repeat": "M20.5 12A8.5 8.5 0 1 1 17.42 5.45L20.5 8M20.5 3.5V8H16",
    "mix": "M3 7H7C12 7 12 17 17 17H21M3 17H7C8.500 17 9.500 16.200 10.300 15M13.700 9C14.500 7.800 15.500 7 17 7H21M18.500 4.500L21 7L18.500 9.500M18.500 14.500L21 17L18.500 19.500",
    "back": "M14.500 5L7.500 12L14.500 19", "next": "M9.500 5L16.500 12L9.500 19", "close": "M5.500 5.500L18.500 18.500M18.500 5.500L5.500 18.500",
    "right": "M4 13L9.500 18.500L20 5.500", "wrong": "M5.500 5.500L18.500 18.500M18 6L6 18",
    "clip": "M8 8V16.500A4 4 0 0 0 16 16.500V7A2.700 2.700 0 0 0 10.600 7V15.500A1.300 1.300 0 0 0 13.300 15.500V9",
    "slips": "M5 4.500H14V10.500H3V4.500M12 13.500H21V19.500H10V13.500", "keys": "M5 6.500H21V17.500H3V6.500M7 10.500H7.01M10.300 10.500H10.310M13.700 10.500H13.710M17 10.500H17.010M8 14H16",
    "add": "M12 5V19M5 12H19", "stop": "M8 6H18V18H6V8", "family": "M12 4.500V9M6 20V15H18V20M12 9V15M9.500 4.500H14.500",
}
ICONS = {k: v.replace(".500", ".5").replace(".800", ".8").replace(".200", ".2").replace(".300", ".3").replace(".700", ".7").replace(".600", ".6") for k, v in ICONS.items()}
def svg(name, size=24, color="ink", w=2):
    return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="{c(color)}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" style="display:block;flex:none"><path d="{ICONS[name]}"/></svg>'
def icon(r, col, name, color="ink"): return at(r, col, 1, 1, svg(name, 24, color), "", "span", 'data-ink="box" ')
def swipe(r, col, w, color):
    """Marker stroke behind an icon or a number."""
    return at(r, col, 1, w, f'<svg aria-hidden="true" width="{w*K}" height="24" viewBox="0 0 {w*K} 24" preserveAspectRatio="none" style="display:block"><path d="M1 6C{w*8} 3 {w*16} 5 {w*K-1} 3L{w*K} 20C{w*15} 21 {w*7} 20 0 22Z" fill="{c(color)}"/></svg>', "")

def button(r, col, w, text, href="", ic="", kind="main", h=2):
    look = {"main": f"background:{c('btn')};color:{c('btnon')};border:0", "second": f"background:{c('box')};color:{c('ink')};border:2px solid {c('ink')};width:calc(100% + 1px);height:calc(100% + 1px)",
            "off": f"background:{c('grid')};color:{c('pencil')};border:0", "press": f"background:{c('cover')};color:#fff;border:0;transform:translateY(2px)", "focus": f"background:{c('btn')};color:{c('btnon')};border:0;outline:2px solid {c('ink')};outline-offset:3px"}[kind]
    col_i = "#fff" if kind == "press" else {"main": "btnon", "focus": "btnon", "second": "ink", "off": "pencil"}[kind]
    body = (svg(ic, 24, col_i) if ic else "") + text
    st = f"display:flex;align-items:center;justify-content:center;gap:10px;box-sizing:border-box;border-radius:4px;{LEX};font-weight:500;font-size:16px;line-height:24px;text-decoration:none;padding:0 12px;{look}"
    if href: return at(r, col, h, w, body, st, "a", f'href="{href}.dc.html" data-ink="box" ')
    return at(r, col, h, w, body, st, "button", 'type="button" data-ink="box" ')
def iconbutton(r, col, name, label, href=""):
    st = f"display:grid;place-items:center;box-sizing:border-box;padding:0;border:0;background:none"
    if href: return at(r, col, 2, 2, svg(name), st, "a", f'href="{href}.dc.html" aria-label="{label}" data-ink="box" ')
    return at(r, col, 2, 2, svg(name), st, "button", f'type="button" aria-label="{label}" data-ink="box" ')
def drawn(r, col, h, w, inner="", color="ink", dash=False, fill=None, extra=""):
    """A box drawn with the pen: its edges lie on the grid lines."""
    return at(r, col, h, w, inner, f"box-sizing:border-box;width:calc(100% + 1px);height:calc(100% + 1px);border:2px {'dashed' if dash else 'solid'} {c(color)};border-radius:3px;{'background:'+c(fill) if fill else ''};{extra}", "div", 'data-ink="box" ')
def rule(r, col, w, color="ink", double=False):
    b = f"border-top:2px solid {c(color)};" + (f"border-bottom:2px solid {c(color)};height:6px" if double else "height:0")
    return at(r, col, 1, w, "", b + ";box-sizing:border-box", "div", 'aria-hidden="true" ')
def done(r, col, w):
    """Finished and right: two lines under the sentence, half a box down so they never touch a dot below a letter."""
    return at(r, col, 1, w, "", f"margin-top:11px;height:6px;box-sizing:border-box;border:solid {c('ink')};border-width:2px 0", "div", 'aria-hidden="true" ')
def laid(r, col, w, words, line=True):
    """Slips lying in the sentence. What can be tapped or moved is a slip, what is finished is handwriting."""
    s = "".join(f'<button type="button" lang="vi" style="height:40px;margin:7px 0 1px;padding:0 11px;border:0;border-radius:2px;background:{c("card")};color:{c("cardink")};box-shadow:{c("shadow")};transform:rotate({(-.8, .8)[i % 2]}deg);{LEX};font-weight:500;font-size:18px">{x}</button>' for i, x in enumerate(words))
    under = f"background:linear-gradient(to top,{c('ink')} 1.5px,transparent 1.5px)" if line else ""
    return at(r, col, 2, w, f'<div style="display:flex;gap:7px;height:48px">{s}</div>', under)
def marks(r, col, s, n=5):
    """Results: one box each."""
    out = ""
    for i, ch in enumerate(s.ljust(n, "-")):
        if ch != "-": out += icon(r, col + i, "right" if ch == "1" else "wrong", "ink" if ch == "1" else "red")
    return out
def boxes(r, col, n, done, color="ink", wrong=()):
    """Progress: coloured-in boxes, in red where the first answer was wrong. A little paper stays free around the colour."""
    return "".join(at(r, col + i, 1, 1, "", f"margin:4px {3 if i == n - 1 else 1}px 3px {2 if i else 4}px;border-radius:1px;background:{c("red" if i in wrong else color)}" if i < done else "", "span", 'aria-hidden="true" ') for i in range(n)) + at(r, col, 1, n, "", f"box-sizing:border-box;width:calc(100% + 1px);height:calc(100% + 1px);border:2px solid {c('ink')};border-radius:3px", "div", f'role="img" aria-label="{done} of {n}" data-ink="box" ')
CURVE = {"ngang": "M4 26H92", "huyen": "M4 40C34 44 64 54 92 66", "sac": "M4 44C34 44 66 30 92 8", "hoi": "M4 38C20 74 42 74 58 66S82 54 92 52", "nga": "M4 42C16 40 28 44 38 50M52 34C66 26 80 16 92 6", "nang": "M4 40C22 44 36 56 42 74"}
def staff(r, col, tone, h=2, w=2, color="ink"):
    """The tone on the lines: four lines, low to high, like notes."""
    H, Wd = h * K, w * K
    ls = "".join(f'<path d="M0 {i*H/4+.5:.1f}H{Wd}" stroke="{c("staff")}" stroke-width="1.5"/>' for i in range(1, 5))
    return at(r, col, h, w, f'<svg aria-hidden="true" width="{Wd}" height="{H}" viewBox="0 0 {Wd} {H}" fill="none" style="display:block">{ls}<path d="{CURVE[tone]}" transform="scale({Wd/96:.3f} {H/80:.3f})" stroke="{c(color)}" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"/></svg>', "")
def above(text, hook=True, arc=""):
    """Red pen: the right word stands in the free row above the line. Nothing that was written has to move for it."""
    y = -K - sit("hand") + sit("head")
    v = f'<svg aria-hidden="true" width="12" height="9" viewBox="0 0 12 9" fill="none" stroke="{c("red")}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="position:absolute;left:-12px;top:{-sit("hand") + 2:.1f}px;overflow:visible"><path d="M1 .5C3 3 5 6 6 8.500C7 6 9 3 11 .5"/></svg>' if hook else ""
    return f'<span style="position:relative;display:inline-block;width:0;height:48px;vertical-align:bottom">{v}{arc}<span lang="vi" style="position:absolute;left:-6px;top:{y:.1f}px;transform:translateX(-50%);white-space:nowrap;{LEX};font-weight:600;font-size:18px;line-height:24px;color:{c("red")}">{text}</span></span>'
def struck(text, over=""):
    line = f'<svg aria-hidden="true" viewBox="0 0 100 10" preserveAspectRatio="none" fill="none" stroke="{c("red")}" stroke-width="2.5" stroke-linecap="round" style="position:absolute;left:-3px;top:18.4px;width:calc(100% + 6px);height:9.6px;overflow:visible"><path vector-effect="non-scaling-stroke" d="M0 6C30 1 60 9 100 3"/></svg>'
    return f'<span style="position:relative;display:inline-block;height:48px;vertical-align:bottom;color:{c("pencil")}">{text}{line}{over}</span>'
def lines(r, col, w, rows=2):
    """Writing line with the four fine school lines. Only where Vietnamese is written. Pale, so a dot below a letter stays readable on it."""
    H = rows * K; g = "".join(f'<path d="M0 {y+.5}H{w*K}" stroke="{c("grid")}"/>' for y in range(6, H, 6) if y % 24)
    return at(r, col, rows, w, f'<svg aria-hidden="true" width="{w*K}" height="{H}" viewBox="0 0 {w*K} {H}" style="display:block">{g}<path d="M0 {H-1}H{w*K}" stroke="{c("staff")}" stroke-width="2"/></svg>', "")
def writing(r, col, w, texts):
    """Several writing lines: each two high, one free box between them, so a g never touches the accent below."""
    return "".join(lines(r + 3*i, col, w) + hand(r + 3*i, col, w, x) for i, x in enumerate(texts))
def glued(x, y, w, inner, turn=0, bg="note", extra="", tape=False):
    """Stuck in: own paper, own shadow, free position in px."""
    tp = f'<span aria-hidden="true" style="position:absolute;left:50%;top:-10px;width:64px;height:20px;margin-left:-32px;background:rgba(214,206,238,.72)"></span>' if tape else ""
    return f'<div style="position:absolute;left:{x}px;top:{y}px;width:{w}px;box-sizing:border-box;padding:14px 16px;background:{c(bg)};color:{c("cardtext") if bg == "card" else LIGHT["text"]};box-shadow:{c("shadow")};transform:rotate({turn}deg);{LEX};font-size:15px;line-height:22px;{extra}">{tp}{inner}</div>'
def notebutton(text, href, ic=""):
    """The button on a yellow note: dark print colour, lettering in the colour of the note. Violet looks muddy there."""
    return f'<a href="{href}.dc.html" style="display:inline-flex;align-items:center;gap:10px;min-height:48px;box-sizing:border-box;padding:0 18px;border-radius:4px;background:{c("onnote")};color:{c("yellow")};font-weight:500;font-size:16px;line-height:24px;text-decoration:none">{svg(ic, 24, "yellow") if ic else ""}{text}</a>'
def dialog(x, y, title, text, keep, drop, tag="h2"):
    """A question before something that cannot be undone."""
    b = "min-height:48px;box-sizing:border-box;padding:0 18px;border-radius:4px;font-size:16px;font-weight:500"
    return f'<div role="dialog" aria-label="{title}" style="position:absolute;left:{x}px;top:{y}px;width:318px;box-sizing:border-box;z-index:3;padding:24px 24px 20px;background:{c("card")};color:{c("cardtext")};box-shadow:{c("shadow")};transform:rotate(-.8deg);{LEX}"><{tag} style="margin:0 0 8px;font-size:24px;line-height:32px;font-weight:600">{title}</{tag}><p style="margin:0 0 20px;font-size:16px;line-height:24px">{text}</p><div style="display:flex;gap:12px"><button type="button" style="{b};border:0;background:{c("btn")};color:{c("btnon")}">{keep}</button><button type="button" style="{b};border:2px solid {c("cardink")};background:none;color:{c("cardink")}">{drop}</button></div></div>'
def slip(text, x, y, turn=0, color=None): return f'<button type="button" lang="vi" style="position:absolute;left:{x}px;top:{y}px;min-height:48px;padding:0 14px;border:0;border-radius:2px;background:{c("card")};color:{c("cardink")};box-shadow:{c("shadow")};transform:rotate({turn}deg);{LEX};font-weight:500;font-size:18px">{text}</button>'
LABEL = lambda x, y, w=212, turn=-1.5: f'<div style="position:absolute;left:{x}px;top:{y}px;width:{w}px;height:84px;box-sizing:border-box;background:{c("label")};border:2px solid {LIGHT["ink"]};outline:1px solid {LIGHT["ink"]};outline-offset:-7px;border-radius:12px;box-shadow:{c("shadow")};transform:rotate({turn}deg);display:grid;place-items:center"><span lang="vi" style="{HANDF};font-size:29px;line-height:60px;color:{LIGHT["ink"]}">Tiếng Việt</span></div>'

NAV = [("today", "Learn", "H-Start", "yellow"), ("repeat", "Practise", "H-Practise", "blue"), ("search", "Look up", "H-LookUp", "green")]
# On a phone the settings are the fourth tab. Grey, because they belong to no area.
PHONE = NAV + [("settings", "Settings", "H-Settings", "grey")]
# The print of the cover, half as large. As a file, because it is on every phone board.
BARPRINT = lambda: f'<div aria-hidden="true" style="position:absolute;inset:0;background:{c("coverprint")};-webkit-mask:{BARMASK};mask:{BARMASK}"></div>'
BARMASK = "url(../../../src/cover.svg) calc(50% + 8px) calc(100% + 6.4px)/240px 216px"
def bottomnav(active):
    out = ""
    for ic, name, href, col in PHONE:
        on = ic == active
        out += f'<a href="{href}.dc.html"{" aria-current=page".replace("page", chr(34)+"page"+chr(34)) if on else ""} style="position:relative;width:70px;height:{68 if on else 58}px;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;border-radius:0 0 10px 10px;background:{c("paper") if on else c(col)};color:{c("tab" if on else "flag")};{LEX};font-size:12px;line-height:16px;font-weight:{600 if on else 400};text-decoration:none">{svg(ic, 24, "tab" if on else "flag")}{name}</a>'
    return f'<nav aria-label="Main" style="position:absolute;left:0;right:0;bottom:0;height:76px;display:flex;justify-content:center;gap:4px;background:{c("cover")}">{BARPRINT()}{out}</nav>'
def phone(active, inner):
    return f'<div style="position:relative;width:390px;height:844px;overflow:hidden;background:{c("cover")}">{page(16, 32, inner, "width:390px;height:768px;overflow:hidden")}{bottomnav(active)}</div>'
