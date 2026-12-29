"""The print on the cover: motifs from Vietnam, drawn with the pen of the icons. One tile that repeats without a seam."""
import math, urllib.parse

def ring(cx, cy, r): return f"M{cx-r:.1f} {cy}a{r} {r} 0 1 0 {2*r} 0a{r} {r} 0 1 0 {-2*r} 0"
def pt(cx, cy, r, deg): return cx + r * math.sin(math.radians(deg)), cy - r * math.cos(math.radians(deg))
def star(cx, cy, r, inner, n=5):
    ps = [pt(cx, cy, r if i % 2 == 0 else inner, i * 180 / n) for i in range(2 * n)]
    return "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in ps) + "Z"
def blossom(cx, cy, r):
    out = ""
    for i in range(5):
        a, b, tip = pt(cx, cy, r*.34, i*72 - 34), pt(cx, cy, r*.34, i*72 + 34), pt(cx, cy, r*.86, i*72)
        l, m = pt(cx, cy, r*1.08, i*72 - 34), pt(cx, cy, r*1.08, i*72 + 34)
        n1, n2 = pt(cx, cy, r, i*72 - 9), pt(cx, cy, r, i*72 + 9)
        out += f"M{a[0]:.1f} {a[1]:.1f}C{l[0]:.1f} {l[1]:.1f} {n1[0]:.1f} {n1[1]:.1f} {tip[0]:.1f} {tip[1]:.1f}C{n2[0]:.1f} {n2[1]:.1f} {m[0]:.1f} {m[1]:.1f} {b[0]:.1f} {b[1]:.1f}"
    for i in range(5):
        a, b = pt(cx, cy, r*.12, i*72 + 36), pt(cx, cy, r*.36, i*72)
        out += f"M{cx} {cy}L{b[0]:.1f} {b[1]:.1f}"
    return out
def drum(cx, cy):
    out = ring(cx, cy, 27) + ring(cx, cy, 20) + star(cx, cy, 14, 5.5, 8)
    for i in range(24):
        a, b = pt(cx, cy, 22.2, i*15), pt(cx, cy, 24.8, i*15 + 5)
        out += f"M{a[0]:.1f} {a[1]:.1f}L{b[0]:.1f} {b[1]:.1f}"
    return out

# 64 by 64. The name is what a Vietnamese would call it.
MOTIFS = {
 "nón lá": "M5 43C14 34 25 21 32 12C39 21 50 34 59 43C46 51 18 51 5 43ZM13.500 35C24 40 40 40 50.500 35M21.500 26C28 29 36 29 42.500 26M17 48C19 60 26 63 32 60",
 "sao": star(32, 34, 26, 10.6),
 "hoa sen": "M32 10C41 19 43 34 32 48C21 34 23 19 32 10ZM23 23C19 20 15 18.500 12 18.500C11 32 19 44 32 48M41 23C45 20 49 18.500 52 18.500C53 32 45 44 32 48M12.500 30C9 30 6 31 4 32.500C8 43 19 49 32 48C45 49 56 43 60 32.500C58 31 55 30 51.500 30M18 56C24 54 28 58 32 56C36 54 40 58 46 56",
 "phở": "M7 31H57C57 44 48 53 39 55H25C16 53 7 44 7 31ZM25 55V59H39V55M35 31L51 7M42 31L58 11M17 25C14 21 20 18 17 13M27 25C24 21 30 18 27 13",
 "đèn lồng": "M32 4V11M25 11H39M25 11C5 17 5 39 25 45M39 11C59 17 59 39 39 45M25 45H39M28.500 11C21 19 21 37 28.500 45M35.500 11C43 19 43 37 35.500 45M32 45V50M28 50H36M28.500 50V59M32 50V62M35.500 50V59",
 "cà phê phin": "M28 5H36M32 5V9M19 9H45M22 9L23.500 24H40.500L42 9M14 24H50M20 29L23 59H41L44 29ZM21.800 45H42.200M32 30V32M32 36V38",
 "Tháp Rùa": "M8 57H56M13 57V41H51V57M11 41H53M18 41V29H46V41M16 29H48M24 29V20H40V29M21 20C28 18.500 30.500 14 32 8C33.500 14 36 18.500 43 20ZM18 57V51A3 3 0 0 1 24 51V57M29 57V51A3 3 0 0 1 35 51V57M40 57V51A3 3 0 0 1 46 51V57M24 41V37A2.500 2.500 0 0 1 29 37V41M35 41V37A2.500 2.500 0 0 1 40 37V41",
 "trống đồng": drum(32, 33),
 "hoa đào": blossom(32, 33, 26),
 "thuyền": "M7 45H57C55 53 49 56 41 56H22C14 56 9 52 7 45ZM30 45V6M34 9C45 12 52 23 53 39H34ZM34 19H46.500M34 29H51.500M26 16C18 20 12 28 11 39H26ZM26 28H15M5 62C9 60 13 64 17 62C21 60 25 64 29 62C33 60 37 64 41 62C45 60 49 64 53 62",
 "xe máy": ring(14, 47, 9) + ring(50, 47, 9) + "M50 47L42 19H35M42 19L48 15M44.500 27C39 29 38 38 36 43H25C25 36 21 33 14 33C9 33 6 35 5 38M12 28H28C31 28 31 32 28 33H16M14 47H27",
 "tre": "M22 60V44M22 41V24M22 21V6M28 60V44M28 41V24M28 21V6M20 42.500H30M20 22.500H30M28 34C36 34 44 30 50 22C41 21 33 25 28 34ZM28 16C34 17 41 15 46 9C39 6 32 9 28 16ZM22 30C16 30 10 27 6 20C13 19 19 23 22 30Z",
}
# The five tone marks fill the gaps.
MARKS = {"sắc": "M-3 6L4 -6", "huyền": "M3 6L-4 -6", "hỏi": "M-4 -5C-3 -9 5 -8 4 -3C3 0 0 0 0 4", "ngã": "M-8 2C-5 -5 -1 -3 0 0C1 3 5 4 8 -2", "nặng": "M0 0V.01"}

W, H = 480, 432
rows = [["nón lá", "sao", "phở", "hoa sen"], ["hoa đào", "Tháp Rùa", "thuyền", "xe máy"], ["đèn lồng", "trống đồng", "nón lá", "tre"], ["cà phê phin", "hoa sen", "sao", "hoa đào"]]
turn = [[-10, 8, -5, 6], [12, -3, 5, -6], [5, -8, 14, -7], [-6, -9, -14, 20]]
size = [[1, .8, 1, 1], [.8, 1, 1, 1.05], [1, .95, .85, 1], [1, .85, .6, .6]]
# A little out of line, so that nobody sees rows.
shift = [[(-9, -13), (8, 12), (-4, -8), (6, 14)], [(7, 9), (-10, -14), (5, 11), (-6, -7)], [(-5, -12), (9, 10), (-8, 13), (4, -11)], [(10, 12), (-7, -9), (6, 14), (-9, -13)]]

def tile():
    """Whatever crosses an edge is drawn on both sides."""
    out = ""
    for r, line in enumerate(rows):
        for i, name in enumerate(line):
            x, y = 60 + i * 120 + (60 if r % 2 else 0) + shift[r][i][0], 54 + r * 108 + shift[r][i][1]
            k = size[r][i]
            for dx in ((0, -W) if x + 45 > W else (0, W) if x < 45 else (0,)):
                out += f'<g transform="translate({x+dx} {y}) rotate({turn[r][i]}) scale({k}) translate(-32 -33)"><path d="{MOTIFS[name]}" stroke-width="{2/k:.2f}"/></g>\n'
    marks = list(MARKS)
    n = 0
    for r in range(4):
        for i in range(4):
            x, y = (120 + i * 120 + (60 if r % 2 else 0)) % W or W, 54 + r * 108
            name = marks[n % 5]; n += 2 if n % 3 else 1
            for dx in ((0, -W) if x + 12 > W else (0,)):
                out += f'<g transform="translate({x+dx} {y + (18 if (i + r) % 2 else -20)}) rotate({(i*37+r*23) % 24 - 12})"><path d="{MARKS[name]}" stroke-width="{4 if name == "nặng" else 2.2}"/></g>\n'
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" fill="none" stroke="#000" stroke-linecap="round" stroke-linejoin="round">\n{out}</svg>\n'

def layer(color):
    """The print as a layer, for the boards."""
    url = "url('data:image/svg+xml," + urllib.parse.quote(tile()) + "')"
    return f'<div aria-hidden="true" style="position:absolute;inset:0;background:{color};-webkit-mask:{url} 0 0/{W}px {H}px;mask:{url} 0 0/{W}px {H}px"></div>'
