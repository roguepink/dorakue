#!/usr/bin/env python3
"""ノブさんだけが開ける「試し版」の写しを _check/tameshi/ に作る(本物は さわらない)。
試し版の置き場では動かない物(ホーム画面に入れる案内・電波なしの仕組み・おくるボタン)だけ外す。
使い方: python3 tools/tameshi.py"""
import re, shutil, subprocess, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
out = root / '_check' / 'tameshi'
if out.exists(): shutil.rmtree(out)
skip = ('tools/', 'docs/', '.github/', 'shots/')
skipf = {'sw.js', 'manifest.webmanifest', 'install.js', 'CLAUDE.md', 'README.md', '.gitignore', 'js/stg/README.md', 'cover.jpg',
         'icon-512.png', 'maskable-512.png'}
for f in subprocess.check_output(['git', 'ls-files', '-z'], cwd=root).decode().split('\0'):
    if not f or f.startswith(skip) or f in skipf: continue
    p = out / f; p.parent.mkdir(parents=True, exist_ok=True); shutil.copyfile(root / f, p)

def sub(s, pat, rep, n=1, flags=re.S):
    s, k = re.subn(pat, lambda m: rep, s, flags=flags)
    assert k == n, (pat, k)
    return s

SETSUMEI = ('<meta name="claude:search" content="ゆうしゃの たいれつ の試し版。勇者の隊が空を飛ぶ、スマホ縦向きの3Dシューティングゲーム。'
            '指ですべらせて動き、敵をロックオンして光の矢を放つ。10の面とボス、村での強化がある。">')
sw = r"if \('serviceWorker' in navigator.*?\n\}\n(?=</script>)"
s = (out / 'index.html').read_text()
s = sub(s, r'<link rel="manifest"[^>]*>\n', '')
s = sub(s, r'<!-- LINE などに.*?(?=<link rel="stylesheet")', '')
s = sub(s, r'<title>ゆうしゃの たいれつ</title>', '<title>ゆうしゃの たいれつ(ためし)</title>\n' + SETSUMEI)
s = sub(s, sw, '')
s = sub(s, r'<script>\n  // はじめの画面\(Google Play.*?(?=<script type="module")', '')
s = sub(s, r'</head>', '<style>#rShare,#oShare{display:none!important}</style>\n</head>')
s = sub(s, r'href="classic/"', 'href="classic/index.html"')
(out / 'index.html').write_text(s)
h = (out / 'hashiru.html').read_text()
h = sub(h, r'<link rel="manifest"[^>]*>\n', ''); h = sub(h, sw, '')
h = sub(h, r'href="classic/"', 'href="classic/index.html"')
(out / 'hashiru.html').write_text(h)
c = (out / 'classic/index.html').read_text()
c = sub(c, r"location\.href='\.\./'", "location.href='../index.html'")
(out / 'classic/index.html').write_text(c)
m = (out / 'js/stg/mura.js').read_text()
m = sub(m, r'data-v="classic/"', 'data-v="classic/index.html"')
(out / 'js/stg/mura.js').write_text(m)
v = (out / 'js/stg/save.js').read_text()      # 試し版は どの面・うらステージも すぐ えらべる
v = sub(v, r"const unlockAll = hashFlag\('unlock'\);", 'const unlockAll = true;')
(out / 'js/stg/save.js').write_text(v)
fs = [p for p in out.rglob('*') if p.is_file()]
print(len(fs), 'こ', round(sum(p.stat().st_size for p in fs) / 1e6, 1), 'MB', out)
