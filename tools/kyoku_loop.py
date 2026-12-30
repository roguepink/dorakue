#!/usr/bin/env python3
"""曲を「切れ目なく くりかえせる形」にする: 頭と おわりの無音・だんだん小さくなる所を取り、
曲の中の よく似た2か所(拍の頭)で つなぐ。さいごの1秒は 頭の直前の音と まぜてあるので、おわり→頭が つながる。
使い方: kyoku_loop.py 出す場所 もとの曲.mp3 …   (音は鳴らさない)"""
import sys, subprocess, pathlib, numpy as np, librosa
SR = 44100; X = 1.0
def load(p):
    a = np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',str(p),'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,'f4').reshape(-1,2)
    return a.astype('f8')
def db(m, n=4410): k=len(m)//n; return 20*np.log10(np.sqrt((m[:k*n].reshape(k,-1)**2).mean(1))+1e-9)
out = pathlib.Path(sys.argv[1]); out.mkdir(exist_ok=True)
for p in map(pathlib.Path, sys.argv[2:]):
    a = load(p); m = a.mean(1); e = db(m); med = np.median(e)
    sm = np.convolve(e, np.ones(10)/10, 'same'); loud = np.where(sm > med-7)[0]
    t0, t1 = loud[0]/10, loud[-1]/10
    H = 512; y = m.astype('f4')
    C = np.vstack([librosa.feature.chroma_cqt(y=y, sr=SR, hop_length=H), librosa.power_to_db(librosa.feature.melspectrogram(y=y, sr=SR, hop_length=H, n_mels=32))/40])
    C = (C - C.mean(1,keepdims=True))/(C.std(1,keepdims=True)+1e-6)
    beats = librosa.beat.beat_track(y=y, sr=SR, hop_length=H, units='frames')[1]
    fps = SR/H; W = int(3*fps); best = None
    S = [b for b in beats if max(t0, 0)+X+0.05 <= b/fps <= t0+22]
    E = [b for b in beats if max(t1-24, t1*0.55) <= b/fps <= t1-0.3]
    if len(S) < 3: S = [int((t0+X+0.05)*fps)]
    for s in S:   # 長く のこるほうを えらぶ
        for q in [q for q in E if (q-s)/fps >= 20]:
            w0 = min(W, s); A = C[:, s-w0:s+W]; B = C[:, q-w0:q+W]
            n = min(A.shape[1], B.shape[1], int(w0+max(0,(t1*fps-q))))       # だんだん小さくなる所は くらべない
            A, B = A[:, :n], B[:, :n]
            r = (A*B).sum()/np.sqrt((A*A).sum()*(B*B).sum()+1e-9) - 0.008*(s/fps-t0) - 0.008*(t1-q/fps)
            if best is None or r > best[0]: best = (r, s, q)
    if best[0] < 0.3 and len(sys.argv) == 3:      # よく似た所が 見つからない曲は もっと 広く さがす(1曲ずつ 作る時)
        for s in [b for b in beats if X+0.1 <= b/fps <= t1-30]:
            for q in [q for q in beats if (q-s)/fps >= 34 and q/fps <= t1-1]:
                w0 = min(W, s); A = C[:, s-w0:s+W]; B = C[:, q-w0:q+W]; n = min(A.shape[1], B.shape[1]); A, B = A[:, :n], B[:, :n]
                r = (A*B).sum()/np.sqrt((A*A).sum()*(B*B).sum()+1e-9) - 0.002*(60-(q-s)/fps)
                if r > best[0]: best = (r, s, q)
    r, s, q = best; s, q = s*H, q*H; L = int(0.06*SR); n = int(X*SR)
    ref = m[s-n:s]; c = [np.dot(ref, m[q-n+d:q+d]) for d in range(-L, L, 4)]; q += -L + 4*int(np.argmax(c))
    k = np.linspace(0, 1, n)[:, None]; body = a[s:q].copy(); body[-n:] = body[-n:]*np.cos(k*np.pi/2)**(1 if r < .6 else 2) + a[s-n:s]*np.sin(k*np.pi/2)**(1 if r < .6 else 2)
    g = 10**((-14.5 - 20*np.log10(np.sqrt((body**2).mean()))) / 20); body *= min(g, 0.97/np.abs(body).max())
    f = out/p.name
    subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','128k','-map_metadata','-1',str(f)], input=body.astype('f4').tobytes(), check=True)
    d = db(np.concatenate([body, body]).mean(1)); j = len(body)//4410
    print(f'{p.name}: もと{len(a)/SR:.1f}秒 → {len(body)/SR:.1f}秒 頭{s/SR:.1f} おわり{q/SR:.1f} 似ぐあい{r:.2f} つなぎ目の大きさ{d[j-10:j+10].min():.0f}〜{d[j-10:j+10].max():.0f}dB(ふだん{np.median(d):.0f}) いちばん小さい所{np.convolve(d,np.ones(5)/5,"valid").min():.0f}', flush=True)
