# contact sheets for modhera stills: sheet.jpg (12 lines + hold) and thumbs.jpg (4 thumbnails side by side)
import os
from PIL import Image, ImageDraw
d = os.path.dirname(os.path.abspath(__file__))
names = ['shot_%s.png' % s for s in '0 1 2 3 4 5 6 7 hold 8 9 10 11'.split()]
W, H = 270, 480; cols = 7; rows = 2
S = Image.new('RGB', (cols * W, rows * (H + 18)), 'white'); dr = ImageDraw.Draw(S)
for i, n in enumerate(names):
    x, y = (i % cols) * W, (i // cols) * (H + 18)
    S.paste(Image.open(os.path.join(d, n)).convert('RGB').resize((W, H)), (x, y + 18)); dr.text((x + 4, y + 3), n[5:-4], fill='black')
S.save(os.path.join(d, 'sheet.jpg'), quality=88)
T = Image.new('RGB', (4 * 540, 960), 'white')
for i in range(4):
    T.paste(Image.open(os.path.join(d, 'thumb_%d.png' % (i + 1))).convert('RGB').resize((540, 960)), (i * 540, 0))
T.save(os.path.join(d, 'thumbs.jpg'), quality=88)
small = Image.new('RGB', (4 * 160, 284), 'white')  # 150 px readability check
for i in range(4):
    small.paste(Image.open(os.path.join(d, 'thumb_%d.png' % (i + 1))).convert('RGB').resize((150, 267)), (i * 160, 8))
small.save('/tmp/small.png')
