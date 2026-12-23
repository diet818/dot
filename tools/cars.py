import sys,os
sys.path.insert(0,os.path.dirname(__file__))
from mesh import *
paint='d32c36paintmetal';rubber='12131a';rim='b5bbc1metal';black='232533metal';window='3f728ewindow';white='fff5dclit';red='ff192elit'
for name,w,l,h,r,top,rear in [('coupe',1.99,4.58,.89,.35,1.32,1.18),('sedan',1.88,4.88,1,.345,1.48,1.37),('suv',2.05,5,1.18,.42,1.87,2.19),('pickup',2.12,5.75,1.24,.46,1.92,.73)]:
    start()
    long=name in ('suv','pickup')
    b=l/2
    def profile(y,width,front,back):
        a=width/2;t=.16
        return [(x,y,z) for x,z in [(-a,front+t),(-a,back-t),(t-a,back),(a-t,back),(a,back-t),(a,front+t),(a-t,front),(t-a,front)]]
    loft(black,[profile(r*.63,w-.16,-b+.02,b),profile(r,w,-b,b)])
    loft(paint,[profile(r,w,-b,b),profile(h-.18,w,-b+.02,b),profile(h,w-.17,-b+(.12 if long else .5),b-.11)])
    f=-1.21 if long else -1.36
    roof=-.72 if long else -.48
    end=rear-(.14 if long else .57)
    loft(window,[profile(h,w-.19,f,rear),profile(top-.06,w-.46,roof,end)])
    loft(paint,[profile(top-.06,w-.42,roof-.035,end+.04),profile(top,w-.52,roof+.06,end-.04)])
    box(rubber,0,r+.23,-b-.012,w*.54,.35 if long else .19,.06)
    for j in range(4):
        box(rim,0,r+.15+j*.052,-b-.045,w*.49,.013,.02)
    box(rubber,0,r*.88,b,w*.78,.17,.045)
    for z in [-b-.052,b+.04]:
        box('ece1bd',0,r+.035,z,.44,.145,.016)
        label('151722','NV  702',0,r+.035,z+.012*(1 if z>0 else -1),.081,0 if z>0 else pi)
    for s in [-1,1]:
        for a,d in [(f+.1,roof+.1),(rear-.11,end-.1),(.26,.26)]:
            rod(paint,(s*(w/2-.085),h,a),(s*(w/2-.205),top-.045,d),.049,6)
        box(black,s*w/2,.34,0,.045,.12,2.46)
        box(paint,s*(w/2+.07),h+.1,-.83,.24,.13,.18)
        box(rim,s*(w/2+.07),h+.1,-.73,.2,.1,.02)
        for z in ([.16,1.07] if name in ['sedan','suv'] else [.26]):
            box(rim,s*(w/2-.022),h-.16,z,.055,.033,.18)
            box(black,s*(w/2+.002),(h+r)/2-.08,z+.15,.007,h-r-.14,.013)
        for k in [-1,1]:
            z=k*b
            col=red if k>0 else white
            y=h-(.24 if k<0 and not long else .17)
            box(black,s*w*.35,y,z-k*.03,.47,.17,.115)
            for u in [-1,1]:box(col,s*w*.35,y+u*.047,z+k*.033,.39,.033,.035)
            box('ff8e22lit',s*w*.454,y,z-k*.125,.05,.09,.26)
        rod(rim,(s*.62,.29,b-.1),(s*.62,.29,b+.08),.078,16)
        rod(rubber,(s*.62,.29,b+.08),(s*.62,.29,b+.09),.062,16)
        for z in [-b+.86,b-.89]:
            x=s*(w/2-.05)
            part('Body')
            rod(rubber,(x-s*.12,r,z),(x+s*.075,r,z),r*1.09,24)
            for j in range(14):
                def arc(i):return (x+s*.09,r+r*1.1*sin(i*pi/14),z+r*1.1*cos(i*pi/14))
                rod(black if long else paint,arc(j),arc(j+1),.033,6)
            part('Wheel'+('L' if s<0 else 'R')+('F' if z<0 else 'B'))
            def disc(c,a,b,rad):rod(c,(x+s*a,r,z),(x+s*b,r,z),rad*r,32)
            disc(rubber,-.16,.1,1)
            disc(rim,.1,.106,.76)
            disc(black,.106,.112,.68)
            disc(rim,.115,.13,.19)
            for j in range(10):
                a=j*tau/10
                rod(rim,(x+s*.12,r,z),(x+s*.12,r+r*.71*sin(a),z+r*.71*cos(a)),.021,5)
            part('Body')
        box(rubber,s*.43,h-.02,.21,.51,.55,.16)
        box(rubber,s*.43,h+.17,.19,.26,.19,.13)
        if name=='suv': box(black,s*.68,top+.045,.73,.064,.085,2.4)
        if name=='pickup':box(paint,s*.94,h+.085,1.75,.13,.2,1.97)
        if name=='coupe':box(black,s*.6,h+.12,1.98,.055,.23,.18)
    if name=='pickup':
        box(rubber,0,h+.01,1.74,1.8,.02,1.87)
        box(paint,0,h+.08,2.68,1.91,.17,.15)
    if name=='coupe':
        box(black,0,h+.25,1.98,1.91,.06,.27)
        box(red,0,h-.165,b+.031,1.16,.038,.035)
    save(name)
