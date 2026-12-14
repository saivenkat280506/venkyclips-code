# contact sheet for the browser (three.js) build of modhera: frame 0, every line, the hold + board tip, the sunrise + beam, the last 2 s;
# magenta 61% caption line. Writes sheet_web.jpg (never touches the Blender sheet.jpg / thumbs / shots).
# usage: python3 sheet_web.py [norender] [prefix=w] [frames=a,b,c]
import sys,subprocess,os
from PIL import Image, ImageDraw
root=__import__('os').path.expanduser('~/Desktop/new channel')
base=[0,30,45,120,175,230,300,345,400,470,560,600,650,668,690,730,770,810,850,875,910,960,1020,1050,1095]
args=[a for a in sys.argv[1:] if a!='norender']
pfx=args[0] if args else 'w'
fr=[int(x) for x in args[1].split(',')] if len(args)>1 else base
pre=root+'/edit phase/modhera/frames/web/'+pfx
os.makedirs(os.path.dirname(pre),exist_ok=True)
env=dict(os.environ,REMOTION_TMP='/tmp/rtmp')
env.pop('ENTRY',None); env.pop('BRIDGE_ENTRY',None)
if 'norender' not in sys.argv:
    r=subprocess.run(['node','tools/stills.mjs','ModheraShort',pre,','.join(map(str,fr)),'0.5'],cwd=root,capture_output=True,text=True,env=env)
    if r.returncode: print(r.stdout[-3000:],r.stderr[-3000:]); sys.exit(1)
    print('\n'.join(l for l in r.stdout.splitlines() if 'error' in l.lower())[:2000])
cols=9 if len(fr)>9 else len(fr);Wd,H=270,480;rows=(len(fr)+cols-1)//cols
S=Image.new('RGB',(cols*Wd,rows*(H+18)),'white');d=ImageDraw.Draw(S)
for i,f in enumerate(fr):
    im=Image.open(f'{pre}{f}.jpg').resize((Wd,H));x=(i%cols)*Wd;y=(i//cols)*(H+18)
    S.paste(im,(x,y+18));d.text((x+4,y+3),str(f),fill='black');d.line([(x,y+18+int(H*.6146)),(x+Wd,y+18+int(H*.6146))],fill=(255,0,255))
out=root+'/edit phase/modhera/frames/'+('sheet_web.jpg' if pfx=='w' else 'sheet_web_'+pfx+'.jpg')
S.save(out,quality=85)
print(len(fr),'frames ->',out)
