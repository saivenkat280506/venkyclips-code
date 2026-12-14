# contact sheet for dam: frame 0, A[i]+20, mid-shot cuts, one hold frame; magenta 61% line
import re,sys,subprocess,os
from PIL import Image, ImageDraw
root=__import__('os').path.expanduser('~/Desktop/new channel')
src=open(root+'/src/videos/dam/timing.ts').read()
W=[(float(a),c,int(d)) for a,b,c,d in re.findall(r'\[([\d.]+), ([\d.]+), "([^"]*)", (\d+)\]',src)]
LT=[float(x) for x in re.search(r'LINE_T = \[([^\]]*)\]',src).group(1).split(',')]
F=lambda t: round(t*30); A=[0]+[F(t)-2 for t in LT[1:]]
n=lambda w: re.sub(r"[^a-z0-9']","",w.lower())
wl=lambda l,w:[x[0] for x in W if x[2]==l and n(x[1])==n(w)][0]
mids=[F(1.3)+6,F(wl(0,'three.'))-3,F(wl(1,'burst'))-2,F(wl(2,'sixty'))+24,F(wl(3,'never'))-2,F(wl(4,'sink'))-2,F(wl(5,'teaspoons?'))-3,F(wl(6,'sinks'))+8,F(wl(7,'hole')),F(wl(8,'boss'))-2,F(wl(9,'pours,'))-2,F(wl(10,'now')),1214,F(wl(11,'closed.'))-3,F(wl(12,'floats.'))-4,F(wl(15,'wrote'))+20,1765]
fr=sorted(set([0]+[a+20 for a in A]+mids)); fs=','.join(map(str,fr))
pre=root+'/edit phase/dam/frames/c'
if 'norender' not in sys.argv: subprocess.run(['node','tools/stills.mjs','DamShort',pre,fs,'0.5'],cwd=root,check=True,capture_output=True)
cols=8;Wd,H=216,384;rows=(len(fr)+cols-1)//cols
S=Image.new('RGB',(cols*Wd,rows*(H+18)),'white');d=ImageDraw.Draw(S)
for i,f in enumerate(fr):
    im=Image.open(f'{pre}{f}.jpg').resize((Wd,H));x=(i%cols)*Wd;y=(i//cols)*(H+18)
    S.paste(im,(x,y+18));d.text((x+4,y+3),str(f),fill='black');d.line([(x,y+18+int(H*.6146)),(x+Wd,y+18+int(H*.6146))],fill=(255,0,255))
S.save(root+'/edit phase/dam/frames/sheet.jpg',quality=85)
