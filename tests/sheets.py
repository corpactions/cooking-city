"""Puts one screenshot of each kind of screen the bots saw onto contact sheets for looking through."""
import re, sys, pathlib
from PIL import Image, ImageDraw
d = pathlib.Path(__file__).resolve().parent / 'shots' / 'chaos'
pick = {}
for f in sorted(d.glob('*.png')):
    m = re.match(r'[a-z]+_(?:new|\d+(?:d\d+)?[bn]?)_\d+_(.+)\.png', f.name)
    if m and not m.group(1).startswith('bug'):
        key = m.group(1)
        key = 'shopday' if key.startswith('shopday') else key
        pick.setdefault(key, []).append(f)
files = []
for k, v in sorted(pick.items()):
    files += v[:: max(1, len(v) // 24)][:24] if k == 'shopday' else v[:1]
for i in range(0, len(files), 15):
    sheet = Image.new('RGB', (5 * 388, 3 * 534), 'magenta')
    for j, f in enumerate(files[i:i + 15]):
        x, y = j % 5 * 388, j // 5 * 534
        sheet.paste(Image.open(f).convert('RGB').resize((384, 512)), (x, y))
        ImageDraw.Draw(sheet).text((x + 3, y + 516), f.stem[-60:], fill='white')
    sheet.save(d / f'sheet_{i // 15:02}.jpg', quality=88)
print(len(files), 'screens,', (len(files) + 14) // 15, 'sheets')
