# contact sheet for eggnog: frame 0, every shot start + 12, mid-shot beats, the hold; magenta 61% caption line
import re,sys,subprocess
from PIL import Image, ImageDraw
root=__import__('os').path.expanduser('~/Desktop/new channel')
src=open(root+'/src/videos/eggnog/timing.ts').read()
LT=[float(x) for x in re.search(r'LINE_T = \[([^\]]*)\]',src).group(1).split(',')]
F=lambda t: round(t*30)
shots=[0,98,149,229,268,333,394,429,490,581,637,667,705,754,779,972,1050]
mids=[36,60,300,647,655,795,815,835,900,1120,1165]
fr=sorted(set([0]+[s+12 for s in shots[1:]]+mids)); fs=','.join(map(str,fr))
pre=root+'/edit phase/eggnog/frames/s'
if 'norender' not in sys.argv: subprocess.run(['node','tools/stills.mjs','EggnogShort',pre,fs,'0.5'],cwd=root,check=True,capture_output=True)
cols=7;Wd,H=216,384;rows=(len(fr)+cols-1)//cols
S=Image.new('RGB',(cols*Wd,rows*(H+18)),'white');d=ImageDraw.Draw(S)
for i,f in enumerate(fr):
    im=Image.open(f'{pre}{f}.jpg').resize((Wd,H));x=(i%cols)*Wd;y=(i//cols)*(H+18)
    S.paste(im,(x,y+18));d.text((x+4,y+3),str(f),fill='black');d.line([(x,y+18+int(H*.6146)),(x+Wd,y+18+int(H*.6146))],fill=(255,0,255))
S.save(root+'/edit phase/eggnog/frames/sheet.jpg',quality=85)
print(len(fr),'frames')
