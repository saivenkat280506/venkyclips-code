# contact sheet for kfcjapan: frame 0, every shot start + 12, mid-shot beats, the hold; magenta 61% caption line
# usage: python3 sheet.py [norender]
import sys,subprocess
from PIL import Image, ImageDraw
root=__import__('os').path.expanduser('~/Desktop/new channel')
# shot starts (story.ts SHOTS): 0 35 75 109 191 240 365 447 497 600 636 801 825 936 1029
shots=[0,35,75,109,191,240,365,447,497,600,636,801,825,936,1029]
mids=[20,160,300,345,410,560,700,735,750,770,790,880,900,1000,1100,1160]
ends=[b-3 for b in shots[1:]+[1179]]
fr=sorted(set([0]+[s+12 for s in shots[1:]]+mids+ends)); fs=','.join(map(str,fr))
pre=root+'/edit phase/kfcjapan/frames/s'
if 'norender' not in sys.argv: subprocess.run(['node','tools/stills.mjs','KfcjapanShort',pre,fs,'0.5'],cwd=root,check=True,capture_output=True)
cols=9;Wd,H=216,384;rows=(len(fr)+cols-1)//cols
S=Image.new('RGB',(cols*Wd,rows*(H+18)),'white');d=ImageDraw.Draw(S)
for i,f in enumerate(fr):
    im=Image.open(f'{pre}{f}.jpg').resize((Wd,H));x=(i%cols)*Wd;y=(i//cols)*(H+18)
    S.paste(im,(x,y+18));d.text((x+4,y+3),str(f),fill='black');d.line([(x,y+18+int(H*.6146)),(x+Wd,y+18+int(H*.6146))],fill=(255,0,255))
S.save(root+'/edit phase/kfcjapan/frames/sheet.jpg',quality=85)
print(len(fr),'frames')
