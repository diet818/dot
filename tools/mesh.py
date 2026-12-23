"""Small mesh-building toolkit. Game coordinates are X right, Y up, -Z north."""
import bpy, math, os, random
from math import sin,cos,pi,tau
from mathutils import Vector
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def start():
    global groups,mats
    bpy.ops.wm.read_factory_settings(use_empty=True)
    groups={}
    mats={}
    part('Body')
def part(name):
    global current
    current=name
def mat(c):
    if c not in mats:
        m=bpy.data.materials.new(c)
        v=[(int(c[i:i+2],16)/255)**2.2 for i in (0,2,4)]+[1]
        m.diffuse_color=v
        m.use_nodes=True
        b=m.node_tree.nodes.get("Principled BSDF")
        b.inputs['Base Color'].default_value=v
        if 'lit' in c:
            b.inputs['Emission Color'].default_value=v
            b.inputs['Emission Strength'].default_value=1.4
        b.inputs['Roughness'].default_value=0.22 if 'metal' in c else 0.67
        if 'paint' in c:
            b.inputs['Metallic'].default_value=.32
            b.inputs['Roughness'].default_value=.19
            b.inputs['Coat Weight'].default_value=1
            b.inputs['Coat Roughness'].default_value=.115
        mats[c]=m
    return mats[c]
def poly(c,vs,fs):
    verts,faces,cols=groups.setdefault(current,([],[],[]))
    n=len(verts)
    verts.extend((x,-z,y) for x,y,z in vs)
    faces.extend(tuple(n+i for i in f) for f in fs)
    cols.extend([c]*len(fs))
def loft(c,rs):
    n=len(rs[0])
    vs=sum(rs,[])
    fs=[tuple(reversed(range(n))),tuple(range(len(vs)-n,len(vs)))]
    for j in range(len(rs)-1):
        for i in range(n):
            a=j*n+i;b=j*n+(i+1)%n
            fs.append((a,b,b+n,a+n))
    poly(c,vs,fs)
def rect(x,y,z,w,d,a=0):
    return [(x+i*w/2*cos(a)-k*d/2*sin(a),y,z+k*d/2*cos(a)+i*w/2*sin(a)) for i,k in [(-1,-1),(-1,1),(1,1),(1,-1)]]
def box(c,x,y,z,w,h,d,a=0):
    loft(c,[rect(x,y+j*h/2,z,w,d,a) for j in [-1,1]])
def rod(c,p,q,r,n=8,r2=None):
    p,q=Vector(p),Vector(q)
    a=(q-p).normalized()
    u=a.orthogonal().normalized()
    v=a.cross(u)
    loft(c,[[o+s*(u*cos(i*tau/n)+v*sin(i*tau/n)) for i in range(n)] for o,s in [(p,r),(q,r if r2==None else r2)]])
def cyl(c,x,y,z,r,h,n=16,r2=None):
    rod(c,(x,y-h/2,z),(x,y+h/2,z),r,n,r2)
def orb(c,x,y,z,w,h,d,n=12):
    loft(c,[[(x+w*cos(a)*cos(i*tau/n),y+h*sin(a),z-d*cos(a)*sin(i*tau/n)) for i in range(n)] for a in [(j/(n//2)-.5)*3.137 for j in range(n//2+1)]])
def label(c,s,x,y,z,size,a=0):
    bpy.ops.object.text_add(location=(x,-z,y),rotation=(pi/2,0,a))
    o=bpy.context.object
    o.data.body=s;o.data.align_x='CENTER';o.data.align_y='CENTER'
    o.data.size=size;o.data.extrude=.022;o.data.resolution_u=3
    o.data.materials.append(mat(c))
    bpy.ops.object.convert(target='MESH')
    o.select_set(False)
def save(name):
    for key,(vs,fs,cols) in groups.items():
        me=bpy.data.meshes.new(key);me.from_pydata(vs,[],fs)
        indices={c:i for i,c in enumerate(dict.fromkeys(cols))}
        for c in indices:me.materials.append(mat(c))
        me.polygons.foreach_set('material_index',[indices[c] for c in cols])
        me.update()
        ob=bpy.data.objects.new(key,me);bpy.context.collection.objects.link(ob)
        if key in ['Coachwork','Cockpit','Powertrain']:
            bevel=ob.modifiers.new('Rolled edges','BEVEL')
            bevel.width=.008
            bevel.segments=3
            bevel.harden_normals=True
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_distance=450 if name=='strip' else 5
            area.spaces.active.shading.color_type='MATERIAL'
    bpy.ops.wm.save_as_mainfile(filepath=root+'/art/'+name+'.blend',compress=True)
    bpy.ops.export_scene.gltf(filepath=root+'/game/models/'+name+'.glb',export_format='GLB',export_apply=True,export_yup=True,export_cameras=False,export_lights=False)
