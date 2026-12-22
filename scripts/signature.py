"""Turns a name into pen strokes for the hero signature (src/data/signature.json).

Each glyph keeps its real outline from the calligraphy font. Its centre line is traced
into strokes, which the page uses as a mask, so the outline appears in writing order.

    pip install fonttools uharfbuzz scikit-image scipy
    python scripts/signature.py "Dineth Basura"
"""
import json, math, sys
from io import BytesIO
from pathlib import Path
import numpy as np
import uharfbuzz as hb
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
from scipy import ndimage
from skimage.draw import polygon
from skimage.morphology import skeletonize

ROOT = Path(__file__).resolve().parent.parent
FONT = ROOT / 'node_modules/@fontsource/mea-culpa/files/mea-culpa-latin-400-normal.woff'
RES = .5         # raster pixels per font unit
SPEED = 9500     # font units written per second
CHUNK = 52       # raster pixels per mask piece, so its width can follow the pen pressure


def outline(font, name):
    glyphs = font.getGlyphSet()
    pen = DecomposingRecordingPen(glyphs)
    glyphs[name].draw(pen)
    contours, current = [], []
    for op, args in pen.value:
        if op == 'moveTo': current = [args[0]]
        elif op == 'lineTo': current.append(args[0])
        elif op in ('curveTo', 'qCurveTo'):
            points = [current[-1], *args]
            if op == 'qCurveTo':
                quads, on = [], points[0]
                for i, off in enumerate(points[1:-1]):
                    end = points[-1] if i == len(points) - 3 else ((off[0] + points[i + 2][0]) / 2, (off[1] + points[i + 2][1]) / 2)
                    quads.append((on, off, end)); on = end
            else: quads = [points]
            for q in quads:
                for t in np.linspace(0, 1, 9)[1:]:
                    p = [np.array(v, float) for v in q]
                    while len(p) > 1: p = [a + (b - a) * t for a, b in zip(p, p[1:])]
                    current.append(tuple(p[0]))
        else: contours.append(np.array(current))
    svg = SVGPathPen(glyphs, ntos=lambda v: str(round(v)))
    glyphs[name].draw(svg)
    return contours, svg.getCommands()


def winding(contours, x0, y0, shape):
    total = np.zeros(shape, int)
    for c in contours:
        px, py = (c[:, 0] - x0) * RES, (c[:, 1] - y0) * RES
        rr, cc = polygon(py, px, shape)
        total[rr, cc] += 1 if np.sum(px * np.roll(py, -1) - np.roll(px, -1) * py) > 0 else -1
    return total != 0


def strokes(mask):
    """Skeleton pixels, walked as a pen would: straight on through junctions."""
    depth = ndimage.distance_transform_edt(mask)
    left = {tuple(p) for p in np.argwhere(skeletonize(mask))}
    near = lambda p, pool: [q for q in ((p[0] + i, p[1] + j) for i in (-1, 0, 1) for j in (-1, 0, 1) if i or j) if q in pool]
    everything, result = set(left), []
    while left:
        ends = [p for p in left if len(near(p, left)) <= 1] or list(left)
        # Pen strokes start at the upper left; y points up in font space.
        p = min(ends, key=lambda q: q[1] - .55 * q[0]) if not result else min(ends, key=lambda q: math.dist(q, result[-1][-1]) if result else 0)
        path = [p]; left.discard(p)
        while True:
            here = path[-1]
            back = path[max(0, len(path) - 9)]
            way = (here[0] - back[0], here[1] - back[1])
            options = near(here, left)
            if not options:  # step over a crossing that is already inked
                ring = [q for q in left if math.dist(q, here) < depth[here] * 1.7 + 3]
                n = math.hypot(*way) or 1
                ring = [q for q in ring if ((q[0] - here[0]) * way[0] + (q[1] - here[1]) * way[1]) / n / max(1e-6, math.dist(q, here)) > .8]
                if not ring: break
                options = [min(ring, key=lambda q: math.dist(q, here))]
            step = max(options, key=lambda q: ((q[0] - here[0]) * way[0] + (q[1] - here[1]) * way[1]) / math.dist(q, here))
            path.append(step); left.discard(step)
            for q in options:
                if q != step and math.dist(q, step) <= 1: left.discard(q)
        if len(path) > max(6, depth[path[0]] * .9): result.append(path)
    return result, depth


def main(text):
    font = TTFont(FONT); font.flavor = None
    raw = BytesIO(); font.save(raw)
    shaper = hb.Font(hb.Face(raw.getvalue()))
    order, words = font.getGlyphOrder(), []
    clock = 0.0
    for word in text.split():
        buffer = hb.Buffer(); buffer.add_str(word); buffer.guess_segment_properties(); hb.shape(shaper, buffer)
        x, glyphs, box = 0, [], [1e9, 1e9, -1e9, -1e9]
        for info, pos in zip(buffer.glyph_infos, buffer.glyph_positions):
            contours, d = outline(font, order[info.codepoint])
            if contours:
                points = np.concatenate(contours); lo, hi = points.min(0) - 12, points.max(0) + 12
                box = [min(box[0], lo[0] + x), min(box[1], lo[1]), max(box[2], hi[0] + x), max(box[3], hi[1])]
                shape = tuple(np.ceil((hi - lo)[::-1] * RES).astype(int))
                mask = winding(contours, *lo, shape)
                paths, depth = strokes(mask)
                pieces, covered = [], np.zeros(shape, bool)
                for path in paths:
                    line = ndimage.uniform_filter1d(np.array(path, float), 7, axis=0, mode='nearest')
                    for i in range(0, len(line) - 1, CHUNK):
                        part = line[max(0, i - 3):i + CHUNK + 1]
                        thick = 2 * max(depth[tuple(p)] for p in path[i:i + CHUNK + 1]) / RES * 1.12 + 14
                        length = np.sum(np.hypot(*np.diff(part, axis=0).T)) / RES
                        keep = [*part[::7], part[-1]]
                        pieces.append({'d': 'M' + ' '.join(f'{round(c / RES + lo[0])} {round(r / RES + lo[1])}' for r, c in keep),
                                       'w': round(thick), 'at': round(clock, 3), 'for': round(max(.02, length / SPEED), 3)})
                        clock += length / SPEED
                    clock += .02
                glyphs.append({'x': x + pos.x_offset, 'd': d, 'strokes': pieces, 'end': round(clock, 3)})
            x += pos.x_advance
        words.append({'text': word, 'box': [round(v) for v in box], 'glyphs': glyphs})
        clock += .1
    out = ROOT / 'src/data/signature.json'
    out.write_text(json.dumps({'text': text, 'seconds': round(clock, 2), 'words': words}, separators=(',', ':')) + '\n')
    print(out, out.stat().st_size, 'bytes', round(clock, 2), 's', [w['box'] for w in words], sum(len(g['strokes']) for w in words for g in w['glyphs']))


main(sys.argv[1] if len(sys.argv) > 1 else 'Dineth Basura')
