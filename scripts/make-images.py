"""Genera versiones optimizadas: -t (miniatura 640 px de ancho) y la original reducida a 1400 px. No retoca píxeles."""
import glob, os, json
from PIL import Image
for f in sorted(glob.glob('public/images/*/*.webp')):
    if f.endswith('-t.webp'): continue
    im = Image.open(f).convert('RGB')
    w, h = im.size
    t = im.resize((640, round(h*640/w)), Image.LANCZOS)
    t.save(f[:-5]+'-t.webp', quality=80, method=6)
    if w > 1400:
        im.resize((1400, round(h*1400/w)), Image.LANCZOS).save(f, quality=82, method=6)
