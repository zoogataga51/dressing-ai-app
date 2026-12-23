import os; from PIL import Image,ImageChops; from concurrent.futures import ProcessPoolExecutor
def f(a):
    z,n=a; q=f'shots-lot3/{z}/{n}'; p=next((x for x in(f'shots-lot4/{z}/{n}',f'shots-lot2/{z}/{n}') if os.path.exists(x)),None)
    if not p: return None
    A,B=[Image.open(x).convert('L').reduce(2) for x in(p,q)]
    if A.size!=B.size: return (z,n,100)
    d=ImageChops.difference(A,B).point(lambda v:255*(v>24)); return (z,n,round(100*d.histogram()[255]/(A.width*A.height),2))
J=[(z,n) for z in('375x667','393x852') for n in sorted(os.listdir('shots-lot3/'+z)) if n.endswith('.png') and not n.startswith(('L3','_'))]
with ProcessPoolExecutor(4) as e: R=[r for r in e.map(f,J) if r]
d={}
for z,n,v in R: d.setdefault(n,{})[z[:3]]=v
print(len(R),'comparées,',sum(1 for r in R if r[2]<.05),'identiques')
for n,v in sorted(d.items()):
    if max(v.values())>=.05: print(n[:-4],v)
