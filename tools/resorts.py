"""Additional architectural detail near the main avenue."""
import sys,os
sys.path.insert(0,os.path.dirname(__file__))
from mesh import *
start()
dark='1e1e34';ivory='c6af92';gold='ffbd4flit';white='fff2c7lit';cyan='2eecfflit';pink='fc357elit'
part('WelcomeFace')
loft('fff6d4lit',[rect(0,y,507.63,s,.2) for y,s in [(3.4,.2),(8,24),(12.6,.2)]])
label('d61822','LAS VEGAS',0,7.9,507.43,2.48,pi)
label('305199','WELCOME  TO',0,10,507.43,1.1,pi)
label('305199','NEVADA',0,5.9,507.43,1.1,pi)
for i in range(8):
    a=i*pi/4
    rod('e22a1elit',(0,13,507.37),(2.15*sin(a),13+2.1*cos(a),507.37),.44,6,.01)
    for j in range(11):
        x=(j+.5)*1.07*(1 if i%2 else -1)
        y=8+(4.86-abs(x)*.4)*(1 if i%4<2 else -1)
        if i<4:orb(white,x,y,507.3,.125,.125,.125,6)
part('Galleria')
for side,z,name,color in [(-1,-240,'CAESARS PALACE',white),(1,-240,'THE VENETIAN',gold),(-1,80,'BELLAGIO',gold),(1,240,'MGM GRAND',cyan),(-1,400,'DESERT ROSE',pink),(1,400,'MANDALAY BAY',gold)]:
    x=side*22;angle=-side*pi/2
    for sign in [-1,1]:
        h=19 if z!=80 else 22
        m=z+sign*47
        for j in range(7):
            a=m-8+j*2.65
            box('172d4c',side*26,2.42,a,.48,4.41,2.5)
            box(ivory,side*25,2.5,a,.5,5,.23)
            box(color,side*24.7,2.7,a,.06,3.58,.074)
        box(dark,x,5,m,10,1,19.5)
        box(color,x,5.56,m,10.2,.21,19.65)
        box(gold,x,4.49,m,10.2,.19,19.65)
        for i in [-1,1]:
            cyl(ivory,side*18.5,2.44,m+i*8,.41,4.88,12)
        label(color,name,side*27.6,10,m,1.81,angle)
        for i in range(7):
            box(ivory,side*27.68,12.8,m-9+i*3,.57,14.9,.34)
    if z==-240:
        for k in [-1,1]:
            box(ivory,side*34,16,z+24*k,20,1,16)
            for i in range(-3,4):
                cyl(ivory,side*25,8,z+24*k+2.2*i,.69,16)
                cyl(gold,side*25,14.6,z+24*k+2.2*i,.87,.29)
            orb('5f8f88',side*34,16,z+24*k,10,7.9,7.98,20)
            cyl(gold,side*34,24,z+24*k,.73,2.6,12,.1)
        box(ivory,side*32,12,z,12,2,34)
        label(gold,name,side*25.78,12,z,2.42,angle)
    if z==80:
        for k in range(23):
            box(ivory,-52.72,28,z-55+5*k,1,55,.52)
        for y in [7,24,42,50]:
            box(ivory,-52.56,y,z,.8,.83,112)
        for k in range(27):
            cyl(white,-20.4,.52,z-32+2.46*k,.108,.93,6)
        box(ivory,-20.4,1.03,z,.29,.15,65)
part('PyramidCourt')
for sign in [-1,1]:
    x=-30;z=240+sign*50
    loft(ivory,[rect(x,y,z,w,w) for y,w in [(0,6),(25,3),(29,.05)]])
    for k in range(6):box(gold,x+2.8-.21*k,3+k*3.25,z,.49,.7,1.12)
    for k in range(7):
        x=-44-k*7
        box(ivory,x,4,z,6.4,8,8)
        box('322c33',x,3,z-4.1*sign,4.3,6,.6)
        box(gold,x,8,z,7.1,.27,8.6)
part('Arcade')
for side in [-1,1]:
    z=-26 if side<0 else -134
    for j in range(5):
        x=side*(24+10*j)
        box(dark,x,4,z,10,8,12)
        for k in range(4):
            box('193348',x-3.67+k*2.45,2.4,z-side*6.08,2.31,4.5,.26)
        col=[gold,pink,white,cyan,pink][j]
        box(col,x,7.7,z,10,.21,12.35)
        label(col,['CAFE','SHOWS','POKER','HOTEL','LOUNGE'][j],x,5.94,z-side*6.2,1.63,0 if side<0 else pi)
part('RollerStation')
for i in [-1,1]:
    box(dark,60,3,80+i*18,54,6,11)
    box(cyan,60,6,80+i*18,55,.3,11.6)
    label(white,'HIGH ROLLER',32.86,3.7,80+i*18,1.35,-pi/2)
save('resorts')
