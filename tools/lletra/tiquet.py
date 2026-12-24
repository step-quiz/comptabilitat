#!/usr/bin/env python3
"""
PROJECTE: comptabilitat (Step Quiz, vanilla JS)
FITXER: tools/lletra/tiquet.py
ROL: La lletra dels tiquets, vendor/fonts/tiquet.woff2: la Inconsolata (llicència OFL),
     una mica més estreta i gruixuda, com la d'una impressora de caixa, només amb els
     caràcters que calen i amb el zero sense ratlla, perquè no es confongui amb un vuit.

ÚS (des de l'arrel del repositori), només si s'hi ha d'afegir algun caràcter:
    pip install fonttools brotli
    npm pack @fontsource-variable/inconsolata && tar xf fontsource-variable-inconsolata-*.tgz
    python3 tools/lletra/tiquet.py package/files/inconsolata-latin-standard-normal.woff2
"""
import pathlib
import sys

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates
from fontTools.varLib import instancer

DESTI = pathlib.Path(__file__).resolve().parent.parent.parent / 'vendor' / 'fonts' / 'tiquet.woff2'
CARACTERS = ''.join(map(chr, range(0x20, 0x7F))) + '\u00a0ÀÈÉÍÏÒÓÚÜÇàèéíïòóúüç·€×−–’«»ºª'

lletra = instancer.instantiateVariableFont(TTFont(sys.argv[1]), {'wght': 540, 'wdth': 88})

# El zero té tres traços: la ratlla, la vora de fora i la de dins. La ratlla és el primer
zero = lletra['glyf']['zero']
final = zero.endPtsOfContours[0] + 1
zero.coordinates = GlyphCoordinates(zero.coordinates[final:])
zero.flags = zero.flags[final:]
zero.endPtsOfContours = [fi - final for fi in zero.endPtsOfContours[1:]]
zero.numberOfContours -= 1
zero.recalcBounds(lletra['glyf'])

for registre in lletra['name'].names:
    if registre.nameID in (1, 3, 4, 6, 16):
        registre.string = 'InconsolataTiquet' if registre.nameID == 6 else 'Inconsolata Tiquet'

opcions = subset.Options(flavor='woff2', layout_features=['kern', 'mark'], hinting=False, name_IDs=[0, 1, 2, 4, 6, 13, 14])
tria = subset.Subsetter(opcions)
tria.populate(text=CARACTERS)
tria.subset(lletra)
subset.save_font(lletra, str(DESTI), opcions)
print(f'{DESTI.name}: {DESTI.stat().st_size / 1024:.1f} KB, {len(lletra.getGlyphOrder())} dibuixos')
