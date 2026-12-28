"""Paints the three places the taco truck visits, softened like the shop walls:  python tools/scenes.py"""
import math, pathlib, random
from PIL import Image, ImageDraw, ImageFilter

assets = pathlib.Path(__file__).resolve().parent.parent / 'assets'
W, H = 1536, 1040            # twice the stage's 768 x 520; the counter covers it from about y = 868


def sky(top, bottom):
    im = Image.new('RGB', (W, H))
    d = ImageDraw.Draw(im)
    for y in range(H):
        t = min(1, y / 760)
        d.line([(0, y), (W, y)], fill=tuple(round(a + (b - a) * t) for a, b in zip(top, bottom)))
    return im, d


def cloud(d, x, y, s):
    for dx, dy, r in ((0, 0, 60), (58, -20, 74), (128, 2, 56), (64, 18, 66)):
        d.ellipse([x + (dx - r) * s, y + (dy - r * 0.7) * s, x + (dx + r) * s, y + (dy + r * 0.7) * s], fill=(255, 255, 255))


def tree(d, x, y, s, leaf=(92, 172, 84)):
    d.rounded_rectangle([x - 16 * s, y - 150 * s, x + 16 * s, y], 10, fill=(150, 100, 62))
    for dx, dy, r in ((0, -210, 90), (-64, -160, 62), (66, -166, 66)):
        d.ellipse([x + (dx - r) * s, y + (dy - r) * s, x + (dx + r) * s, y + (dy + r) * s], fill=leaf)


def beach():
    im, d = sky((120, 200, 240), (214, 242, 250))
    d.ellipse([1180, 150, 1320, 290], fill=(255, 214, 82))
    cloud(d, 220, 250, 1.1); cloud(d, 760, 190, 0.8)
    d.rectangle([0, 520, W, 690], fill=(68, 176, 212))
    for y in (560, 604, 650):
        for x in range((y % 100) - 60, W, 210):
            d.arc([x, y - 14, x + 90, y + 22], 200, 340, fill=(206, 242, 250), width=7)
    d.rectangle([0, 686, W, H], fill=(246, 214, 150))
    for x, col in ((150, (238, 90, 79)), (1370, (39, 167, 160))):
        d.line([(x, 560), (x, 800)], fill=(244, 236, 222), width=14)
        d.pieslice([x - 150, 470, x + 150, 690], 180, 360, fill=col)
        for k in (-90, 0, 90):
            d.polygon([(x, 476), (x + k - 26, 580), (x + k + 26, 580)], fill=(255, 243, 223))
    return im


def fair():
    im, d = sky((46, 38, 100), (146, 104, 168))
    rnd = random.Random(4)
    for _ in range(90):
        x, y, r = rnd.randrange(W), rnd.randrange(60, 520), rnd.choice((2, 3, 4))
        d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 244, 200))
    cx, cy, r = 1130, 470, 260
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(255, 212, 96), width=14)
    for i in range(10):
        a = i * math.pi / 5
        x, y = cx + math.cos(a) * r, cy + math.sin(a) * r
        d.line([(cx, cy), (x, y)], fill=(255, 212, 96), width=8)
        d.ellipse([x - 30, y - 30, x + 30, y + 30], fill=((255, 96, 140), (90, 200, 250), (120, 224, 130), (255, 226, 90))[i % 4])
    d.line([(cx - 130, 800), (cx, cy), (cx + 130, 800)], fill=(226, 180, 90), width=16)
    for x, col in ((150, (238, 90, 79)), (470, (39, 167, 160))):
        d.polygon([(x - 170, 640), (x, 490), (x + 170, 640)], fill=col)
        d.rectangle([x - 140, 640, x + 140, 800], fill=(255, 236, 200))
        for k in range(-140, 140, 80):
            d.rectangle([x + k, 640, x + k + 40, 800], fill=col)
    for i in range(33):
        x = i * 48
        y = 250 + math.sin((i % 8) / 8 * math.pi) * 60
        d.ellipse([x - 11, y - 11, x + 11, y + 11], fill=((255, 226, 90), (255, 140, 110), (140, 224, 255))[i % 3])
    d.rectangle([0, 790, W, H], fill=(104, 80, 130))
    return im


def park():
    im, d = sky((142, 208, 244), (226, 244, 232))
    d.ellipse([200, 150, 330, 280], fill=(255, 214, 82))
    cloud(d, 560, 220, 1.0); cloud(d, 1120, 170, 0.9)
    d.ellipse([-300, 560, 760, 1100], fill=(156, 208, 110))
    d.ellipse([560, 600, 1850, 1200], fill=(132, 196, 96))
    d.rectangle([0, 760, W, H], fill=(126, 188, 90))
    tree(d, 130, 790, 1.35); tree(d, 1400, 800, 1.45, (76, 156, 80)); tree(d, 440, 700, 0.8, (118, 190, 92)); tree(d, 1100, 690, 0.75)
    d.polygon([(690, 1040), (750, 690), (786, 690), (900, 1040)], fill=(236, 212, 160))
    rnd = random.Random(8)
    for _ in range(70):
        x, y = rnd.randrange(W), rnd.randrange(780, 880)
        d.ellipse([x - 8, y - 8, x + 8, y + 8], fill=rnd.choice(((255, 255, 255), (255, 150, 180), (255, 224, 90))))
    return im


for name, paint in (('beach', beach), ('fair', fair), ('park', park)):
    paint().filter(ImageFilter.GaussianBlur(5)).save(assets / f'bg_wall_truck_{name}.webp', 'WEBP', quality=84, method=6)
