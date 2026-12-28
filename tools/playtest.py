#!/usr/bin/env python3
"""ゲームを Mac の Chrome(画面なし・音なし)で開いて、自動で遊ばせ、写真とエラーと数字(fps など)を集める。

  ~/.local/venvs/ryokoshi/bin/python tools/playtest.py --hash "play&ch=1&auto&noinstall" --secs 300 --until-result --at 20,90 --names a,b

  --hash    アドレスの # の中身。 play(すぐ始める) ch=N(章) auto(自動で遊ぶ) rate=0.6(上手さ 0〜1) speed=3(早回し)
            diff=0〜2 party=4(4人そろえる) unlock allspells noinstall(はじめの画面を出さない)
  --secs    待つ長さ(秒)。--until-result を付けると、勝ち負けが決まったら そこで終わる
  --at      この秒で写真を撮る(例 "20,90")。--names で名前(例 "a,b")。写真は <out>-名前.jpg(_check/ の下・Git に入れない)
  --shots   --at を使わない時、等間隔で撮る枚数(0 = 撮らない)
  --size    画面の大きさ(既定 375x667 = 小さい iPhone)
  --page    開くページ(既定 index.html。むかしの版は classic/index.html)
  --eval    終わる前に JS を実行して結果を表示 / --before 始めてすぐ実行
  終わりに window.__stats(fps・draw call・進み具合 など)と RESULT(自動プレイの結果)と コンソールのエラーを表示。
  ※ 音は出ない(--mute-audio)。Mac の画面もつけない(headless)。
"""
import argparse, functools, http.server, json, os, socketserver, sys, threading, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"


class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *a):
        pass


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--hash", default="play&ch=1&auto&noinstall")
    ap.add_argument("--secs", type=float, default=20)
    ap.add_argument("--shots", type=int, default=0)
    ap.add_argument("--size", default="375x667")
    ap.add_argument("--out", default="_check/pt")
    ap.add_argument("--page", default="index.html")
    ap.add_argument("--eval", default="")
    ap.add_argument("--before", default="")
    ap.add_argument("--mobile", action="store_true", help="スマホのふり(タッチ・UA)")
    ap.add_argument("--at", default="")
    ap.add_argument("--names", default="")
    ap.add_argument("--until-result", action="store_true")
    a = ap.parse_args()

    from playwright.sync_api import sync_playwright

    out = ROOT / a.out
    out.parent.mkdir(parents=True, exist_ok=True)
    handler = functools.partial(NoCache, directory=str(ROOT))
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler) as srv:
        port = srv.server_address[1]
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        w, h = (int(x) for x in a.size.split("x"))
        with sync_playwright() as p:
            br = p.chromium.launch(executable_path=CHROME, headless=True,
                                   args=["--mute-audio", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"])
            ctx = br.new_context(viewport={"width": w, "height": h}, device_scale_factor=2 if a.mobile else 1,
                                 has_touch=a.mobile, is_mobile=a.mobile)
            page = ctx.new_page()
            errors, results = [], []

            def on_console(m):
                if m.type in ("error", "warning"):
                    loc = (m.location or {}).get("url", "")
                    # 音楽・空の絵は「あれば使う」物なので、無くても エラーに数えない
                    if "Failed to load resource" in m.text and ("/audio/" in loc or "/img/bg/" in loc):
                        return
                    if "GPU stall due to ReadPixels" in m.text or "GL Driver Message" in m.text:
                        return
                    errors.append(f"[{m.type}] {m.text}  {loc}")
                elif m.text.startswith("RESULT"):
                    results.append(m.text)
            page.on("console", on_console)
            page.on("pageerror", lambda e: errors.append(f"[pageerror] {e}"))
            page.goto(f"http://127.0.0.1:{port}/{a.page}#{a.hash}")
            t_start = time.time()
            page.wait_for_timeout(1500)
            if a.before:
                print("before:", page.evaluate(a.before))
            stats = lambda: page.evaluate("window.__stats ? JSON.stringify(window.__stats) : 'no stats'")
            done = lambda: a.until_result and page.evaluate("!!(window.__stats && window.__stats.result)")
            shots = []
            if a.at:
                ts = [float(x) for x in a.at.split(",")]
                names = a.names.split(",") if a.names else [str(i + 1) for i in range(len(ts))]
                shots = list(zip(ts, names))
            elif a.shots > 0:
                shots = [(a.secs * (i + 1) / a.shots, str(i + 1)) for i in range(a.shots)]
            while True:
                el = time.time() - t_start
                while shots and el >= shots[0][0]:
                    t, nm = shots.pop(0)
                    jpg = f"{out}-{nm}.jpg"
                    page.screenshot(path=jpg, type="jpeg", quality=82, scale="css")
                    print(f"shot {jpg}  {stats()}")
                if el >= a.secs or done():
                    break
                page.wait_for_timeout(250)
            print(f"end {time.time() - t_start:.0f}s  {stats()}")
            if a.until_result and shots:       # 早く終わった時も、最後の1枚は残す
                jpg = f"{out}-end.jpg"; page.screenshot(path=jpg, type="jpeg", quality=82, scale="css"); print("shot", jpg)
            if a.eval:
                print("eval:", page.evaluate(a.eval))
            for r in results:
                print(r)
            print("errors/warnings:", len(errors))
            for e in errors[:40]:
                print("  ", e[:500])
            sys.stdout.flush()
            try:
                page.goto("about:blank", timeout=5000)
            except Exception:
                pass

            def _kill():
                print("(ブラウザが閉じないので強制終了)"); sys.stdout.flush(); os._exit(0)
            watchdog = threading.Timer(10, _kill); watchdog.daemon = True; watchdog.start()
            try:
                br.close()
            except Exception:
                pass
            watchdog.cancel()
        srv.shutdown()


if __name__ == "__main__":
    main()
