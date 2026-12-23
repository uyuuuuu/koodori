"""Cuts M PLUS Rounded 1c down to the characters Studio shows.

Run after changing a label: python scripts/build-studio-font.py <folder of @fontsource/m-plus-rounded-1c/files>
Needs fonttools and brotli.
"""
import re, sys, tempfile
from pathlib import Path
from fontTools import merge, subset
from fontTools.ttLib import TTFont

root = Path(__file__).parent.parent / 'packages/koodori'
source = Path(sys.argv[1])
labels = ''.join((root / name).read_text('utf8') for name in ['studio/index.js', 'core/presets.js', 'dev/server.js', 'dev/source-classes.js'])
japanese = sorted(set(re.findall(r'[^\x00-\x7f]', labels)))
latin = ''.join(map(chr, range(0x20, 0x7f)))

def cut(file, text, out):
    options = subset.Options(layout_features=[], hinting=False, notdef_outline=True)
    font = TTFont(file)
    cutter = subset.Subsetter(options)
    cutter.populate(text=text)
    cutter.subset(font)
    font.flavor = None
    font.save(out)

for weight, name in [(500, 'medium'), (800, 'extrabold')]:
    with tempfile.TemporaryDirectory() as folder:
        parts = []
        for script, text in [('latin', latin), ('japanese', ''.join(japanese))]:
            part = f'{folder}/{script}.ttf'
            cut(source / f'm-plus-rounded-1c-{script}-{weight}-normal.woff2', text, part)
            parts.append(part)
        font = merge.Merger().merge(parts)
        missing = [c for c in japanese if ord(c) not in font.getBestCmap()]
        font.flavor = 'woff2'
        target = root / f'studio/fonts/{name}.woff2'
        font.save(target)
        print(target.name, target.stat().st_size, 'missing:', ''.join(missing))
