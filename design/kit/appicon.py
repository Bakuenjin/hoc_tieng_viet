"""The icon of the app: an ê whose roof is a nón lá, on the printed cover. Rules: sheet 14.

build.py writes public/icon.svg. The pictures for phones are made from it on the dev server with design/kit/appicon.html.
"""
import coverprint
from heft import LIGHT

COVER, YELLOW = LIGHT["cover"], LIGHT["yellow"]
# Lighter than in the app, or nobody would see the print at the size of a home screen.
PRINT, RIBS = "#5541A3", "#E8C22E"
PEN = 3.8
# The same motifs as on the cover: middle, size, turn. They stand around the letter, so that it cuts none of them. Some run over the edge.
MOTIFS = [("phở", 78, 74, 1.45, -8), ("thuyền", 404, 74, 1.55, 6), ("hoa sen", 62, 232, 1.45, -6), ("hoa đào", 470, 236, 1.3, 10), ("đèn lồng", 60, 386, 1.45, -8), ("tre", 486, 352, 1.35, 8), ("xe máy", 142, 498, 1.35, -5), ("trống đồng", 428, 492, 1.35, 0), ("sao", 196, 40, .9, 12)]
TONES = [("sắc", 112, 154, 1.5, -8), ("huyền", 500, 138, 1.5, 8), ("hỏi", 326, 26, 1.4, 0), ("ngã", 18, 310, 1.4, 10), ("nặng", 448, 412, 1.4, -6), ("sắc", 286, 500, 1.4, 6)]

def put(path, x, y, k, turn, pen, middle=""): return f'<path transform="translate({x} {y}) rotate({turn}) scale({k}){middle}" d="{path}" stroke-width="{pen/k:.2f}"/>'
def letter():
    """One stroke with a round pen, like the handwriting in the app."""
    return '<path d="M150 358C240 358 352 332 352 266C352 224 316 204 268 204C188 204 142 270 142 346C142 424 194 466 262 466C314 466 354 446 388 408" fill="none" stroke="#fff" stroke-width="56" stroke-linecap="round" stroke-linejoin="round"/>'
def hat():
    """The brim is curved, and the ribs follow it."""
    return f'<g transform="rotate(-5 262 120) translate(0 8)"><path d="M262 40C268 40 274 43 279 48L412 158C420 165 417 176 407 178C312 200 212 200 117 178C107 176 104 165 112 158L245 48C250 43 256 40 262 40Z" fill="{YELLOW}"/><path d="M196 92C238 102 286 102 328 92M152 130C222 148 302 148 372 130" fill="none" stroke="{RIBS}" stroke-width="9" stroke-linecap="round"/></g>'
def icon():
    """Square. Every system cuts its own corners."""
    cover = "".join(put(coverprint.MOTIFS[n], *at, PEN, " translate(-32 -33)") for n, *at in MOTIFS) + "".join(put(coverprint.MARKS[n], *at, 6 if n == "nặng" else PEN) for n, *at in TONES)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><path fill="{COVER}" d="M0 0H512V512H0Z"/><g fill="none" stroke="{PRINT}" stroke-linecap="round" stroke-linejoin="round">{cover}</g><g id="sign"><g transform="translate(20 14) scale(.92)">{letter()}{hat()}</g></g></svg>\n'
