# Relevo Natural Earth II (domínio público) reprojetado (Miller, corte em 168,3°O) e em tom de atlas antigo. Também gera a textura do globo.
import json, math, numpy as np
from PIL import Image, ImageFilter
Image.MAX_IMAGE_PIXELS = None
P = json.load(open('src/data/projection.json'))
a = Image.open('raw/NE2_50M_SR_W.tif').convert('RGB')
W, H = P['width'], P['height']
src = np.asarray(a); sh, sw = src.shape[:2]
my = lambda d: 1.25 * math.log(math.tan(math.pi / 4 + 0.4 * math.radians(d)))
N, S = my(P['top']), my(P['bottom'])
ss = 2
ys = N - (np.arange(H * ss) + .5) / (H * ss) * (N - S)
lat = np.degrees(2.5 * np.arctan(np.exp(.8 * ys)) - .625 * math.pi)
rows = np.clip((90 - lat) / 180 * sh, 0, sh - 1).astype(int)
img = np.roll(src[rows], -round((P['lon0'] + 180) / 360 * sw), axis=1)
b = np.asarray(Image.fromarray(img).resize((W, H), Image.LANCZOS)).astype(np.float32)
sea = np.clip((b[..., 2] - b[..., 0] - 6) / 22, 0, 1)
sea = np.asarray(Image.fromarray((sea * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.6))).astype(np.float32)[..., None] / 255
lum = b.mean(-1, keepdims=True)
c = (lum - 150) * 1.55 + 150                       # contraste do relevo
tom = np.clip((c - 60) / 190, 0, 1)                  # tom de atlas antigo: sépia, com um resto da cor real
sepia = np.array([62, 47, 30]) + tom * np.array([106, 92, 66])
land = np.clip(sepia + (b - lum) * .45, 0, 190)
water = np.array([25, 40, 45]) + np.clip(lum - 120, 0, 90) * np.array([.10, .15, .16])
out = land * (1 - sea) + water * sea
Image.fromarray(np.clip(out, 0, 255).astype('uint8')).save('public/data/relief.webp', quality=72, method=6)
Image.open('public/data/relief.webp').convert('RGB').resize((2048, 1026), Image.LANCZOS).save('public/data/relief-s.webp', quality=74, method=6)  # aparelhos fracos e conexão lenta

# globo do menu: o mesmo Natural Earth II, em cor natural, projeção equirretangular; luzes = cidades por população
e = np.asarray(a.resize((4096, 2048), Image.LANCZOS)).astype(np.float32)
sea = np.clip((e[..., 2] - e[..., 0] - 6) / 22, 0, 1)[..., None]; lum = e.mean(-1, keepdims=True)
land = np.clip((lum - 150) * 1.35 + 132 + (e - lum) * 1.35, 0, 255) * np.array([1., .95, .82])
water = np.array([14, 44, 66]) + np.clip(lum - 120, 0, 90) * np.array([.25, .55, .6])
Image.fromarray(np.clip(land * (1 - sea) + water * sea, 0, 255).astype('uint8')).save('public/data/earth.webp', quality=70, method=6)
Image.open("public/data/earth.webp").convert("RGB").resize((2048, 1024), Image.LANCZOS).save("public/data/earth-s.webp", quality=72, method=6)  # aparelhos fracos e conexão lenta
from PIL import ImageDraw
L = Image.new('L', (2048, 1024)); d = ImageDraw.Draw(L)
for f in sorted(json.load(open('raw/ne_10m_populated_places.geojson'))['features'], key=lambda f: f['properties'].get('POP_MAX') or 0):
    x, y = f['geometry']['coordinates']; n = f['properties'].get('POP_MAX') or 0
    if n < 40000: continue
    k = math.log10(n) - 4.6; r = .3 + .55 * k; X, Y = (x + 180) / 360 * 2048, (90 - y) / 180 * 1024
    d.ellipse([X - r, Y - r, X + r, Y + r], fill=int(min(255, 90 + 70 * k)))
g = np.asarray(L).astype(np.float32); g = np.maximum(g, np.asarray(L.filter(ImageFilter.GaussianBlur(2.2))) * 1.4)
Image.fromarray(np.clip(g, 0, 255).astype('uint8')).save('public/data/lights.webp', quality=60, method=6)
