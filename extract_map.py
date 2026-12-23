import xml.etree.ElementTree as E,json,math,re
from pathlib import Path
src=['/tmp/vegas.osm','/tmp/vegas-east.osm']
origin=(36.1143,-115.1722)
nodes={};ways={}
for fn in src:
 r=E.parse(fn).getroot()
 for n in r.findall('node'):
  lat,lon=float(n.get('lat')),float(n.get('lon'))
  nodes[n.get('id')]=[round((lon-origin[1])*111320*math.cos(math.radians(origin[0])),1), round((origin[0]-lat)*111132,1)]
 for w in r.findall('way'):
  ways[w.get('id')]=([n.get('ref') for n in w.findall('nd')],{t.get('k'):t.get('v') for t in w.findall('tag')})
bounds=[-610,-1080,1250,1130]
def inside(p,pad=0):return bounds[0]-pad<=p[0]<=bounds[2]+pad and bounds[1]-pad<=p[1]<=bounds[3]+pad
def num(s,default):
 m=re.search(r'[\d.]+',s or '')
 return float(m.group()) if m else default
def simplify(p,th=.7):
 if len(p)<3:return p
 out=[p[0]]
 for x in p[1:-1]:
  if math.dist(x,out[-1])>th:out.append(x)
 return out+[p[-1]]
roads=[]; buildings=[]; water=[]; parks=[]
classes={'motorway':0,'trunk':0,'primary':1,'secondary':2,'tertiary':3,'unclassified':4,'residential':4,'living_street':4,'service':5,'motorway_link':3,'trunk_link':3,'primary_link':3,'secondary_link':3,'tertiary_link':4}
for wid,(ids,t) in ways.items():
 if any(i not in nodes for i in ids):continue
 p=[nodes[i] for i in ids]
 if len(p)<2 or not any(inside(a,10) for a in p):continue
 name=t.get('name','')
 if t.get('highway') in classes and t.get('tunnel')!='yes' and t.get('indoor')!='yes' and t.get('access')!='private':
  typ=classes[t['highway']]
  if typ==5 and t.get('service') in ('parking_aisle','driveway') and not name: continue
  one=t.get('oneway') in ('yes','1','-1') or t.get('junction')=='roundabout'
  if t.get('oneway')=='-1':p.reverse()
  lanes=num(t.get('lanes'),(3 if one else 5) if typ<=1 else (2 if one else 3) if typ==2 else (1 if one else 2))
  width=max(3,min(24,lanes*3.3 + (1.5 if typ<=2 else .8)))
  if typ==5:width=5.2 if not one else 3.6
  p=simplify(p)
  roads.append([typ,round(width,1),int(one),name,p])
 elif t.get('building') not in (None,'no') or t.get('building:part') not in (None,'no'):
  if p[0]!=p[-1] or len(p)<4:continue
  p=p[:-1]; cx=sum(x[0] for x in p)/len(p); cz=sum(x[1] for x in p)/len(p)
  if not inside((cx,cz)):continue
  area=abs(sum(p[i][0]*p[(i+1)%len(p)][1]-p[(i+1)%len(p)][0]*p[i][1] for i in range(len(p)))/2)
  if area<25:continue
  height=num(t.get('height'),num(t.get('building:levels'),0)*3.5)
  if not height:height=max(7,min(22,math.sqrt(area)*.17))
  h=round(max(3,min(height,200)),1)
  # landmark geometry separately rendered
  if name in ('Sphere','Eiffel Tower','Paris Balloon','High Roller'):continue
  color=0
  if 'parking' in name.lower() or 'garage' in name.lower():color=3
  elif any(x in name.lower() for x in ['cosmopolitan','aria','venetian','palazzo','veer','waldorf']):color=1
  elif any(x in name.lower() for x in ['flamingo','paris','bellagio','caesars','tower','hotel']):color=2
  else: color=(int(wid)%4)
  buildings.append([h,color,name,simplify(p)])
 elif t.get('natural')=='water' or t.get('water')=='fountain' or t.get('landuse')=='reservoir':
  if p[0]==p[-1] and len(p)>3: water.append([name,simplify(p[:-1])])
 elif t.get('leisure') in ('park','garden') or t.get('landuse') in ('grass','recreation_ground'):
  if p[0]==p[-1] and len(p)>3: parks.append([name,simplify(p[:-1])])
# order wide roads first for consistent rendering, only retain roads with relevant paths
roads.sort(key=lambda x:x[0])
data={'origin':origin,'bounds':bounds,'roads':roads,'buildings':buildings,'water':water,'parks':parks}
Path('map.json').write_text(json.dumps(data,separators=(',',':'),ensure_ascii=False))
print('roads',len(roads),'buildings',len(buildings),'water',len(water),'parks',len(parks),'bytes',Path('map.json').stat().st_size)
