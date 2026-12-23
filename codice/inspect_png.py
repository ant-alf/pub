"""Read PNG alpha bounds without modifying generated image files."""
import json
import struct
import sys
import zlib
from pathlib import Path


def inspect(path):
    raw = Path(path).read_bytes()
    assert raw[:8] == b'\x89PNG\r\n\x1a\n'
    offset, compressed = 8, bytearray()
    while offset < len(raw):
        length = struct.unpack('>I', raw[offset:offset + 4])[0]
        kind = raw[offset + 4:offset + 8]
        chunk = raw[offset + 8:offset + 8 + length]
        if kind == b'IHDR':
            width, height, depth, color, _, _, interlaced = struct.unpack('>IIBBBBB', chunk)
        elif kind == b'IDAT':
            compressed.extend(chunk)
        offset += length + 12
    assert depth == 8 and color == 6 and not interlaced, (depth, color, interlaced)
    pixels = zlib.decompress(compressed)
    stride, previous, cursor = width * 4, bytearray(width * 4), 0
    bounds = {t: [width, height, -1, -1] for t in (0, 16, 128, 240)}
    transparent = 0
    for y in range(height):
        filtering = pixels[cursor]
        cursor += 1
        row = bytearray(pixels[cursor:cursor + stride])
        cursor += stride
        if filtering:
            for i in range(stride):
                left = row[i - 4] if i >= 4 else 0
                up = previous[i]
                corner = previous[i - 4] if i >= 4 else 0
                if filtering == 1:
                    predictor = left
                elif filtering == 2:
                    predictor = up
                elif filtering == 3:
                    predictor = (left + up) // 2
                else:
                    p = left + up - corner
                    a, b, c = abs(p - left), abs(p - up), abs(p - corner)
                    predictor = left if a <= b and a <= c else up if b <= c else corner
                row[i] = (row[i] + predictor) & 255
        for x, alpha in enumerate(row[3::4]):
            transparent += alpha == 0
            for threshold, box in bounds.items():
                if alpha > threshold:
                    box[0] = min(box[0], x)
                    box[1] = min(box[1], y)
                    box[2] = max(box[2], x)
                    box[3] = max(box[3], y)
        previous = row
    return {'file': str(path), 'width': width, 'height': height,
            'bytes': len(raw), 'transparent_percent': round(100 * transparent / (width * height), 2),
            'alpha_bounds': bounds}


if __name__ == '__main__':
    print(json.dumps([inspect(path) for path in sys.argv[1:]], indent=2))
