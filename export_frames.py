from pathlib import Path
import json
import math

import cv2
from PIL import Image, ImageDraw

SOURCE = Path('turn.mp4')
PUBLIC = Path('public')
OUT = PUBLIC / 'frames'
OUT.mkdir(parents=True, exist_ok=True)
cap = cv2.VideoCapture(str(SOURCE))
frames = []
while True:
    ok, bgr = cap.read()
    if not ok:
        break
    frames.append(cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB))
if not frames:
    raise RuntimeError(f'Could not read frames from {SOURCE}')

# Screen angles: right=0, down=90, left=180, up=270.
anchors = [(12, 270), (24, 270), (30, 315), (42, 0), (56, 0),
           (62, 45), (70, 90), (78, 90), (82, 135), (86, 180), (90, 180)]
rows = []
for i, rgb in enumerate(frames):
    neutral = i < 12 or i > 90
    if i < 12:
        angle = 180 + 90 * i / 12
    elif i > 90:
        angle = (180 + (i - 90) * 18) % 360
    else:
        k = next(k for k in range(len(anchors) - 1)
                 if anchors[k][0] <= i <= anchors[k + 1][0])
        f0, a0 = anchors[k]
        f1, a1 = anchors[k + 1]
        if a1 < a0:
            a1 += 360
        angle = (a0 + (a1 - a0) * (i - f0) / (f1 - f0)) % 360
    name = f'frame-{i:03d}.webp'
    Image.fromarray(rgb).save(OUT / name, 'WEBP', quality=94, method=6)
    rows.append({'file': f'/frames/{name}', 'angle': round(angle, 2),
                 'sourceFrame': i, 'neutral': neutral})

PUBLIC.mkdir(exist_ok=True)
(PUBLIC / 'frames.json').write_text(json.dumps({
    'fps': cap.get(cv2.CAP_PROP_FPS),
    'width': int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)),
    'height': int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT)),
    'background': '#E7AD44', 'frames': rows, 'spokes': []
}, indent=2), encoding='utf-8')
Image.fromarray(frames[0]).save(PUBLIC / 'center.webp', 'WEBP', quality=96, method=6)

# Review every second frame, cropping to the face and retaining source frame labels.
thumbs = []
for i in range(0, len(frames), 2):
    im = Image.fromarray(frames[i])
    w, h = im.size
    im = im.crop((int(w * .24), int(h * .02), int(w * .76), int(h * .72)))
    im.thumbnail((220, 150))
    thumbs.append((i, im.copy()))
cols, cellw, cellh = 6, 230, 180
sheet = Image.new('RGB', (cols * cellw, math.ceil(len(thumbs) / cols) * cellh), '#f8f6ef')
draw = ImageDraw.Draw(sheet)
for j, (index, im) in enumerate(thumbs):
    x, y = (j % cols) * cellw, (j // cols) * cellh
    sheet.paste(im, (x, y + 22))
    draw.text((x + 6, y + 3), f'Frame {index}', fill='#1e140f')
sheet.save('contact-sheet.png')
print(f'Exported {len(rows)} WebP files from {SOURCE}')
