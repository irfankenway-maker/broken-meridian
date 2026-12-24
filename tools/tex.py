"""Ground pictures from Poly Haven (CC0). python3 tools/tex.py"""
import io, os, urllib.request
from PIL import Image
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'data'); os.makedirs(OUT, exist_ok=True)
for name, src in dict(moss='aerial_grass_rock', rock='rock_face_03', soil='rocky_terrain_02').items():
    for kind, k, q in (('diff', 'd', 74), ('nor_gl', 'n', 82)):
        r = urllib.request.Request(f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{src}/{src}_{kind}_1k.jpg', headers={'User-Agent': 'curl/8'})
        im = Image.open(io.BytesIO(urllib.request.urlopen(r).read())).convert('RGB'); im.save(f'{OUT}/{name}_{k}.webp', quality=q, method=5); print(name, k, os.path.getsize(f'{OUT}/{name}_{k}.webp') // 1024, 'KB')
