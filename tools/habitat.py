"""Wind-eroded boulders, creosote scrub and bunchgrass."""
import os,sys
sys.path.insert(0,os.path.dirname(__file__))
from mesh import *
start()
random.seed(98)
U=random.uniform
for k in range(5):
    part('Rock'+str(k))
    n=9+k
    a=[U(.77,1.16) for i in range(n)]
    rows=[]
    for y,r in [(-.3,.79),(.11,1),(.51,.89),(.78,.59),(.87,.31)]:
        rows.append([(cos(i*tau/n)*r*a[i]*U(.9,1.1)+y*.19,(y+U(-.083,.083))*(1-k*.127),sin(-i*tau/n)*r*a[i]*.79) for i in range(n)])
    loft(['705043','90705a','9a6244','735544','675049'][k],rows)
for k in range(3):
    part('Scrub'+str(k))
    for i in range(24 if k!=2 else 65):
        a=i*2.399
        r=U(.23,.83)
        p=Vector((0,-.09,0))
        q=Vector((r*cos(a),U(.32,.92)-.31*r,r*sin(a)))
        if k==2:
            u=Vector((.038*sin(a),0,-.038*cos(a)))
            w=Vector((q.x*.28,q.y*.83,q.z*.28))
            poly(random.choice(['a37a45','c29a52','deb575','816131']),[p-u,p+u,w+u,w-u,q],[(0,1,2,3),(3,2,4)])
            continue
        mid=q*.54
        rod('60412a',p,mid,.022,5,.013)
        for j in range(3):
            b=U(0,tau)
            tip=q+Vector((.215*cos(b),U(-.07,.2),.215*sin(b)))
            rod('7c5637',mid,tip,.014,4,.004)
            for m in range(6):
                a1=b+m*2.399
                c=mid.lerp(tip,.28+.135*m)
                v=Vector((.111*cos(a1),.073,.111*sin(a1)))
                u=Vector((.034*sin(a1),.01,-.034*cos(a1)))
                poly(random.choice(['898339','5c642d','746d26','ae994d'] if k==0 else ['b89b62','887445','88653b','dabc73']),[c,c+v*.54+u,c+v,c+v*.54-u],[(0,1,2,3)])
save('habitat')
