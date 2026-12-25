"""يولّد أيقونات PWA محايدة (شعار شفقي مجرد بلا اسم علامة) بألوان الهوية. للتخصيص: عدّل الألوان ثم شغّل: npm run icons"""
from PIL import Image, ImageDraw, ImageFilter
import os
NAVY=(21,61,43); VIOLET=(25,135,84); BRIGHT=(39,166,106); LIME=(244,197,66)
out=os.path.join(os.path.dirname(__file__),'..','public','icons')
def make(size, maskable=False):
    S=size*4; im=Image.new('RGB',(S,S),NAVY)
    d=ImageDraw.Draw(im)
    pad = int(S*0.2) if maskable else int(S*0.1)
    # تدرج أخضر قطري
    g=Image.new('RGB',(S,S),NAVY); gp=g.load()
    for y in range(S):
        for x in range(S):
            t=(x+y)/(2*S); gp[x,y]=tuple(int(NAVY[i]*(1-t)+VIOLET[i]*t) for i in range(3))
    im=g; d=ImageDraw.Draw(im)
    cx=S//2; r=int(S*0.5)-pad
    # سلة تسوق ذهبية بخطوط واضحة على خلفية خضراء
    gold=LIME; white=(255,255,255)
    d=ImageDraw.Draw(im)
    # يد السلة
    d.line([(int(S*.27),int(S*.34)),(int(S*.38),int(S*.34)),(int(S*.46),int(S*.62)),(int(S*.73),int(S*.62)),(int(S*.82),int(S*.40))], fill=gold, width=int(S*.045), joint='curve')
    # جسم السلة
    d.line([(int(S*.43),int(S*.48)),(int(S*.77),int(S*.48))], fill=white, width=int(S*.035))
    d.line([(int(S*.48),int(S*.54)),(int(S*.52),int(S*.68))], fill=white, width=int(S*.025))
    d.line([(int(S*.62),int(S*.54)),(int(S*.62),int(S*.68))], fill=white, width=int(S*.025))
    d.line([(int(S*.72),int(S*.54)),(int(S*.68),int(S*.68))], fill=white, width=int(S*.025))
    d.line([(int(S*.47),int(S*.73)),(int(S*.73),int(S*.73))], fill=gold, width=int(S*.04))
    d.ellipse([int(S*.48),int(S*.78),int(S*.57),int(S*.87)], fill=gold)
    d.ellipse([int(S*.66),int(S*.78),int(S*.75),int(S*.87)], fill=gold)
    im=im.resize((size,size),Image.LANCZOS)
    if not maskable:
        m=Image.new('L',(size,size),0); ImageDraw.Draw(m).rounded_rectangle([0,0,size,size],radius=int(size*0.22),fill=255)
        bg=Image.new('RGBA',(size,size),(0,0,0,0)); bg.paste(im,(0,0),m); return bg
    return im
os.makedirs(out,exist_ok=True)
make(192).save(f'{out}/icon-192.png'); make(512).save(f'{out}/icon-512.png'); make(512,True).save(f'{out}/maskable-512.png'); make(180).save(f'{out}/apple-touch-icon.png'); make(32).save(f'{out}/favicon-32.png')
print('icons generated')
