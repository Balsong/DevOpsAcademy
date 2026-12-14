"""Generate code-native terminal app icons using the PNG file format."""
import struct
import zlib
from pathlib import Path


def png(size, maskable=False):
    rows = bytearray()
    scale = size / 512
    lines = [(175, 186, 245, 256), (245, 256, 175, 326), (285, 326, 350, 326)]
    for y in range(size):
        rows.append(0)
        for x in range(size):
            u, v = x / scale, y / scale
            white = False
            for ax, ay, bx, by in lines:
                t = max(0, min(1, ((u-ax)*(bx-ax)+(v-ay)*(by-ay))/((bx-ax)**2+(by-ay)**2)))
                if (u-ax-t*(bx-ax))**2+(v-ay-t*(by-ay))**2 < 13**2:
                    white = True
            rows.extend((255, 255, 255) if white else (39, 75, 200))
    def chunk(kind, data):
        return struct.pack('!I',len(data))+kind+data+struct.pack('!I',zlib.crc32(kind+data)&0xffffffff)
    return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('!2I5B',size,size,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(bytes(rows)))+chunk(b'IEND',b'')


out=Path(__file__).resolve().parents[1]/'public/icons'
out.mkdir(parents=True,exist_ok=True)
for name,size in [('icon-192.png',192),('icon-512.png',512),('maskable-512.png',512)]:
    (out/name).write_bytes(png(size))
