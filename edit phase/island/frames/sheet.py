# contact sheet for island: frame 0, shot beats, the hold + wash, the last 2 s; magenta 61% caption line
# usage: python3 sheet.py [norender] [prefix=s] [frames=a,b,c]
import sys,subprocess,os
from PIL import Image, ImageDraw
root=__import__('os').path.expanduser('~/Desktop/new channel')
base=[0,30,45,70,95,140,190,235,285,330,365,390,412,450,485,530,620,655,690,735,780,815,836,862,900,940,975,1010,1040,1075,1125,1180]
args=[a for a in sys.argv[1:] if a!='norender']
pfx=args[0] if args else 's'
fr=[int(x) for x in args[1].split(',')] if len(args)>1 else base
pre=root+'/edit phase/island/frames/'+pfx
env=dict(os.environ,REMOTION_TMP='/tmp/island_rtmp')
env.pop('ENTRY',None); env.pop('BRIDGE_ENTRY',None)
if 'norender' not in sys.argv:
    r=subprocess.run(['node','tools/stills.mjs','IslandShort',pre,','.join(map(str,fr)),'0.5'],cwd=root,capture_output=True,text=True,env=env)
    if r.returncode: print(r.stdout[-3000:],r.stderr[-3000:]); sys.exit(1)
    print('\n'.join(l for l in r.stdout.splitlines() if 'error' in l.lower())[:2000])
cols=8 if len(fr)>8 else len(fr);Wd,H=270,480;rows=(len(fr)+cols-1)//cols
S=Image.new('RGB',(cols*Wd,rows*(H+18)),'white');d=ImageDraw.Draw(S)
for i,f in enumerate(fr):
    im=Image.open(f'{pre}{f}.jpg').resize((Wd,H));x=(i%cols)*Wd;y=(i//cols)*(H+18)
    S.paste(im,(x,y+18));d.text((x+4,y+3),str(f),fill='black');d.line([(x,y+18+int(H*.6146)),(x+Wd,y+18+int(H*.6146))],fill=(255,0,255))
out=root+'/edit phase/island/frames/'+('sheet.jpg' if pfx=='s' else pfx+'_sheet.jpg')
S.save(out,quality=85)
print(len(fr),'frames ->',out)
