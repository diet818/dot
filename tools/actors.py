import os,sys
sys.path.insert(0,os.path.dirname(__file__))
from mesh import *
for idx,(name,skin,hair,shirt,pants) in enumerate([
 ('player','bc805b','241b22','192734','344153'),
 ('tourist','e4ad83','864827','ef7352','eee1c6'),
 ('runner','804731','1a1220','14b4ac','172037'),
 ('local','edbc97','d3a356','eda3ce','405179'),
 ('dealer','915539','241b22','372d44','201f32')]):
    start()
    slim=idx in (2,3)
    w=.205 if slim else .242
    black='161720';white='f5eee1'
    part('Torso')
    orb(pants,0,.925,0,.19,.13,.128)
    loft(shirt,[[(a*cos(i*tau/16),y,-b*sin(i*tau/16)) for i in range(16)] for y,a,b in [(.92,.18,.137),(1.1,w*.76,.117),(1.32,w,.149),(1.42,w,.126),(1.48,.11,.1)]])
    cyl(skin,0,1.5,0,.072,.18)
    if idx in (0,4):
        box(white,0,1.349,-.137,.111,.222,.028)
        for s in [-1,1]:
            rod(shirt,(s*.115,1.45,-.105),(s*.023,1.17,-.139),.038)
            rod(white,(s*.05,1.43,.122),(s*.05,1.24,.155),.012)
        if not idx:
            box('ff9c40',0,1.34,.15,.29,.07,.019)
            label(black,'NEVADA',0,1.34,.163,.052)
    part('Head')
    orb(skin,0,1.648,0,.117,.148,.126,20)
    orb(skin,0,1.592,-.031,.099,.094,.099)
    orb(skin,0,1.62,-.129,.022,.027,.025,8)
    orb('844735',0,1.571,-.13,.035,.007,.004)
    orb(hair,0,1.73,.014,.128,.09,.135,16)
    orb(hair,0,1.664,.071,.122,.112,.083)
    if idx==3:orb(hair,0,1.53,.118,.15,.23,.076)
    if idx==2:orb(hair,0,1.795,.091,.109,.112,.101)
    if idx==1:
        cyl(shirt,0,1.783,0,.136,.089,20,.096)
        orb(shirt,0,1.747,-.124,.134,.012,.093)
    for s in [-1,1]:
        part("Head")
        orb(skin,s*.112,1.62,0,.02,.04,.022)
        orb(white,s*.046,1.65,-.116,.023,.011,.008)
        orb(black,s*.046,1.65,-.123,.009,.01,.005)
        box(hair,s*.048,1.675,-.115,.052,.009,.009)
        if idx in (0,1,4):
            box(black,s*.05,1.65,-.132,.098,.051,.023)
            box(black,s*.103,1.65,-.062,.012,.012,.13)
        side='L' if s<0 else 'R'
        part('Arm'+side)
        p=(s*w,1.4,0);q=(s*(w+.045),1.105,.03);v=(s*(w+.056),.862,-.047)
        orb(shirt,*p,.079,.08,.088)
        rod(shirt,p,q,.079,10,.056)
        part('Fore'+side)
        rod(shirt if idx in (0,4) else skin,q,v,.058,10,.041)
        orb(skin,*v,.05,.075,.055)
        part('Leg'+side)
        p=(s*.101,.931,0);q=(s*.114,.508,-.031)
        rod(pants,p,q,.102,12,.073)
        part('Shin'+side)
        rod(skin if idx==1 else pants,q,(s*.112,.097,.013),.076,12,.054)
        orb(black,s*.11,.081,-.044,.08,.08,.143)
        box(white,s*.11,.024,-.044,.15,.032,.247)
    save(name)
