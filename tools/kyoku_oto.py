#!/usr/bin/env python3
"""曲(mp3)の 音の大きさを、作り直さずに 変える(長さも つなぎ目も そのまま)。 python3 tools/kyoku_oto.py 段 ファイル…  1段 = 1.5dB。-4 で 6dB 小さく
   iPhone は ページから 音楽の大きさを 変えられないので、ファイルの方を 効果音に 合わせて 小さくしておく。"""
import sys
BR = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]; SR = [44100, 48000, 32000]
def getb(d, p, n): return (int.from_bytes(d[p >> 3:(p >> 3) + 5], 'big') >> (40 - (p & 7) - n)) & ((1 << n) - 1)
def setb(d, p, n, v):
    i = p >> 3; x = int.from_bytes(d[i:i + 5], 'big'); s = 40 - (p & 7) - n; m = ((1 << n) - 1) << s; d[i:i + 5] = ((x & ~m) | (v << s)).to_bytes(5, 'big')
step = int(sys.argv[1])
for f in sys.argv[2:]:
    d = bytearray(open(f, 'rb').read()); i = 0; n = 0
    if d[:3] == b'ID3': i = 10 + (d[6] << 21 | d[7] << 14 | d[8] << 7 | d[9])
    while i + 4 < len(d):
        if d[i] != 255 or d[i + 1] & 0xFE != 0xFA: sys.exit(f'{f}: {i} 読めない形') if d[i:i + 3] != b'TAG' else None; break
        assert d[i + 1] & 1, 'CRC つきは まだ できない'
        ln = 144000 * BR[d[i + 2] >> 4] // SR[(d[i + 2] >> 2) & 3] + ((d[i + 2] >> 1) & 1); ch = 1 if d[i + 3] >> 6 == 3 else 2
        if b'Xing' not in d[i:i + 48] and b'Info' not in d[i:i + 48]:
            p = (i + 4) * 8 + (18 if ch == 1 else 20)
            for _ in range(2 * ch):
                g = getb(d, p + 21, 8); setb(d, p + 21, 8, max(0, min(255, g + step * 1)) if g else 0); p += 59
            n += 1
        i += ln
    open(f, 'wb').write(d); print(f, n, 'こま')
