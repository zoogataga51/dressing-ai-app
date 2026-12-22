import sys
from PIL import Image, ImageDraw, ImageFont
B=sys.argv[1]; out=sys.argv[2]; w=int(sys.argv[3]); items=sys.argv[4:]
ims=[]
for it in items:
    z,n=it.split(':'); im=Image.open(f'{B}/{z}/{n}.png').convert('RGB'); ims.append((it,im.resize((w,int(im.height*w/im.width)),Image.LANCZOS)))
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',13)
H=max(i.height for _,i in ims)+20; s=Image.new('RGB',((w+10)*len(ims),H),(120,120,120)); d=ImageDraw.Draw(s)
for k,(t,im) in enumerate(ims): s.paste(im,(k*(w+10),20)); d.text((k*(w+10)+2,2),t.split(':')[0][:3]+' '+t.split(':')[1][:int(w/8)],fill='white',font=f)
s.save(out,quality=90)
