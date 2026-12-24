#!/bin/sh
# PROJECTE: comptabilitat (Step Quiz, vanilla JS)
# FITXER: tools/foto/fes.sh
# ROL: Torna a fer les fotos, sense la tinta: img/taula.webp (una carta), img/compra.webp
#      (un tiquet i un fullet d'ofertes) i img/fusta.webp (la taula buida). Triga uns
#      quinze minuts amb dos nuclis i només cal si es canvia una escena. Cal gcc i, un
#      sol cop: pip install bpy opencv-python
# ÚS (des de l'arrel del repositori): sh tools/foto/fes.sh
set -e
eines="$(cd "$(dirname "$0")" && pwd)"
img="$(cd "$eines/../../img" && pwd)"
feina="$(mktemp -d)"
cd "$feina"
gcc -O3 -march=native -ffast-math "$eines/fusta.c" -o fusta -lm
./fusta 2600 1900 0.36 fusta.ppm relleu.pgm
python3 -c "import cv2; cv2.imwrite('fusta.png', cv2.imread('fusta.ppm')); cv2.imwrite('relleu.png', cv2.imread('relleu.pgm', 0))"
for foto in taula compra; do
    python3 "$eines/escena.py" $foto.png 2117 48 $foto
    python3 "$eines/acaba.py" $foto.png "$img/$foto.webp" 76 2.5
done
python3 "$eines/escena.py" buida.png 1500 32 buida
python3 "$eines/acaba.py" buida.png "$img/fusta.webp" 76 0
echo "Fet: $img/taula.webp, $img/compra.webp i $img/fusta.webp"
