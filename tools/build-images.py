# Relevo Natural Earth II (domínio público) reprojetado (Miller, corte em 168,3°O) e escurecido.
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
land = np.clip(c * .40 * np.array([.98, 1.02, .90]) + (b - lum) * .5, 0, 118)
water = np.array([6, 15, 27]) + np.clip(lum - 120, 0, 90) * np.array([.05, .13, .20])
out = land * (1 - sea) + water * sea
Image.fromarray(np.clip(out, 0, 255).astype('uint8')).save('public/data/relief.webp', quality=72, method=6)
