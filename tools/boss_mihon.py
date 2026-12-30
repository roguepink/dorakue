#!/usr/bin/env python3
"""ボス・中ボスを 1枚に ならべて 写す(音なし・画面なし)。 python3 tools/boss_mihon.py 出力.jpg [名前,名前…] [1ますの大きさ] [形態]"""
import sys, threading, http.server, functools, base64, io, os
from pathlib import Path
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent.parent
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
sv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=str(ROOT)))
threading.Thread(target=sv.serve_forever, daemon=True).start()
only = sys.argv[2].split(',') if len(sys.argv) > 2 and sys.argv[2] else None
Z = int(sys.argv[3]) if len(sys.argv) > 3 else 380; ph = int(sys.argv[4]) if len(sys.argv) > 4 else 1
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--mute-audio', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'])
    g = b.new_page(); g.on('pageerror', lambda e: print('エラー', e)); g.on('console', lambda m: m.type in ('error', 'log') and print(m.text[:300]))
    g.goto(f'http://127.0.0.1:{sv.server_address[1]}/tools/boss-mihon.html'); g.wait_for_function('window.ok', timeout=15000)
    im = []
    if len(sys.argv) > 5: g.evaluate(f"window.act='{sys.argv[5]}';window.at={sys.argv[6] if len(sys.argv) > 6 else 0.3}")
    for i in (only or g.evaluate('window.ids')):
        for ry in ((0.0, 0.6) if only and len(only) < 3 else (0.35,)):
            n, name, u = g.evaluate('a=>window.snap(...a)', [i, Z, Z, ry, ph]); print(i, name, round(n), '面'); im.append(Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB'))
col = max(1, min(len(im), 1950 // (Z + 6))); W = Image.new('RGB', (col * (Z + 6), -(-len(im) // col) * (Z + 6)), '#0c0610')
for k, i in enumerate(im): W.paste(i, (k % col * (Z + 6), k // col * (Z + 6)))
W.save(sys.argv[1], quality=90); sys.stdout.flush(); os._exit(0)
