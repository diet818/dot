import sys,os
sys.path.insert(0,os.path.dirname(__file__))
from mesh import *
start()
random.seed(48)
pick=random.choice
gold='ffc96alit';ice='57e5fflit';pink='ff377flit';milk='fff2d7lit';blue='715cfflit'
ink='171f32';stone='b9a48e';glass='263851glass';bronze='584439glass'
part('Boulevard')
box('20212basphalt',0,-.15,0,1400,.3,1800)
for axis in [0,1]:
    for i in range(-3 if axis else -2,4 if axis else 3):
        l=i*(160 if axis else 120)
        def stripe(t,s,w,d,c):
            if axis:box(c,s,.008,l+t,d,.014,w)
            else:box(c,l+t,.008,s,w,.014,d)
        length=120 if axis else 160
        for j in range(-2 if axis else -3,2 if axis else 3):
            m=(j+.5)*length
            for k in [-1,1]:
                stripe(k*.16,m,.11,length-24,'e8a43e')
                stripe(k*9.3,m,.16,length-24,'ede6ce')
                for a in range(16,length-12,9):stripe(k*4.7,j*length+a,.14,3.3,'dedede')
                for a in range(-9,10):stripe(a,m+k*(length/2-11),.55,2,'dedede')
part('Resorts')
def hotel(x,z,w,d,h,neon):
    facade=pick([glass,bronze,'392f51glass','243f48glass'])
    box(facade,x,h/2,z,w,h,d)
    box(ink,x,h+1,z,w*.76,2,d*.8)
    for y in [5,h-2,h]:
        box(neon,x,y,z,w+.4,.38,d+.4)
    for i in [-1,1]:
        for k in [-1,1]:box(neon,x+i*w/2,h/2,z+k*d/2,.45,h,.45)
    for j in range(3):box('465064',x+j*4-w*.2,h+2,z,3,2,4)
    box('75685e',x,2,z,w+3,4,d+4)
    box(gold,x,4.1,z,w+3.2,.22,d+4.2)
def palm(x,z):
    h=random.uniform(6,10)
    cyl('664733',x,h/2,z,.24,h,7,.13)
    for i in range(9):
        a=i*2.4
        p=(x,h,z);q=(x+1.7*cos(a),h+1+i%3*.36,z+1.7*sin(a))
        c=pick(['245944','387256','37623a'])
        rod(c,p,q,.1,4,.42)
        rod(c,q,(x+3.1*cos(a),h+i%3*.44,z+3.1*sin(a)),.42,4,.02)
    cyl(gold,x,.6,z,.27,.13)
for i in range(-2,2):
    for j in range(-3,3):
        x,z=i*120+60,j*160+80
        part('Promenades')
        box('77757b',x,.085,z,100,.17,140)
        box('3e4647',x,.18,z,88,.02,128)
        for k in [-1,1]:
            for u in [-50,-16,16,50]:
                palm(x+k*46,z+u)
                t=x+k*49
                cyl(ink,t,4,z+u+6,.1,8,6)
                rod(ink,(t,8,z+u+6),(t+k*3,8.8,z+u+6),.1)
                box(milk,t+k*3,8.72,z+u+6,1.6,.16,.52)
        part('Resorts')
        if abs(x)==60 and abs(z)<400:continue
        for k in [-1,1]:
            neon=pick([ice,pink,gold,blue,milk])
            h=random.randrange(16,74)
            hotel(x,z+k*32,random.randrange(45,75),45,h,neon)
            label(neon,pick(['OASIS','ROYAL','LUX','ACE','MIRAGE','MOTEL']),x,h-6,z+k*32+22.7,4)
for x,z,title,col,h in [(-60,80,'B E L L A G I O',gold,58),(60,240,'M G M',ice,59),(-60,-240,'C A E S A R S',milk,76),(60,-240,'V E N E T I A N',gold,54),(60,400,'MANDALAY',gold,76),(-60,400,'D E S E R T',pink,48)]:
    part(title.replace(' ',''))
    side=-1 if x>0 else 1
    hotel(x-14*side,z,42,112,h,col)
    label(col,title,x+7.4*side,h-8,z,5,side*pi/2)
    label(col,title.replace(' ',''),x-14*side,h-8,z+56.3,5)
    for k in [-1,1]:hotel(x+side*20,z+k*47,24,19,h*.46,col)
    if z==80:
        box('147199metal',-36,.25,z,31,.16,68)
        for j in range(17):
            cyl(ice,-36,.38,z-32+j*4,.55,.2)
    else:
        for k in range(-4,5):
            cyl(stone,x+side*18,5,z+k*7,1,10)
        box(stone,x+side*14,10,z,15,1,61)
        box(col,x+side*14,10.6,z,15.1,.22,61.1)
part('Sphere')
cyl(ink,59,3,-80,35,6,64)
for i in range(3):cyl(ice,59,1+2*i,-80,35.2,.3,64)
part('Screen')
orb('ff7424lit',59,31,-80,39,39,39,96)
part('Paris')
x,z=-53,-80
for r,h,s,t in [(23,0,10,33),(10,33,5,57),(5,57,1,111)]:
    box(gold,x,h,z,2*r+2,1.2,2*r+2)
    for i in [-1,1]:
        for j in [-1,1]:
            def p(a,b,k):return (x+a*(r+(s-r)*k),h+(t-h)*k,z+b*(r+(s-r)*k))
            rod('bd7432',p(i,j,0),p(i,j,1),1.6,6,.7)
            rod(gold,p(i*1.09,j*1.09,0),p(i*1.09,j*1.09,1),.29)
            for n in range(6):
                a=n/6;b=(n+1)/6
                for v in [p(-i,j,b),p(i,-j,b)]:rod(gold,p(i,j,a),v,.14,5)
                rod(stone,p(i,j,a),p(-i,j,a),.26)
cyl(milk,x,116,z,.42,13)
hotel(-95,-80,12,108,45,blue)
label(gold,'PARIS',-29,5,-80,5,pi/2)
part('HighRoller')
for i in [-1,1]:
    for j in [-1,1]:rod(stone,(60+i*23,0,80+j*21),(60+i*3,44,80),.9)
for i in range(36):
    def ring(a,r):return (60,44+r*cos(a*tau/36),80+r*sin(a*tau/36))
    rod(ice,ring(i,40),ring(i+1,40),.51)
    rod(blue,ring(i,38),ring(i+1,38),.34)
    rod(stone,(60,44,80),ring(i,40),.09)
    orb(pink if i%2 else gold,*ring(i,40),1.4,1.3,1.8,8)
part('Luxor')
loft('182943',[rect(-60,0,240,83,83),rect(-60,62,240,1,1)])
for i in [-1,1]:
    for j in [-1,1]:rod(gold,(-60+42*i,0,240+42*j),(-60,63,240),.32)
label(gold,'LUXOR',-17,4,240,5,pi/2)
part('Strat')
cyl(stone,0,85,-540,9,170,24,4)
for y,r,c in [(155,12,ink),(159,17,ice),(162,19,glass),(166,20,gold),(170,15,ink)]:
    cyl(c,0,y,-540,r,4,40)
cyl(milk,0,189,-540,1.4,42,12,.4)
part('Welcome')
for x in [-9,9]:box('21899a',x,6,508,.65,12,.6)
for c,w,z in [(gold,25,508),('fff6d4lit',24,508.3)]:
    loft(c,[rect(0,y,z,s,.4) for y,s in [(3,.2),(8,w),(13,.2)]])
label('b61e28','LAS VEGAS',0,7.9,508.6,2.45)
label('305199','WELCOME  TO',0,10,508.6,1.1)
label('305199','NEVADA',0,5.9,508.6,1)
part('Valley')
for i in range(140):
    a=i*tau/140
    x,z=cos(a)*random.randrange(310,450),sin(a)*random.randrange(580,780)
    h=random.randrange(10,83)
    box(glass,x,h/2,z,28,h,26)
    cyl('332c46',x*1.75,0,z*1.5,130,random.randrange(140,400),7,3)
save('strip')
