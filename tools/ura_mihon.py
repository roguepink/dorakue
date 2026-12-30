#!/usr/bin/env python3
"""うらの まもの・ボスを 1枚に ならべて 写す(音なし・画面なし)。 python3 tools/ura_mihon.py 出力.jpg [名前,名前…]"""
import sys, threading, http.server, functools, base64, io
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent.parent
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
sv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=str(ROOT)))
threading.Thread(target=sv.serve_forever, daemon=True).start()
only = sys.argv[2].split(',') if len(sys.argv) > 2 else None
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args=['--mute-audio', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'])
    g = b.new_page(); g.on('pageerror', lambda e: print('エラー', e)); g.goto(f'http://127.0.0.1:{sv.server_address[1]}/tools/ura-mihon.html'); g.wait_for_function('window.ok', timeout=15000)
    im = []
    for kind, ids, w, h in (('enemy', 'ids', 420, 420), ('boss', 'bids', 1080, 1080)):
        for i in g.evaluate('window.' + ids):
            if only and i not in only: continue
            n, u = g.evaluate('a=>window.snap(...a)', [kind, i, w, h]); print(kind, i, round(n), '面'); im.append(Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB'))
    b.close()
rows, row, x = [], [], 0
for i in im:
    if x + i.width > 1290: rows.append(row); row, x = [], 0
    row.append(i); x += i.width + 8
rows.append(row); W = max(sum(i.width + 8 for i in r) for r in rows) - 8; Hh = sum(r[0].height + 8 for r in rows) - 8
o = Image.new('RGB', (W, Hh), '#0c0610'); y = 0
for r in rows:
    x = 0
    for i in r: o.paste(i, (x, y)); x += i.width + 8
    y += r[0].height + 8
o.save(sys.argv[1], quality=90)
