"""
PROJECTE: factures (Step Quiz, vanilla JS)
FITXER: tools/foto/geometria.py
ROL: Les mides de l'escena, en mil·límetres, amb l'origen a dalt a l'esquerra.
     css/foto.css hi ha de coincidir: la tinta ha de caure damunt dels fulls.
     (1 mm = 96 / 25.4 píxels de CSS; x, y són el centre de cada full.)
"""
AMPLE, ALT = 560, 370
FULLS = [
    dict(x=150, y=186, gir=-2.2, llavor=3.1, ones=0.8,
         plecs=[(99, 1, 0.115, 0.00045), (198, -1, 0.085, 0.00035)], cantons=[(210, 297, 60, 8.0), (0, 0, 34, 3.0)]),
    dict(x=378, y=183, gir=1.5, llavor=8.7, ones=0.75,
         plecs=[(99, 1, 0.095, 0.00036), (198, -1, 0.110, 0.00045)], cantons=[(0, 297, 50, 6.0), (210, 0, 46, 6.0)]),
]
SOBRE = (112, 70, -9)
TASSA = (531, 62)
NANSA = 118
BOLI = (24, 236, -83)
FUSTA_SAT, FUSTA_VAL = 0.78, 0.92
# x, y, z, cap a on mira, amplada, alçada, watts, color
LLUMS = [
    (-420, -820, 640, (280, 185, 0), 300, 240, 1900, (1.0, 0.94, 0.84)),
    (700, 900, 1300, (280, 185, 0), 1200, 1200, 110, (0.84, 0.92, 1.0)),
]
CEL, CEL_FORCA = (0.92, 0.96, 1.0), 0.36
EXPOSICIO = 0.12
