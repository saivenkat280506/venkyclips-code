# contact sheet for bellmove: frame 0, every shot start + 10, mid-shot beats, the hold + banner fall; magenta 61% caption line
# usage: python3 sheet.py [norender] [prefix=s] [frames=a,b,c]
import sys,subprocess,os
from PIL import Image, ImageDraw
root=__import__('os').path.expanduser('~/Desktop/new channel')
# shot starts (story.ts SHOTS): 0 35 90 142 246 324 393 455 525 583 688 802 879 952 1016 1056 1115 (TOTAL 1238)
shots=[0,35,90,142,246,324,393,455,525,583,688,802,879,952,1016,1056,1115]
mids=[20,40,60,100,200,300,360,420,500,560,640,740,771,786,800,812,830,840,920,990,1035,1090,1180,1230]
ends=[b-3 for b in shots[1:]+[1238]]
args=[a for a in sys.argv[1:] if a!='norender']
pfx=args[0] if args else 's'
fr=[int(x) for x in args[1].split(',')] if len(args)>1 else sorted(set([0]+[s+10 for s in shots[1:]]+mids+ends))
fs=','.join(map(str,fr))
pre=root+'/edit phase/bellmove/frames/'+pfx
env=dict(os.environ,REMOTION_TMP='/tmp/rtmp')
if 'norender' not in sys.argv: subprocess.run(['node','tools/stills.mjs','BellmoveShort',pre,fs,'0.5'],cwd=root,check=True,capture_output=True,env=env)
cols=9 if len(fr)>9 else len(fr);Wd,H=216,384;rows=(len(fr)+cols-1)//cols
S=Image.new('RGB',(cols*Wd,rows*(H+18)),'white');d=ImageDraw.Draw(S)
for i,f in enumerate(fr):
    im=Image.open(f'{pre}{f}.jpg').resize((Wd,H));x=(i%cols)*Wd;y=(i//cols)*(H+18)
    S.paste(im,(x,y+18));d.text((x+4,y+3),str(f),fill='black');d.line([(x,y+18+int(H*.6146)),(x+Wd,y+18+int(H*.6146))],fill=(255,0,255))
out=root+'/edit phase/bellmove/frames/'+('sheet.jpg' if pfx=='s' else pfx+'_sheet.jpg')
S.save(out,quality=85)
print(len(fr),'frames ->',out)
