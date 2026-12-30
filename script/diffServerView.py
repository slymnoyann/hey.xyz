"""Pixel diff of React vs PHP screenshots from captureServerViewTemplates --compare.

python3 script/diffServerView.py tmp/sv-compare
Writes <stem>-diff.png (red = different pixels) and <stem>-side.png.
"""
import sys
from pathlib import Path

from PIL import Image, ImageChops

folder = Path(sys.argv[1])
for react_path in sorted(folder.glob("*-react.png")):
    stem = str(react_path)[: -len("-react.png")]
    php_path = Path(stem + "-php.png")
    if not php_path.exists():
        continue
    a = Image.open(react_path).convert("RGB")
    b = Image.open(php_path).convert("RGB")
    if a.size != b.size:
        b = b.resize(a.size)
    diff = ImageChops.difference(a, b).convert("L").point(lambda v: 255 if v > 16 else 0)
    changed = sum(1 for v in diff.getdata() if v)
    total = a.size[0] * a.size[1]
    overlay = Image.blend(a, Image.new("RGB", a.size, (255, 255, 255)), 0.6)
    overlay.paste((230, 20, 20), mask=diff)
    overlay.save(stem + "-diff.png")
    side = Image.new("RGB", (a.size[0] * 3 + 40, a.size[1]), (255, 255, 255))
    side.paste(a, (0, 0))
    side.paste(b, (a.size[0] + 20, 0))
    side.paste(overlay, (a.size[0] * 2 + 40, 0))
    side.save(stem + "-side.png")
    print(f"{Path(stem).name}: {100 * changed / total:.2f}% pixels differ")
