"""Draws all boards, writes the colours of the app and checks the contrasts.

  python3 design/kit/build.py
  Then open design/kit/check.html on the dev server to measure the grid.
"""
import json, re, shutil
import appicon, coverprint, desk, heft as H, screens, sheets

shutil.rmtree(H.BOARDS, ignore_errors=True)
for old in H.CANVAS.glob("*.dc.html"): old.unlink()
for theme, folder, prefix in ((H.LIGHT, "hell", "H-"), (H.DARK, "dunkel", "N-")):
    H.theme(theme)
    for name, (title, tab, draw) in screens.SCREENS.items():
        H.write(prefix + name[2:], title, 390, 844, H.phone(tab, draw()).replace('href="H-', f'href="{prefix}'), folder)
    for name, (title, draw) in desk.DESK.items():
        H.write(prefix + name[2:], title, 393, 793, draw().replace('href="H-', f'href="{prefix}'), folder)
    H.write(prefix + "DesktopType", "Write a sentence on a computer", 1280, 864, desk.computer(desk.pc2()), folder)
    H.write(prefix + "Desktop", "On a computer", 1280, 864, sheets.desktop().replace('href="H-', f'href="{prefix}'), folder)
H.theme(H.LIGHT)
for name, (title, height, body) in sheets.SHEETS.items():
    H.write(name, title, 1200, height, body, "regeln", "de")
boards = sorted((str(p.relative_to(H.BOARDS).with_suffix("")) for p in H.BOARDS.glob("*/*.html")), key=lambda b: [int(x) if x.isdigit() else x for x in re.split(r"(\d+)", b)])
(H.BOARDS / "list.json").write_text(json.dumps(boards), "utf-8")

# Overview to click through
def tiles(folder, w, h, s): return "".join(f'<a href="{b}.html"><iframe src="{b}.html" title="{b.split("/")[1]}" style="width:{w}px;height:{h}px;transform:scale({s});transform-origin:0 0;border:0;pointer-events:none" loading="lazy"></iframe><span>{b.split("/")[1]}</span></a>' for b in boards if b.startswith(folder) and "Desktop" not in b)
(H.BOARDS / "index.html").write_text(f"""<!doctype html><html lang="de"><meta charset="utf-8"><title>Das Schulheft</title>
<style>body{{margin:32px;font:16px/24px Lexend,system-ui,sans-serif;color:#1E1742;background:#F3F2F8}}h2{{margin:40px 0 16px}}div{{display:flex;flex-wrap:wrap;gap:24px}}a{{display:block;overflow:hidden;color:inherit}}.s a{{width:600px;height:450px}}.p a{{width:195px;height:452px}}a span{{display:block}}.s iframe{{margin-bottom:-420px}}.p iframe{{margin-bottom:-422px}}</style>
<h1>Das Schulheft</h1><p>Regeln in Worten: design/DESIGN.md</p><h2>Regelblätter</h2><div class="s">{tiles("regeln",1200,840,.5)}</div><h2>Hell</h2><div class="p">{tiles("hell",390,844,.5)}</div><h2>Dunkel</h2><div class="p">{tiles("dunkel",390,844,.5)}</div></html>""", "utf-8")

# Colours for the app
NAMES = {"on": None, "box": None, "tab": None, "flag": "on-marker", "flagink": "ink-on-marker", "btn": "button", "btnon": "on-button", "cardtext": "on-card", "cardink": "ink-on-card", "onnote": "note-button", "hlfit": "marker-fit", "coverprint": "cover-print"}
def block(d, pad): return "".join(f"{pad}--{NAMES.get(k, k)}: {v};\n" for k, v in d.items() if NAMES.get(k, k))
(H.ROOT.parent / "src" / "tokens.css").write_text(f"""/* Made by design/kit/build.py. Change colours there. Rules: design/DESIGN.md */
:root {{
  color-scheme: light;
{block(H.LIGHT, "  ")}}}

/* Black paper and gel pens. Same values twice: for the device setting and for the choice in the app. */
@media (prefers-color-scheme: dark) {{
  :root:not([data-theme='light']) {{
    color-scheme: dark;
{block(H.DARK, "    ")}  }}
}}
:root[data-theme='dark'] {{
  color-scheme: dark;
{block(H.DARK, "  ")}}}
""", "utf-8")
(H.ROOT.parent / "src" / "cover.svg").write_text(coverprint.tile(), "utf-8")
(H.ROOT.parent / "public" / "icon.svg").write_text(appicon.icon(), "utf-8")
(H.ROOT / "icons.json").write_text(json.dumps(H.ICONS, indent=1) + "\n", "utf-8")

# Contrasts: text needs 4.5
def lum(x):
    v = [int(x[i:i+2], 16) / 255 for i in (1, 3, 5)]
    r, g, b = (a / 12.92 if a <= .03928 else ((a + .055) / 1.055) ** 2.4 for a in v)
    return .2126 * r + .7152 * g + .0722 * b
def contrast(a, b): a, b = sorted((lum(a), lum(b)), reverse=True); return (a + .05) / (b + .05)
weak = []
for mode, d in (("hell", H.LIGHT), ("dunkel", H.DARK)):
    pairs = [(k, "paper") for k in ("text", "ink", "pencil", "red")] + [("btnon", "btn")] + [(f, m) for f in ("flag", "flagink") for m in ("yellow", "pink", "blue", "green")] + [("flag", "grey"), ("flag", "note"), ("flagink", "note"), ("flagink", "label"), ("cardtext", "card"), ("cardink", "card"), ("yellow", "onnote")]
    weak += [f"{mode}: {a} auf {b} {contrast(d[a], d[b]):.1f}" for a, b in pairs if contrast(d[a], d[b]) < 4.5]
print(len(screens.SCREENS) + len(desk.DESK) + 2, "Screens hell und dunkel,", len(sheets.SHEETS), "Regelblätter. Kontraste:", weak or "alle über 4,5")
