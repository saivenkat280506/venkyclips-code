"""Shortlist the best cover frames of a finished video.
python3 tools/cover_pick.py <video.mp4> <out_sheet.jpg> [count]
Scores every 0.25 s (skipping the first 2 s and last 3 s) on sharpness, colour and stillness
(a frame that barely changes from its neighbours is not mid-transition or motion-blurred),
keeps the top frames at least 3 s apart, and tiles them with their times for a human pick."""
import sys,subprocess,json
import numpy as np
from PIL import Image,ImageDraw,ImageFont
src,out=sys.argv[1],sys.argv[2];K=int(sys.argv[3]) if len(sys.argv)>3 else 12
FPS,W=4,240
dur=float(json.loads(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','json',src],capture_output=True,text=True,check=True).stdout)['format']['duration'])
raw=subprocess.run(['ffmpeg','-v','error','-i',src,'-vf',f'fps={FPS},scale={W}:-2','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True,check=True).stdout
vw,vh=map(int,subprocess.run(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=width,height','-of','csv=p=0',src],capture_output=True,text=True,check=True).stdout.strip().split(',')[:2])
H=vh*W//vw;H+=H%2   # matches ffmpeg's scale=W:-2
f=np.frombuffer(raw,np.uint8)[:len(raw)//(W*H*3)*W*H*3].reshape(-1,H,W,3).astype(np.float32)
g=f.mean(3)
sharp=np.array([(np.abs(np.diff(x,axis=0)).mean()+np.abs(np.diff(x,axis=1)).mean()) for x in g])
rg=f[...,0]-f[...,1];yb=.5*(f[...,0]+f[...,1])-f[...,2]
colour=np.sqrt(rg.std((1,2))**2+yb.std((1,2))**2)+.3*np.sqrt(rg.mean((1,2))**2+yb.mean((1,2))**2)
d=np.abs(np.diff(g,axis=0)).mean((1,2));move=np.maximum(np.r_[d[0],d],np.r_[d,d[-1]])
z=lambda a:(a-a.mean())/(a.std()+1e-6)
score=z(sharp)+z(colour)-1.5*z(move)
t=np.arange(len(f))/FPS;score[(t<2)|(t>dur-3)]=-1e9
pick=[]
for i in np.argsort(-score):
    if score[i]<-1e8 or len(pick)==K: break
    if all(abs(t[i]-t[j])>=3 for j in pick): pick.append(i)
pick.sort()
times=[round(float(t[i]),2) for i in pick]
# full-size frames for the sheet so faces and captions can be judged
TW=360;tiles=[]
for s in times:
    p=subprocess.run(['ffmpeg','-v','error','-ss',str(s),'-i',src,'-frames:v','1','-vf',f'scale={TW}:-2','-f','image2pipe','-vcodec','png','-'],capture_output=True,check=True).stdout
    import io;tiles.append(Image.open(io.BytesIO(p)).convert('RGB'))
th=tiles[0].height;cols=4;rows=(len(tiles)+cols-1)//cols
sheet=Image.new('RGB',(cols*TW,rows*th),'black');dr=ImageDraw.Draw(sheet)
try: font=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf',36)
except OSError: font=ImageFont.load_default()
for k,(im,s) in enumerate(zip(tiles,times)):
    x,y=k%cols*TW,k//cols*th;sheet.paste(im,(x,y))
    dr.rectangle([x,y,x+130,y+48],fill='black');dr.text((x+8,y+4),f'{s}s',fill='yellow',font=font)
sheet.save(out,quality=90)
print(out);print('candidates (s):',' '.join(map(str,times)))
