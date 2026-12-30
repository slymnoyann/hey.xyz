# OG card fonts

Server-side fonts for `og-card.php` (dynamic Open Graph cards). GD's
`imagettftext` only reads TrueType/OpenType, so the browser-facing woff2 files
in `../sofia-pro` cannot be reused here.

- `Inter-Regular.ttf` — Inter wght 400, static instance
- `Inter-SemiBold.ttf` — Inter wght 600, static instance
- `OFL.txt` — SIL Open Font License 1.1 (Inter Project Authors)

Both are subset to Latin, Latin Extended, Cyrillic, and Greek (the ranges the
cards can draw). Emoji and other scripts are stripped by `heyOgCardText()`.

Regenerate from the upstream variable font:

```sh
curl -o /tmp/Inter.ttf \
  "https://raw.githubusercontent.com/google/fonts/main/ofl/inter/Inter%5Bopsz%2Cwght%5D.ttf"

python3 - <<'PY'
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools import subset

UNICODES = (
    "U+0000-024F,U+0259,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,"
    "U+0400-045F,U+0490-0491,U+04B0-04B1,U+1E00-1EFF,U+2000-206F,U+20A0-20CF,"
    "U+2116,U+2122,U+2190-2193,U+2212,U+2215,U+2C60-2C7F,U+A720-A7FF,U+FB00-FB04"
)

for weight, out in ((400, "Inter-Regular.ttf"), (600, "Inter-SemiBold.ttf")):
    font = TTFont("/tmp/Inter.ttf")
    instantiateVariableFont(font, {"wght": weight, "opsz": 14}, inplace=True, updateFontNames=False)
    options = subset.Options()
    options.layout_features = ["kern", "liga", "clig", "calt"]
    options.name_IDs = ["*"]
    options.name_languages = ["*"]
    options.notdef_outline = True
    options.recalc_bounds = True
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(unicodes=subset.parse_unicodes(UNICODES))
    subsetter.subset(font)
    font.flavor = None
    font.save(out)
PY
```

`php public/og/ogCard.test.php` covers the renderer; it skips cleanly only when
GD/FreeType is missing, in which case `heyOgCardUrl()` falls back to the static
cover image.
