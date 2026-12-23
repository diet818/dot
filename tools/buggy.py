"""Dune 07 sand rail. Dimensions in metres, wheel origin at axle height."""
import os,sys
sys.path.insert(0,os.path.dirname(__file__))
from mesh import *
start()
frame='252527metal';orange='ff5907paint';alloy='a5a4a0metal';rim='cc8b44metal'
black='141415';rubber='242122';light='fff6dclit';red='ff2408lit';ivory='f6e9c9';dark='353436metal'
def tube(p,q,r=.034,c=frame):rod(c,p,q,r,10)
def plate(c,points,t=.035):
    loft(c,[[(x,y+h,z) for x,y,z in points] for h in [-t*.5,t*.5]])
def rail(points,r=.034,c=frame):
    for p,q in zip(points,points[1:]):tube(p,q,r,c)
def disk(c,x,y,z,r,d):rod(c,(x,y,z-d/2),(x,y,z+d/2),r,24)
part('Skid')
loft(dark,[rect(0,-.165,.04,1.01,2.67),rect(0,.015,.01,1.33,3.37)])
loft(orange,[rect(0,.015,.02,1.26,1.96),rect(0,.53,.08,1.55,1.73)])
part('Cockpit')
box(black,0,.54,0,1.36,.05,1.67)
box(dark,0,.68,-.57,1.35,.21,.28)
for s in [-1,1]:
    x=s*.344
    box(black,x,.75,.39,.5,.68,.165)
    orb(black,x,1.093,.411,.191,.2,.114)
    for u in [-1,1]:
        orb(dark,x+u*.22,.78,.32,.084,.29,.124)
    if s==-1:
        orb('494540',x,.829,.137,.216,.288,.172)
        for u in [-1,1]:
            tube((x+u*.13,1.05,.149),(x+u*.115,.686,-.01),.029,orange)
            rail([(x+u*.2,.961,.13),(x+u*.239,.759,-.093),(x+u*.154,.89,-.293)],.069,dark)
            orb(black,x+u*.154,.89,-.293,.06,.071,.064)
        orb(ivory,x,1.178,.12,.164,.179,.185,24)
        orb('1c2632metal',x,1.186,.043,.17,.099,.151,24)
        orb(orange,x,1.32,.12,.114,.04,.131)
        for i in range(16):
            def point(k):return (x+.173*cos(k*tau/16),.869+.16*sin(k*tau/16),-.32-.06*sin(k*tau/16))
            tube(point(i),point(i+1),.018)
        tube((x,.869,-.32),(x,.741,-.588),.046)
part('Exoskeleton')
for s in [-1,1]:
    rail([(s*.468,.079,-1.86),(s*.76,.07,-.81),(s*.796,.071,.81),(s*.47,.04,1.797)],.047)
    rail([(s*.46,.379,-1.789),(s*.712,.643,-.69),(s*.615,1.464,-.214),(s*.626,1.461,.6),(s*.515,.423,1.785)],.042,orange)
    rail([(s*.76,.074,.733),(s*.74,.733,.685),(s*.626,1.461,.6)],.048)
    rail([(s*.741,.66,-.67),(s*.784,.559,.59),(s*.538,.381,1.767)],.038)
    rail([(s*.748,.07,-.71),(s*.93,.12,-.484),(s*.946,.12,.54),(s*.761,.074,.736)],.035,alloy)
    tube((s*.754,.07,-.66),(s*.763,.66,.537),.036)
    tube((s*.563,.14,1.64),(s*.647,.763,1.16),.043)
    tube((s*.64,.76,1.16),(s*.604,.34,.68),.037)
    tube((s*.709,.654,-.679),(s*.926,.826,-.655),.017)
    orb(black,s*.951,.825,-.655,.122,.076,.071)
    orb(alloy,s*.95,.827,-.61,.1,.064,.032)
    tube((s*.61,1.43,.59),(-s*.656,.54,.69),.029)
    for i in range(8):
        tube((s*(.704-.012*i),.707+.09*i,.65),(s*(.713-.011*i),.707+.09*i,.198-i*.014),.007)
        tube((s*.706,.61,.196+.06*i),(s*.616,1.403,.096+.07*i),.007)
    plate(orange,[(s*.46,.366,-1.813),(s*.721,.68,-.685),(s*.799,.397,-.633),(s*.527,.183,-1.573)])
    plate(orange,[(s*.737,.618,-.685),(s*.809,.097,-.673),(s*.784,.106,.613),(s*.749,.48,.581)])
    for i in range(3):
        tube((s*.8,.213+i*.062,.013),(s*.779,.356+i*.051,.48),.021,black)
    label(ivory,'07',s*.813,.361,-.363,.318,s*pi/2)
    box(black,s*.474,.301,-1.784,.305,.153,.163)
    for k in [-1,1]:
        disk(frame,s*.462+k*.066,.308,-1.875,.051,.038)
    box(black,s*.489,.47,1.754,.32,.142,.103)
    box(red,s*.489,.47,1.816,.271,.058,.03)
    for u in [-1,1]:
        tube((s*.6,.018,1.776),(s*.415,.45,1.768),.027,alloy)
    rail([(s*.514,.143,1.293),(s*.709,.18,1.585),(s*.695,.311,1.84)],.068,alloy)
    disk(black,s*.695,.311,1.87,.059,.112)
    disk(alloy,s*.695,.311,1.931,.066,.012)
    disk(black,s*.695,.311,1.94,.052,.011)
for y,z,w in [(.093,1.793,1.2),(.429,1.776,1.19),(.119,-1.878,1.19),(1.46,-.215,1.24),(1.46,.589,1.24),(.762,1.16,1.29)]:
    tube((-w/2,y,z),(w/2,y,z),.046)
plate(orange,[(-.47,.393,-1.81),(-.699,.68,-.672),(.699,.68,-.672),(.47,.393,-1.81)])
plate(black,[(-.309,.42,-1.777),(-.42,.704,-.676),(.42,.704,-.676),(.309,.42,-1.777)])
for i in range(6):box(dark,0,.481+i*.026,-1.603+i*.102,.623,.03,.04)
box(black,0,1.483,.206,1.326,.064,.936)
box(orange,0,1.52,.206,.974,.017,.908)
box(frame,0,1.547,-.239,1.212,.111,.119)
for i in range(21):box(light,(i-10)*.055,1.548,-.301,.043,.064,.013)
box(black,0,1.432,.67,1.142,.102,.081)
for i in range(24):box(red,(i-11.5)*.043,1.434,.717,.038,.045,.017)
part('Powertrain')
box(dark,0,.298,1.358,.775,.66,.751)
box(black,0,.519,1.431,.736,.327,.711)
for i in range(11):box(alloy,0,.392+i*.025,1.802,.575,.008,.017)
for s in [-1,1]:
    for i in range(4):
        rail([(s*.351,.53,1.035+i*.155),(s*.47,.35,1.104+i*.14),(s*.432,.17,1.57)],.034,rim)
    disk(dark,s*.274,.181,1.803,.113,.134)
    disk(alloy,s*.274,.181,1.873,.072,.021)
    for j in range(10):
        a=tau*j/10
        disk(black,s*.274+.056*cos(a),.181+.056*sin(a),1.887,.011,.012)
box(black,0,.218,1.909,.385,.194,.045)
label(ivory,'D U N E',0,.216,1.94,.094)
for i in range(6):
    tube((-.52,.751+.077*i,1.113-.081*i),(.52,.751+.077*i,1.113-.081*i),.025,dark)
box(black,0,.981,.85,.855,.316,.182)
label(ivory,'07',0,.985,.948,.294)
part('Coachwork')
def panel(c,x0,x1,profile,thick):
    loft(c,[[(x,y,z) for y,z in profile]+[(x,y-thick,z) for y,z in reversed(profile)] for x in [x0,x1]])
for s in [-1,1]:
    for k in [-1,1]:
        # Swept, rolled bodywork above the coilovers, cut away around the outer tire.
        path=[(.44,k*.62),(.64,k*.86),(.781,k*1.15),(.802,k*1.43),(.74,k*1.72),(.601,k*1.92)]
        if k<0:path=[(y-.055,z) for y,z in path]
        # Rolled fairing with compound curvature
        curved=[]
        for i in range(len(path)-1):
            for j in range(5):
                t=j/5
                y0,y1,y2,y3=[path[max(0,min(len(path)-1,k))][0] for k in (i-1,i,i+1,i+2)]
                y=.5*(2*y1+(y2-y0)*t+(2*y0-5*y1+4*y2-y3)*t*t+(3*y1-y0-3*y2+y3)*t**3)
                curved.append((y,path[i][1]*(1-t)+path[i+1][1]*t))
        curved.append(path[-1])
        loft(orange,[[(s*x,y+v,z) for x,v in [(.45,-.08),(.45,0),(.48,.012),(.61,.018),(.75,.015),(.872,.006),(.895,.001),(.907,-.008),(.916,-.027),(.917,-.068),(.905,-.082)]] for y,z in curved])
        panel(black,s*.48,s*.917,[(y-.083,z) for y,z in path],.023)
        for u in [.63,.67]:
            panel(ivory,s*u,s*(u+.024),[(y+.022,z) for y,z in curved],.006)
        for y,z in path[1:-1]:
            rod(alloy,(s*.912,y-.039,z),(s*.928,y-.039,z),.014,6)
        for j in range(3):
            box(frame,s*.773,.816-j*.008 if k>0 else .761-j*.008,k*(1.428+j*.067),.128,.019,.038)
    # Rear intakes with slotted grilles
    box(orange,s*.554,.897,.774,.328,.327,.254)
    box(black,s*.554,.887,.908,.276,.242,.043)
    for v in range(6):
        box(dark,s*.554,.793+.038*v,.936,.247,.016,.032)
    for j in range(4):
        for u in [-1,1]:disk(alloy,s*.554+u*.125,.783+.065*j,.954,.009,.026)
    box(orange,s*.61,.55,1.814,.498,.199,.146)
    box(black,s*.61,.562,1.895,.416,.124,.038)
    for n in range(3):
        box(red,s*(.456+n*.14),.56,1.921,.115,.066,.016)
    box(orange,s*.604,.456,-1.844,.501,.212,.137)
    box(black,s*.604,.462,-1.924,.427,.157,.039)
    for n in range(2):
        disk(alloy,s*(.498+.194*n),.456,-1.965,.068,.059)
        disk(light,s*(.498+.194*n),.456,-2.001,.053,.019)
    rail([(s*.31,.101,-1.96),(s*.726,.105,-1.957),(s*.798,.304,-1.918),(s*.67,.391,-1.629)],.038,alloy)
    for n in range(7):
        x=s*(.366+.057*n)
        disk(alloy,x,.069,1.787,.012,.087)
    tube((s*.548,.619,1.698),(s*.614,.94,1.582),.023,frame)
    tube((s*.614,.94,1.582),(s*.609,.799,1.105),.026,frame)
    box(orange,s*.91,.952,1.626,.024,.146,.258)
    rod(orange,(s*.835,.189,-.422),(s*.835,.189,.57),.053,12)
    box(orange,s*.786,.538,.051,.082,.127,1.084)
    for i in range(9):
        rod(alloy,(s*.823,.535,-.437+.122*i),(s*.838,.535,-.437+.122*i),.011,6)
panel(orange,-.908,.908,[(.91,1.49),(.95,1.63),(.99,1.754)],.04)
box(black,0,.944,1.754,1.824,.067,.037)
label(ivory,'D  U  N  E    /    0  7',0,.944,1.779,.058)
box(orange,0,.653,1.786,.789,.103,.088)
for i in range(14):box(dark,0,.369+i*.017,1.838,.689,.01,.034)
for s in [-1,1]:
    rail([(s*.418,.244,1.799),(s*.567,.096,1.892),(s*.289,.062,1.912),(0,.086,1.912)],.029,frame)
    tube((s*.517,.122,-1.936),(s*.37,.586,-1.232),.03,frame)

part('Trim')
# Curved nose fairing and vented grille
box(black,0,.306,-1.869,.759,.327,.19)
for j in range(7):
    box(dark,0,.195+j*.035,-1.969,.673,.013,.028)
for j in [-1,1]:
    box(orange,j*.36,.31,-1.958,.046,.299,.043)
    rod(alloy,(j*.264,.122,-1.894),(j*.264,.122,-2.058),.031,8)
    disk(red,j*.264,.122,-2.062,.019,.012)
    for k in range(4):
        disk(alloy,j*.361,.199+k*.075,-1.99,.011,.029)
    # Exposed remote reservoirs and braided return lines
    x=j*.656
    rod(rim,(x,.219,1.73),(x,.504,1.652),.063,16)
    for v in [0,.55,.93]:
        tube((x,.22+.285*v,1.73-.078*v),(x,.248+.285*v,1.722-.078*v),.066,dark)
    rail([(x,.51,1.64),(j*.715,.567,1.562),(j*.713,.566,1.421),(j*.754,.532,1.349)],.013,rim)
    # Ribbed tubing and fasteners along the side rails
    for i in range(11):
        z=-.321+i*.075
        tube((j*.835,.189,z),(j*.835,.189,z+.016),.056,dark)
    for i in range(5):
        a=.731+.084*i
        tube((j*a,.193,-.987),(j*a,.191,-1.009),.015,alloy)
    # Helmet earpieces
    rod(dark,(-.344+j*.137,1.169,.123),(-.344+j*.175,1.169,.123),.068,18)
    rod(rim,(-.344+j*.172,1.169,.123),(-.344+j*.179,1.169,.123),.042,16)
    tube((-.344+j*.107,1.078,.063),(-.344+j*.16,.806,-.033),.032,orange)
for j in range(8):
    box(alloy,0,.237+j*.068,1.761,.598,.011,.032)
label(ivory,'07',0,.346,-1.992,.178,pi)
part('Wheel')

# One outboard face points along positive X. Mirror for the left side.
def ring(c,profile):
    loft(c,[[(x,r*sin(a*tau/64),-r*cos(a*tau/64)) for a in range(64)] for x,r in profile])
ring(rubber,[(-.197,.279),(-.189,.388),(-.144,.447),(-.087,.455),(.087,.455),(.144,.447),(.189,.388),(.198,.279)])
for i in range(42):
    a=tau*i/42
    for s in [-1,1]:
        loft('302d2b', [[(s*x,r*sin(t),-r*cos(t)) for x,t in [(.008,a),(.157,a+.05*s),(.168,a+.05*s+.068),(.01,a+.074)]] for r in [.434,.485]])
        if i%2==0:
            tube((s*.177,.397*sin(a),-.397*cos(a)),(s*.146,.455*sin(a),-.455*cos(a)),.023,'302d2b')
for x,r,c in [(.197,.327,black),(.201,.318,rubber),(.204,.282,rim),(.207,.255,dark),(.211,.227,black),(.224,.103,alloy),(.234,.079,frame)]:
    rod(c,(x-.027,0,0),(x,0,0),r,48)
for i in range(20):
    a=i*tau/20
    rod(alloy,(.2,.269*sin(a),.269*cos(a)),(.22,.269*sin(a),.269*cos(a)),.012,6)
    if i%2:continue
    for d in [-.115,.115]: tube((.218,.081*sin(a),.081*cos(a)),(.212,.237*sin(a+d),.237*cos(a+d)),.021,alloy)
    rod(rim,(.226,.064*sin(a),.064*cos(a)),(.24,.064*sin(a),.064*cos(a)),.011,6)
for r in [.297,.333,.375]:
    for i in range(60):
        tube((.196,r*sin(tau*i/60),r*cos(tau*i/60)),(.196,r*sin(tau*(i+1)/60),r*cos(tau*(i+1)/60)),.004,'413c38')
for i in range(42):
    a=i*tau/42
    for s in [-1,1]:
        for k in [.34,.6]:
            b=a+.05*k*s
            tube((s*.158*k,.485*sin(b),-.485*cos(b)),(s*.158*k,.485*sin(b+.065),-.485*cos(b+.065)),.006,black)
save('rail')
