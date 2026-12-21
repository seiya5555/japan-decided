"""Assembles the presentation video (1920x1080, Japanese narration + captions) from docs/video/pitch.
Inputs: scenes.json, raw-<id>/ clips + offsets.json (web/scripts/record_pitch.mjs),
n_<id>.mp3 narration + narration.json (word timings) from ElevenLabs.
Run: python3 scripts/make_pitch_video.py  → docs/video/komatta-pitch.mp4"""
import json, subprocess, glob, html
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
B = ROOT / "docs/video/pitch"
import os
# SHORT=1 builds the short cut: the presenter covers the problem and the build story, so those scenes are dropped.
SHORT = os.environ.get("SHORT") == "1"
DROP = {"problem", "help", "install", "tech"} if SHORT else set()
OUT = ROOT / ("docs/video/komatta-pitch-short.mp4" if SHORT else "docs/video/komatta-pitch.mp4")
SC = [x for x in json.load(open(B / "scenes.json")) if x["id"] not in DROP]
OFF = json.load(open(B / "offsets.json"))
NAR = json.load(open(B / "narration.json"))
LEAD, TAIL = 0.35, 0.7
# Which sentence end switches a two-caption scene to its second caption.
SWITCH = {"tax": 1, "trash": 1, "allergy": 0, "tech": 1}
def length(s): return round(max(s["dur"], LEAD + NAR[s["id"]]["dur"] + TAIL), 2)
QR = ROOT / "docs/img/qr-demo.png"
import base64
qr64 = base64.b64encode(QR.read_bytes()).decode()

# Noto Serif JP (bold/black Mincho) from Google Fonts, downloaded once into docs/video/pitch/fonts.
import urllib.request, re as _re
FD = B / "fonts"
def ensure_font():
    css = FD / "fonts.css"
    if css.exists(): return
    FD.mkdir(exist_ok=True)
    ua = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36"}
    src = urllib.request.urlopen(urllib.request.Request("https://fonts.googleapis.com/css2?family=Noto+Serif+JP:wght@700;900&display=swap", headers=ua)).read().decode()
    for u in sorted(set(_re.findall(r"https://[^)]+\.woff2", src))):
        f = FD / u.rsplit("/", 1)[1]
        if not f.exists(): f.write_bytes(urllib.request.urlopen(urllib.request.Request(u, headers=ua)).read())
        src = src.replace(u, f.name)
    css.write_text(src)
ensure_font()

CSS = """body{margin:0;width:1920px;height:1080px;background:radial-gradient(circle at 95% 5%,#e6defc 0,transparent 35%),radial-gradient(circle at 0 100%,#fde3d6 0,transparent 30%),#f5f2ec;font-family:'Noto Serif JP','Hiragino Mincho ProN',serif;color:#1c1917;position:relative;overflow:hidden}
.logo{display:flex;align-items:center;gap:16px;font-weight:700}.mark{border-radius:22%;background:#23398f;display:flex;align-items:center;justify-content:center}.dot{border-radius:50%;background:#d1352b}
.cap{font-size:60px;line-height:1.42;font-weight:900;word-break:keep-all;overflow-wrap:anywhere}"""
def logo(px):
    return f'<div class="logo" style="font-size:{px}px"><div class="mark" style="width:{px*1.5}px;height:{px*1.5}px"><div class="dot" style="width:{px*.66}px;height:{px*.66}px"></div></div>Komatta <span style="font-size:{px*.62}px;color:#23398f">困った</span></div>'
def wbr(t): return html.escape(t).replace("|", "<wbr>")  # "|" in scenes.json marks where a line may break
def panel(s, cap=None):
    c = s.get("card")
    if c == "title":
        return f'<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center">{logo(96)}<div style="margin-top:64px;font-size:76px;font-weight:900;letter-spacing:-1px">日本で困ったら、一行打つだけ。</div><div style="margin-top:30px;font-size:32px;color:#57534e">Stuck in Japan? Just type one line.</div></div>'
    if c == "problem":
        return f'''<div style="position:absolute;left:160px;top:90px">{logo(36)}</div><div style="position:absolute;left:160px;top:300px;width:1600px">
<div style="font-size:32px;font-weight:700;color:#c2362c;letter-spacing:2px">課題</div>
<div class="cap" style="margin-top:24px;font-size:72px">困ったとき、情報はある。<br>足りないのは「どれを開くか」と、<br>開いた先で「読めない・頼めない」こと。</div>
<div style="margin-top:44px;font-size:34px;color:#57534e">2026年：免税は「あとで返金」へ（11月）・出国税は3,000円に（7月）</div></div>'''
    if c == "end":
        return f'''<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:120px">
<div>{logo(80)}<div style="margin-top:50px;font-size:64px;font-weight:900">日本で困ったら、<br>一行打つだけ。</div><div style="margin-top:36px;font-size:34px;color:#57534e">japan-decided-app.vercel.app</div></div>
<div style="background:#fff;border-radius:36px;padding:28px;box-shadow:0 30px 70px rgba(30,20,10,.15)"><img src="data:image/png;base64,{qr64}" style="width:420px;height:420px;display:block"><div style="text-align:center;font-size:28px;margin-top:10px;font-weight:700">いま触ってみてください</div></div></div>'''
    return f'''<div style="position:absolute;left:120px;top:90px">{logo(36)}</div>
<div style="position:absolute;left:120px;top:320px;width:920px"><div style="font-size:32px;font-weight:700;color:#c2362c;letter-spacing:2px">{html.escape(s["kick"])}</div>
<div class="cap" style="margin-top:26px">{wbr(cap)}</div></div>
<div style="position:absolute;left:1150px;top:30px;width:625px;height:1020px;border-radius:44px;background:#fff;box-shadow:0 30px 70px rgba(30,20,10,.18)"></div>'''

jobs = []
for s in SC:
    caps = s.get("caps") or [None]
    for k, c in enumerate(caps):
        jobs.append((f"p_{s['id']}_{k}.png", f"<html><head><meta charset=utf-8><link rel=stylesheet href=fonts/fonts.css><style>{CSS}</style></head><body>{panel(s, c)}</body></html>"))
json.dump(jobs, open(B / "panels.json", "w"), ensure_ascii=False)
js = f"""const {{chromium}}=require('playwright');const fs=require('fs');(async()=>{{const b=await chromium.launch();const p=await b.newPage({{viewport:{{width:1920,height:1080}}}});
for(const [f,h] of JSON.parse(fs.readFileSync('{B}/panels.json','utf8'))){{fs.writeFileSync('{B}/'+f+'.html',h);await p.goto('file://{B}/'+f+'.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);await p.screenshot({{path:'{B}/'+f}});}}await b.close();}})();"""
subprocess.run(["node", "-e", js], cwd=ROOT / "web", check=True)

def run(*a): subprocess.run(["ffmpeg", "-loglevel", "error", "-y", *a], check=True)
segs = []
for s in SC:
    L = length(s); caps = s.get("caps") or [None]
    cut = [L] if len(caps) == 1 else [LEAD + NAR[s["id"]]["ends"][SWITCH[s["id"]]] + 0.15, L]
    lst = B / f"c_{s['id']}.txt"
    with open(lst, "w") as f:
        t = 0
        for k in range(len(caps)):
            f.write(f"file 'p_{s['id']}_{k}.png'\nduration {cut[k]-t:.3f}\n"); t = cut[k]
        f.write(f"file 'p_{s['id']}_{len(caps)-1}.png'\n")
    seg = B / f"seg_{s['id']}.mp4"
    sil = ["-i", str(B / f"n_{s['id']}.mp3")]
    au = f"[1:a]adelay={int(LEAD*1000)}:all=1,aresample=48000,aformat=channel_layouts=stereo,apad,atrim=0:{L}[a]"
    if "card" in s:
        run("-f", "concat", "-safe", "0", "-i", str(lst), *sil, "-filter_complex", f"[0:v]fps=30,format=yuv420p,trim=0:{L}[v];{au}", "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "20", "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-t", str(L), str(seg))
    else:
        clip = glob.glob(str(B / f"raw-{s['id']}" / "*.webm"))[0]
        run("-f", "concat", "-safe", "0", "-i", str(lst), *sil, "-i", clip, "-filter_complex",
            f"[0:v]fps=30,format=yuv420p[bg];[2:v]trim=start={OFF[s['id']]:.3f},setpts=PTS-STARTPTS,fps=30,scale=585:996,tpad=stop_mode=clone:stop_duration=5,trim=0:{L}[ph];[bg][ph]overlay=1170:42,trim=0:{L}[v];{au}",
            "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "20", "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-t", str(L), str(seg))
    segs.append(seg)
with open(B / "segs.txt", "w") as f:
    for s in segs: f.write(f"file '{s.name}'\n")
run("-f", "concat", "-safe", "0", "-i", str(B / "segs.txt"), "-c", "copy", "-movflags", "+faststart", str(OUT))
print(OUT, sum(length(s) for s in SC), "s")
