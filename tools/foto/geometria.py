"""
PROJECTE: comptabilitat (Step Quiz, vanilla JS)
FITXER: tools/foto/geometria.py
ROL: Les mides de les escenes, en mil·límetres, amb l'origen a dalt a l'esquerra.
     css/foto.css hi ha de coincidir: la tinta ha de caure damunt dels fulls.
     (1 mm = 96 / 25.4 píxels de CSS; x, y són el centre de cada full i w, h, la mida.)
"""
AMPLE, ALT = 560, 540  # amb prou taula a dalt i a baix perquè els dos fulls càpiguen en una pantalla quasi quadrada
A4 = dict(w=210, h=297)
FULLS = {
    # Dos fulls que han arribat en un sobre
    'taula': [
        dict(x=150, y=271, gir=-2.2, **A4, llavor=3.1, ones=0.8,
             plecs=[(99, 1, 0.115, 0.00045), (198, -1, 0.085, 0.00035)], cantons=[(210, 297, 60, 8.0), (0, 0, 34, 3.0)]),
        dict(x=378, y=268, gir=1.5, **A4, llavor=8.7, ones=0.75,
             plecs=[(99, 1, 0.095, 0.00036), (198, -1, 0.110, 0.00045)], cantons=[(0, 297, 50, 6.0), (210, 0, 46, 6.0)]),
    ],
    # Un tiquet, que encara es vol enrotllar, i un fullet de quatre pàgines, plegat pel mig
    'compra': [
        dict(x=158, y=270, gir=-2.6, w=80, h=297, z=4.6, llavor=5.3, ones=0.5, rotlle=[(20, 7.0), (34, 15.0)]),
        dict(x=332, y=268, gir=1.7, **A4, z=4.2, llavor=12.4, ones=0.7,
             plecs=[(148.5, 1, 0.045, 0.00022)], cantons=[(210, 297, 70, 9.0), (210, 0, 40, 4.0)]),
    ],
}
# Taula
SOBRE = (112, 155, -9)
TASSA = (531, 147)
NANSA = 118
BOLI = (24, 321, -83)
# Compra
BOSSA = (176, 196, -13)
MANDARINES = [(474, 184, 30.5, -118, True), (487, 249, 28.5, 40, False)]  # x, y, radi, cap a on miren i si tenen fulla
BOLI_VERMELL = (98, 338, -84)
FUSTA_SAT, FUSTA_VAL = 0.78, 0.92
# x, y, z, cap a on mira, amplada, alçada, watts, color
LLUMS = [
    (-420, -735, 640, (280, 270, 0), 300, 240, 1900, (1.0, 0.94, 0.84)),
    (700, 985, 1300, (280, 270, 0), 1200, 1200, 110, (0.84, 0.92, 1.0)),
]
CEL, CEL_FORCA = (0.92, 0.96, 1.0), 0.36
EXPOSICIO = 0.12
