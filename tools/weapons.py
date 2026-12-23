import os,sys
sys.path.insert(0,os.path.dirname(__file__))
from mesh import *
for i,name in enumerate(['pistol','smg','shotgun','rifle','sniper','revolver']):
    start()
    steel='4b5158metal';dark='24242b';trim=['c4c9d1metal','ad8a4a','894327','818c66','555d62','c9a458metal'][i]
    l=[.21,.38,.82,.73,1.04,.31][i]
    rod(dark,(0,.03,0),(0,-.109,.037),.034,6,.03)
    box(steel,0,.037,-l*.19,.061,.071,l*.54)
    rod(trim,(0,.06,0),(0,.06,-l),.023,12)
    rod(dark,(0,.06,-l),(0,.06,-l-.005),.014,12)
    box(dark,0,-.018,-.038,.013,.013,.09)
    box(dark,0,0,-.074,.013,.044,.012)
    box(trim,0,.089,-l*.49,.012,.025,.018)
    if i in (0,1):box(trim,0,.073,-l*.39,.064,.035,l*.94)
    if i==5:rod(trim,(0,.039,-.034),(0,.039,-.102),.047,12)
    if i in (1,3,4):box(dark,0,-.055,-.142,.043,.18,.074)
    if i in (2,3,4):
        rod(trim,(0,.046,.024),(0,-.014,.314),.032,6,.065)
        box(dark,0,-.014,.32,.071,.143,.024)
        box(trim,0,.022,-l*.5,.07,.071,l*.38)
        for j in range(9):box(dark,0,.022,-l*(.38+j*.031),.074,.076,.008)
    if i==4:
        box(dark,0,.104,-.098,.027,.071,.192)
        rod(dark,(0,.15,.042),(0,.15,-.28),.042,16)
        rod('367e96metal',(0,.15,.042),(0,.15,.044),.032,16)
    if i==2:rod(steel,(0,.017,-.31),(0,.017,-.731),.021,12)
    save(name)
