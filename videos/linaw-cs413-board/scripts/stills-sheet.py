# contact sheets of review/stills/16x9 (sorted by time): review/sheets/s<N>.jpg, 12 per sheet, labelled with t
import os,sys
from PIL import Image, ImageDraw
d='review/stills/16x9'; os.makedirs('review/sheets',exist_ok=True)
fs=sorted([f for f in os.listdir(d) if f.endswith('.png')],key=lambda f:float(f[1:-4]))
per=12; w,h=640,360
for n in range(0,len(fs),per):
    im=Image.new('RGB',(w*4,h*3),'#222'); dr=ImageDraw.Draw(im)
    for i,f in enumerate(fs[n:n+per]):
        t=Image.open(os.path.join(d,f)).convert('RGB').resize((w-4,h-4)); x,y=(i%4)*w,(i//4)*h
        im.paste(t,(x+2,y+2)); dr.rectangle([x+2,y+2,x+110,y+24],fill='#000'); dr.text((x+8,y+6),f[1:-4]+'s',fill='#fff')
    im.save(f'review/sheets/s{n//per+1}.jpg',quality=82)
print(len(fs))
