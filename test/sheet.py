import sys; from PIL import Image
o,c,*f=sys.argv[1:]; c=int(c); im=[Image.open(x).convert('RGB') for x in f]; w,h=im[0].size; s=float(1) if c<3 else 1; W=Image.new('RGB',(w*c,h*((len(im)+c-1)//c)))
for i,x in enumerate(im): W.paste(x.resize((w,h)),((i%c)*w,(i//c)*h))
m=2000/W.size[0]; W=W.resize((2000,int(W.size[1]*m))) if m<1 else W; W.save(o)
