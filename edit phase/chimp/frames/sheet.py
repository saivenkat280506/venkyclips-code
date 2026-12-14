# contact sheet for chimp: frame 0, every shot start + 8, mid-shot beats, the hold + block knock, the last 2 s; magenta 61% caption line
# usage: python3 sheet.py [norender] [prefix=s] [frames=a,b,c]
import sys,subprocess,os
from PIL import Image, ImageDraw
root=__import__('os').path.expanduser('~/Desktop/new channel')
# shot starts (story.ts SHOTS, printed via tsx): TOTAL 1175; hold 23.592-24.592 s = f708-738, knock f738+
shots=[0,36,83,110,159,237,320,396,420,442,510,569,658,692,753,808,833,879,963,1043]
mids=[20,45,100,140,215,290,370,480,540,620,708,722,737,745,760,790,860,920,1010,1115,1170]
args=[a for a in sys.argv[1:] if a!='norender']
pfx=args[0] if args else 's'
fr=[int(x) for x in args[1].split(',')] if len(args)>1 else sorted(set([0]+[s+8 for s in shots[1:]]+mids))
fs=','.join(map(str,fr))
pre=root+'/edit phase/chimp/frames/'+pfx
env=dict(os.environ,REMOTION_TMP='/tmp/chimp_rtmp')
env.pop('ENTRY',None); env.pop('BRIDGE_ENTRY',None)
if 'norender' not in sys.argv:
    r=subprocess.run(['node','tools/stills.mjs','ChimpShort',pre,fs,'0.5'],cwd=root,capture_output=True,text=True,env=env)
    if r.returncode: print(r.stdout[-3000:],r.stderr[-3000:]); sys.exit(1)
    print('\n'.join(l for l in r.stdout.splitlines() if 'error' in l.lower())[:2000])
cols=9 if len(fr)>9 else len(fr);Wd,H=216,384;rows=(len(fr)+cols-1)//cols
S=Image.new('RGB',(cols*Wd,rows*(H+18)),'white');d=ImageDraw.Draw(S)
for i,f in enumerate(fr):
    im=Image.open(f'{pre}{f}.jpg').resize((Wd,H));x=(i%cols)*Wd;y=(i//cols)*(H+18)
    S.paste(im,(x,y+18));d.text((x+4,y+3),str(f),fill='black');d.line([(x,y+18+int(H*.6146)),(x+Wd,y+18+int(H*.6146))],fill=(255,0,255))
out=root+'/edit phase/chimp/frames/'+('sheet.jpg' if pfx=='s' else pfx+'_sheet.jpg')
S.save(out,quality=85)
print(len(fr),'frames ->',out)
