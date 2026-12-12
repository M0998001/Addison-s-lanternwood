#!/usr/bin/env python3
"""Shrink ChatGPT illustrations for the game and save them as art/<name>.webp.

Usage: python3 tools/prepare_art.py <image> <name> [<image> <name> ...]
Names: pip_hello, pip_count, pip_cheer (square, transparent, 320 px)
       region_reading, region_math, region_science, region_art, region_health, region_history,
       story_1 … story_4 (cropped 3:2, 960 px wide)
       coloring_pip, coloring_garden, coloring_cottage (square 1024 px line art, made pure black and white)
       dish_<recipe id>, cook_bowl and wear_<item id>, e.g. wear_sunhat (Mochi clothing: transparent, trimmed, fit in 512 px; a plain white
       background is removed automatically)
"""
import sys, pathlib
from PIL import Image
OUT = pathlib.Path(__file__).resolve().parents[1] / 'art'

def prepare(src, name):
    im = Image.open(src); im.load()
    if name.startswith('pip_'):
        im = im.convert('RGBA'); bbox = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()  # trim by transparency, not color           # trim empty transparent edges, keep it square
        if bbox: im = im.crop(bbox)
        side = max(im.size); sq = Image.new('RGBA', (side, side), (0, 0, 0, 0)); sq.paste(im, ((side - im.width) // 2, (side - im.height) // 2)); im = sq
        im = im.resize((320, 320), Image.LANCZOS); q = 82
    elif name.startswith(('wear_', 'dish_', 'cook_', 'dash_', 'bub_')) or (name.startswith('hunt_') and name not in ('hunt_meadow', 'hunt_attic', 'hunt_pond')):
        im = im.convert('RGBA')
        if im.getextrema()[3][0] == 255:  # no transparency: clear the white background from the edges inward
            from PIL import ImageDraw
            w, h = im.size
            for xy in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1), (w // 2, 0), (w // 2, h - 1), (0, h // 2), (w - 1, h // 2)]:
                if min(im.getpixel(xy)[:3]) > 225: ImageDraw.floodfill(im, xy, (255, 255, 255, 0), thresh=40)
        bbox = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()  # trim by transparency, not color
        if bbox: im = im.crop(bbox)
        im.thumbnail((512, 512), Image.LANCZOS); q = 85
    elif name.startswith('coloring_'):
        # Pure black lines on white, so Fill finds clean edges. Lines are thickened a touch to close small gaps.
        from PIL import ImageFilter
        im = im.convert('L'); w, h = im.size; s = min(w, h)
        im = im.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s)).resize((1024, 1024), Image.LANCZOS)
        im = im.point(lambda v: 0 if v < 150 else 255).filter(ImageFilter.MinFilter(3)); q = 90
    else:
        im = im.convert('RGB'); w, h = im.size; tw, th = (w, round(w * 2 / 3)) if h >= w * 2 / 3 else (round(h * 3 / 2), h)
        im = im.crop(((w - tw) // 2, (h - th) // 2, (w - tw) // 2 + tw, (h - th) // 2 + th)).resize((960, 640), Image.LANCZOS); q = 76
    OUT.mkdir(exist_ok=True); dst = OUT / f'{name}.webp'
    im.save(dst, 'WEBP', quality=q, method=6)
    print(f'{name}: {dst.stat().st_size // 1024} KB')

if __name__ == '__main__':
    a = sys.argv[1:]
    if len(a) % 2 or not a: sys.exit(__doc__)
    for i in range(0, len(a), 2): prepare(a[i], a[i + 1])
