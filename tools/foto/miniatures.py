#!/usr/bin/env python3
"""
PROJECTE: comptabilitat (Step Quiz, vanilla JS)
FITXER: tools/foto/miniatures.py
ROL: Les fotos petites del menú (img/<document>.webp): obre cada document al web i en
     retrata la foto sencera, amb la tinta al damunt. Cal tornar-les a fer si es canvia
     un paper o l'escena, i quan hi hagi un document nou.

ÚS (des de l'arrel del repositori): python3 tools/foto/miniatures.py
Cal, un sol cop: pip install playwright pillow, i tenir Chrome o fer playwright install chromium.
"""
import io
import pathlib
import shutil
from PIL import Image
from playwright.sync_api import sync_playwright

ARREL = pathlib.Path(__file__).resolve().parent.parent.parent
AMPLE, ALT = 480, 320  # els mateixos que a js/ui/menu.js
DOBLE = 1.5  # per a les pantalles de molta resolució

with sync_playwright() as p:
    chrome = shutil.which('google-chrome') or shutil.which('chromium')
    navegador = p.chromium.launch(executable_path=chrome, args=['--allow-file-access-from-files', '--no-sandbox'])
    pagina = navegador.new_page(viewport={'width': 1700, 'height': 1200}, color_scheme='light', device_scale_factor=1)
    pagina.goto((ARREL / 'index.html').as_uri())
    for doc in pagina.evaluate('Object.keys(Documents)'):
        pagina.evaluate(f"location.hash = '{doc}'")
        pagina.wait_for_selector('.foto.tot')
        # La foto sola, a la mida que ha de tenir: la càmera s'hi torna a encaixar
        pagina.add_style_tag(content=f'''.foto {{ position: fixed !important; inset: 0 auto auto 0; z-index: 9;
            width: {AMPLE * DOBLE:.0f}px !important; height: {ALT * DOBLE:.0f}px !important; max-width: none !important }}''')
        pagina.wait_for_timeout(600)
        foto = Image.open(io.BytesIO(pagina.locator('.foto').screenshot()))
        desti = ARREL / 'img' / f'{doc}.webp'
        foto.convert('RGB').save(desti, quality=62, method=6)
        print(f'{desti.relative_to(ARREL)}: {desti.stat().st_size // 1024} KB')
    navegador.close()
