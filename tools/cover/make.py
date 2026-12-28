#!/usr/bin/env python3
"""LINE などに貼ったときに出る紹介画像(cover.jpg 1280x720)を作りなおす。
  ~/.local/venvs/ryokoshi/bin/python tools/cover/make.py
画面は出さない・音も出さない。字や色は cover.html を直す。絵は cover_src.jpg(Flow で作った横長の絵)。
"""
from pathlib import Path
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=CHROME, headless=True, args=["--mute-audio"])
    p = b.new_page(viewport={"width": 1280, "height": 720})
    p.goto("file://" + str(HERE / "cover.html"))
    p.wait_for_timeout(500)
    p.locator("#c").screenshot(path=str(HERE.parent.parent / "cover.jpg"), type="jpeg", quality=86)
    b.close()
print("cover.jpg を作りました")
