# aa.py sortie.jpg largeur taille:nomAvant[=nomApres] … → paires avant | après
import sys; from PIL import Image,ImageDraw,ImageFont
o,w,it=sys.argv[1],int(sys.argv[2]),sys.argv[3:]; F=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s); ims=[]
for x in it:
    z,n=x.split(':'); a,b=(n.split('=')+[n])[:2]
    for d,k,c in(('shots-lot2',a,'AVANT'),('shots-lot3',b,'APRÈS')):
        m=Image.open(f'{d}/{z}/{k}.png').convert('RGB'); ims.append((c,z.split('x')[0],m.resize((w,int(m.height*w/m.width)),Image.LANCZOS)))
H=max(i[2].height for i in ims)+30; W=sum(w+(8 if i%2==0 else 26) for i in range(len(ims))); C=Image.new('RGB',(W,H),'#6b6b6b'); D=ImageDraw.Draw(C); x=0
for i,(c,z,m) in enumerate(ims):
    D.rectangle([x,0,x+w,28],fill='#8b2b25' if c=='AVANT' else '#2f6b3f'); D.text((x+8,6),f'{c}  ({z})',fill='white',font=F(14)); C.paste(m,(x,30)); x+=w+(8 if i%2==0 else 26)
C.save(o,quality=84)
