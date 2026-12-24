"""Folds everything in src/ into the one file people open: solstice-wheel.html. Run after changing src/."""
import re
from pathlib import Path

ROOT = Path(__file__).parent
SRC = ROOT / "src"
read = lambda name: (SRC / name).read_text(encoding="utf-8")

def script(m):
    code = read(m[1])
    # these would end or confuse the surrounding <script> element
    if re.search(r"</script|<!--", code, re.I):
        raise SystemExit(f"{m[1]} contains text that cannot be placed inside a page")
    return f"<script>\n{code}</script>"

page = read("page.html")
page = re.sub(r'<link rel="stylesheet" href="([\w.-]+)">', lambda m: f"<style>\n{read(m[1])}</style>", page)
page = re.sub(r'<script src="([\w.-]+)"></script>', script, page)
page = page.replace("<!doctype html>", "<!doctype html>\n<!-- Built by build_page.py from src/. Edit those files, not this one. -->", 1)
(ROOT / "solstice-wheel.html").write_text(page, encoding="utf-8")
print(f"solstice-wheel.html: {len(page) / 1e6:.1f} MB")
