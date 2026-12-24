"""
PROJECTE: comptabilitat (Step Quiz, vanilla JS)
FITXER: tools/foto/acaba.py
ROL: De la imatge calculada a la foto: una mica de vinyeta i de gra, com el d'un
     mòbil, i a WebP.

ÚS: python3 acaba.py entrada.png sortida.webp qualitat gra [amplada_px]
"""
import cv2, sys, numpy as np
CLAROR = 1.08  # el paper, blanc: s'hi ha de llegir bé
a = cv2.imread(sys.argv[1]); q, gra = int(sys.argv[3]), float(sys.argv[4]); h, w = a.shape[:2]
# vinyeta: calculada en petit i ampliada
y, x = np.mgrid[0:h // 8, 0:w // 8].astype(np.float32); d = ((x / (w // 8) - .47) ** 2 * 1.5 + (y / (h // 8) - .42) ** 2 * 1.3)
v = cv2.resize((255 * (1 - .30 * np.clip(d, 0, 1))).astype(np.uint8), (w, h), interpolation=cv2.INTER_LINEAR)
a = cv2.multiply(a, cv2.merge([v] * 3), scale=CLAROR / 255)
if gra:
    cv2.setRNGSeed(7); n = np.empty((h, w), np.int16); cv2.randn(n, 0, gra * 1.9); n = cv2.GaussianBlur(n, (3, 3), .7)
    mes = np.clip(n, 0, 255).astype(np.uint8); menys = np.clip(-n, 0, 255).astype(np.uint8)
    a = cv2.subtract(cv2.add(a, cv2.merge([mes] * 3)), cv2.merge([menys] * 3))
cv2.imwrite(sys.argv[2], a, [cv2.IMWRITE_WEBP_QUALITY, q])
