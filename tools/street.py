"""Street furniture, casino pylons and signal heads."""
import sys,os
sys.path.insert(0,os.path.dirname(__file__))
from mesh import *
start()
black='141622';steel='4a5061';gold='ffbb42lit';white='fff3e5lit';cyan='21eaealit';pink='ff2465lit'
for x in [-120,0,120]:
    for z in [-320,-160,0,160,320]:
        for axis in [0,1]:
            for side in [-1,1]:
                def p(dx,y,dz):
                    return (x+side*dz,y,z-side*dx) if axis else (x+side*dx,y,z+side*dz)
                part('Gantry')
                rod(steel,p(11,0,-11),p(11,7,-11),.124,8,.076)
                rod(steel,p(11,6.87,-11),p(1,6.87,-11),.085)
                rod(steel,p(11,5.73,-11),p(8,6.87,-11),.055)
                for dx in [2.5,7]:
                    box(black,*p(dx,6.19,-11),.56,1.42,.44,axis*pi/2)
                    for n,c in enumerate(['ff231alit','ffad23lit','22ffb3lit']):
                        part('Lens'+str(axis)+str(n))
                        rod(c,p(dx,6.61-.43*n,-10.78),p(dx,6.61-.43*n,-10.69),.158,10)
                    part('Gantry')
                if not axis and x==0:
                    box('096448',*p(4.75,7.33,-11),5,.83,.16)
                    label(white,['Sahara Ave','Spring Mtn','Flamingo Rd','Harmon Ave','Tropicana'][z//160+2],*p(4.75,7.34,-10.9),.49,0 if side==1 else pi)
for i,(title,col) in enumerate([('LUXOR',gold),('PARIS',pink),('ARIA',cyan),('DUNES',gold),('PALMS',pink),('ACES',white),('NOVA',cyan),('OASIS',pink),('MGM',gold),('STRAT',cyan)]):
    side=1 if i%2 else -1
    x=side*17;z=[240,-36,-213,-342,120,193,312,65,240,-240][i]
    if z==312:z=285
    part('Marquees')
    for s in [-1,1]:
        box(steel,x+s*2.1,6,z,.36,12,.5)
        box(col,x+s*2.1,6,z+.3,.1,12,.1)
    box(black,x,10,z,6,9,1)
    for k in range(4):
        box(col,x,6+k*.25,z,6.2,.09,1.2)
    for s in [-1,1]:
        a=pi if s<0 else 0
        label(col,title,x,12.6,z+s*.53,1.43,a)
        label(white,'C A S I N O',x,11.37,z+s*.53,.62,a)
        label(col,'24 / 7',x,8.2,z+s*.53,1.3,a)
    for s in [-1,1]:
        for k in range(16):
            orb(gold,x+s*2.85,7+.46*k,z+.55,.084,.084,.084,6)
part('Sidewalks')
for side in [-1,1]:
    for j in range(-3,3):
        for i in [-1,1]:
            x=side*15.8;z=160*j+80+i*33
            for s in [-1,1]:
                box(steel,x,.44,z+s*.9,.42,.6,.12)
            for k in range(4):
                box('835340',x,.68,z,.48,.09,2.6)
                box('835340',x+.22*side,.82+k*.11,z,.086,.08,2.6)
            cyl(black,x,.7,z+2.2,.35,1.06,12)
            cyl(steel,x,1.11,z+2.2,.37,.065,12)
        for k in range(34):
            box('484353',side*12.6,.174,j*160+14+k*4,5.1,.009,.03)
save('street')
