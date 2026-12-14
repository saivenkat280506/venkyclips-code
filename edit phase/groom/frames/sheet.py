# contact sheet for groom: frame 0, every shot start + 10, mid-shot beats, the hold + banner fall; magenta 61% caption line
# usage: python3 sheet.py [norender] [prefix=s] [frames=a,b,c]
import sys,subprocess,os
from PIL import Image, ImageDraw
root=__import__('os').path.expanduser('~/Desktop/new channel')
# shot starts (story.ts SHOTS): (TOTAL 1150); hold 24.716-25.716 s = f742-771, roll-up f770-779
shots=[0,36,92,137,175,229,294,357,399,456,498,563,622,677,821,884,946,1013]
mids=[20,45,60,110,200,330,420,530,600,650,712,730,748,762,776,790,805,850,910,975,990,1060,1120]
ends=[b-3 for b in shots[1:]+[1150]]
args=[a for a in sys.argv[1:] if a!='norender']
pfx=args[0] if args else 's'
fr=[int(x) for x in args[1].split(',')] if len(args)>1 else sorted(set([0]+[s+8 for s in shots[1:]]+mids))
fs=','.join(map(str,fr))
pre=root+'/edit phase/groom/frames/'+pfx
env=dict(os.environ,REMOTION_TMP='/tmp/groom_rtmp')
if 'norender' not in sys.argv: subprocess.run(['node','tools/stills.mjs','GroomShort',pre,fs,'0.5'],cwd=root,check=True,capture_output=True,env=env)
cols=9 if len(fr)>9 else len(fr);Wd,H=216,384;rows=(len(fr)+cols-1)//cols
S=Image.new('RGB',(cols*Wd,rows*(H+18)),'white');d=ImageDraw.Draw(S)
for i,f in enumerate(fr):
    im=Image.open(f'{pre}{f}.jpg').resize((Wd,H));x=(i%cols)*Wd;y=(i//cols)*(H+18)
    S.paste(im,(x,y+18));d.text((x+4,y+3),str(f),fill='black');d.line([(x,y+18+int(H*.6146)),(x+Wd,y+18+int(H*.6146))],fill=(255,0,255))
out=root+'/edit phase/groom/frames/'+('sheet.jpg' if pfx=='s' else pfx+'_sheet.jpg')
S.save(out,quality=85)
print(len(fr),'frames ->',out)
