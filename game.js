import * as THREE from './vendor/three.module.min.js';
const $=id=>document.getElementById(id);
const data=await fetch('./map.json').then(r=>{if(!r.ok)throw Error('Cannot load map');return r.json()});
const {roads,buildings,water,parks,bounds}=data;
const V=THREE.Vector3, Y=new V(0,1,0), TAU=Math.PI*2, clamp=THREE.MathUtils.clamp;
let seed=818;const rnd=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
const pick=a=>a[Math.floor(rnd()*a.length)], rand=(a,b)=>a+rnd()*(b-a);
const geo=(lat,lon)=>[(lon-data.origin[1])*111320*Math.cos(data.origin[0]*Math.PI/180),(data.origin[0]-lat)*111132];
const [minX,minZ,maxX,maxZ]=bounds;
const scene=new THREE.Scene();
const lowQuality=new URLSearchParams(location.search).get('quality')==='low'||matchMedia('(pointer:coarse)').matches;
const renderer=new THREE.WebGLRenderer({antialias:!lowQuality,powerPreference:'high-performance'});
renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(lowQuality?Math.min(devicePixelRatio,.85):Math.min(devicePixelRatio,1.5));
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.shadowMap.enabled=!lowQuality;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
$('game').appendChild(renderer.domElement);
const camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.3,2250);
const mat=(color,params={})=>new THREE.MeshStandardMaterial({color,roughness:.78,...params});
const flat=(color)=>new THREE.MeshBasicMaterial({color});
const sky=new THREE.Mesh(new THREE.SphereGeometry(2400,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{top:{value:new THREE.Color('#304970')},horizon:{value:new THREE.Color('#f3a177')}},vertexShader:'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec3 v; uniform vec3 top; uniform vec3 horizon; void main(){float h=pow(max(0.0,normalize(v).y),0.52);gl_FragColor=vec4(mix(horizon,top,h),1.0);}'}));
scene.add(sky);
scene.fog=new THREE.FogExp2('#b59d9a',.00064);
const hemi=new THREE.HemisphereLight('#c4d7ff','#79604d',2.7);scene.add(hemi);
const sun=new THREE.DirectionalLight('#ffccaa',3.1);sun.position.set(-100,100,70);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.camera.left=-85;sun.shadow.camera.right=85;sun.shadow.camera.top=85;sun.shadow.camera.bottom=-85;sun.shadow.camera.near=1;sun.shadow.camera.far=250;sun.shadow.normalBias=.2;scene.add(sun,sun.target);
const world=new THREE.Group();scene.add(world);
const plane=new THREE.Mesh(new THREE.PlaneGeometry(5200,5200),mat('#a89a80'));plane.rotation.x=-Math.PI/2;plane.position.set(300,-.09,0);plane.receiveShadow=true;world.add(plane);
const boxGeo=new THREE.BoxGeometry(1,1,1), cylGeo=new THREE.CylinderGeometry(1,1,1,10), sphGeo=new THREE.SphereGeometry(1,14,9);
function box(parent,p,s,m,shadow=false){const o=new THREE.Mesh(boxGeo,m);o.position.set(...p);o.scale.set(...s);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o}
function sphere(parent,p,s,m){const o=new THREE.Mesh(sphGeo,m);o.position.set(...p);o.scale.set(...s);parent.add(o);return o}
function rod(parent,a,b,r,m){const d=new V(...b).sub(new V(...a));const o=new THREE.Mesh(cylGeo,m);o.scale.set(r,d.length(),r);o.position.copy(new V(...a).add(new V(...b)).multiplyScalar(.5));o.quaternion.setFromUnitVectors(Y,d.normalize());parent.add(o);return o}
function mesh2D(poly,y,m){if(poly.length<3)return;const p=new THREE.Shape();p.moveTo(poly[0][0],-poly[0][1]);for(const a of poly.slice(1))p.lineTo(a[0],-a[1]);const o=new THREE.Mesh(new THREE.ShapeGeometry(p),m);o.rotation.x=-Math.PI/2;o.position.y=y;o.receiveShadow=true;world.add(o);return o}
function quad(arr,a,b,width,y,offset=0){let dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<.1)return;const nx=-dz/l,nz=dx/l, w=width/2;let ax=a[0]+nx*offset,az=a[1]+nz*offset,bx=b[0]+nx*offset,bz=b[1]+nz*offset;arr.push(ax+nx*w,y,az+nz*w,bx-nx*w,y,bz-nz*w,ax-nx*w,y,az-nz*w,ax+nx*w,y,az+nz*w,bx+nx*w,y,bz+nz*w,bx-nx*w,y,bz-nz*w)}
function stripBatch(arr,m){if(!arr.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));g.computeVertexNormals();const uv=[];for(let i=0;i<arr.length;i+=3)uv.push(arr[i]*.1,arr[i+2]*.1);g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));const o=new THREE.Mesh(g,m);o.receiveShadow=true;world.add(o);return o}
function surfaceTexture(type){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),img=g.createImageData(128,128);for(let i=0;i<img.data.length;i+=4){const v=type==='road'?rand(136,205):rand(176,239);img.data[i]=img.data[i+1]=img.data[i+2]=v;img.data[i+3]=255}g.putImageData(img,0,0);if(type!=='road'){g.strokeStyle='#7d7d7d';g.lineWidth=1;for(let i=0;i<128;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i,128);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(128,i);g.stroke()}}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t}
const roadTex=surfaceTexture('road'),walkTex=surfaceTexture('walk');
const asphalt=mat('#5b6065',{side:THREE.DoubleSide,map:roadTex}),localAsphalt=mat('#686b6d',{side:THREE.DoubleSide,map:roadTex}),pavement=mat('#ada79b',{side:THREE.DoubleSide,map:walkTex}),white=mat('#cbd1d0',{side:THREE.DoubleSide}),yellow=mat('#d6b55d',{side:THREE.DoubleSide});
const broad=[],narrow=[],pave=[],lane=[],center=[];
const graph=new Map(),edges=[];
const key=p=>p.map(x=>Math.round(x*2)/2).join(',');
function edge(a,b,w,t,name,one){
 if(t>4||Math.hypot(b[0]-a[0],b[1]-a[1])<1)return;
 const k1=key(a),k2=key(b);if(!graph.has(k1))graph.set(k1,[]);if(!graph.has(k2))graph.set(k2,[]);
 const e={a,b,w,t,name,to:k2,len:Math.hypot(b[0]-a[0],b[1]-a[1])};graph.get(k1).push(e);edges.push(e);
 if(!one){const q={...e,a:b,b:a,to:k1};graph.get(k2).push(q);edges.push(q)}
}
const inBounds=(p,pad=35)=>p[0]>minX-pad&&p[0]<maxX+pad&&p[1]>minZ-pad&&p[1]<maxZ+pad;
const roadSegments=[];
for(const [typ,w,one,name,p] of roads){
 for(let i=1;i<p.length;i++){
 const a=p[i-1],b=p[i];if(!inBounds(a,100)&&!inBounds(b,100))continue;let len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<.5||len>850)continue;
 quad(typ<=3?pave:[],a,b,w+4,.019);quad(typ<=3?broad:narrow,a,b,w,.04+(5-typ)*.001);
 if(typ<=3){
 if(!one)quad(center,a,b,.20,.062);
 for(let s=5;s<len-1;s+=11){
 const p0=[a[0]+(b[0]-a[0])*s/len,a[1]+(b[1]-a[1])*s/len],p1=[a[0]+(b[0]-a[0])*Math.min(s+4,len)/len,a[1]+(b[1]-a[1])*Math.min(s+4,len)/len];
 if(one&&w>6||w>11){quad(lane,p0,p1,.14,.065,one?0:w/4);if(!one)quad(lane,p0,p1,.14,.065,-w/4)}
 } 
 }
 edge(a,b,w,typ,name,one);roadSegments.push({a,b,w,typ,name});
 }
}
stripBatch(pave,pavement);stripBatch(narrow,localAsphalt);stripBatch(broad,asphalt);stripBatch(lane,white);stripBatch(center,yellow);
const grass=mat('#657f48'),waterMat=new THREE.MeshStandardMaterial({color:'#277b98',roughness:.18,metalness:.36});
for(const [n,p] of parks)mesh2D(p,.013,grass);
for(const [n,p] of water)mesh2D(p,.073,waterMat);
// Procedural architectural finishes, all original assets.
function texture(kind){
 const c=document.createElement('canvas');c.width=256;c.height=256;const g=c.getContext('2d');
 const base=['#b6aa9a','#52697e','#e2d5b9','#a5a5a4'][kind];g.fillStyle=base;g.fillRect(0,0,256,256);
 for(let y=0;y<256;y+=64){g.fillStyle=kind===1?'#93a9b6':'#f2e8d5';g.fillRect(0,y,256,4);
 for(let x=0;x<256;x+=32){g.fillStyle=kind===1?'#243e50':'#625e5f';g.fillRect(x+4,y+11,24,43);
 const val=rnd();g.fillStyle=val>.87?'#fff0b7':val>.36?'#59788b':'#354753';g.fillRect(x+6,y+13,20,37);
 g.fillStyle='#ffffff22';g.fillRect(x+6,y+13,3,37);g.fillStyle='#192b3944';g.fillRect(x+6,y+30,20,3);
 }}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(.095,.075);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t
}
const wallMats=[0,1,2,3].map(k=>mat('#ffffff',{map:texture(k),metalness:k===1?.45:.04,roughness:k===1?.4:.8}));
const roofs=['#908b81','#74818d','#c0b39d','#8d9095'].map(c=>mat(c));
const solidGrid=new Map(); const CELL=60;
function gridKey(x,z){return Math.floor(x/CELL)+':'+Math.floor(z/CELL)}
function addCollision(poly){const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1]);const b={poly,minx:Math.min(...xs),maxx:Math.max(...xs),minz:Math.min(...zs),maxz:Math.max(...zs)};for(let x=Math.floor(b.minx/CELL);x<=Math.floor(b.maxx/CELL);x++)for(let z=Math.floor(b.minz/CELL);z<=Math.floor(b.maxz/CELL);z++){const k=x+':'+z;if(!solidGrid.has(k))solidGrid.set(k,[]);solidGrid.get(k).push(b)}}
function inside(poly,x,z){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>z)!=(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
function blocked(x,z,r=1){
 if(x<minX+5||x>maxX-5||z<minZ+5||z>maxZ-5)return true;
 for(const o of solidGrid.get(gridKey(x,z))||[]){if(x<o.minx-r||x>o.maxx+r||z<o.minz-r||z>o.maxz+r)continue;if(inside(o.poly,x,z)||inside(o.poly,x+r,z)||inside(o.poly,x-r,z)||inside(o.poly,x,z+r)||inside(o.poly,x,z-r))return true}
 return false
}
function building(poly,h,type,name){
 if(poly.length<3)return;const cx=poly.reduce((s,p)=>s+p[0],0)/poly.length,cz=poly.reduce((s,p)=>s+p[1],0)/poly.length;
 const s=new THREE.Shape();s.moveTo(poly[0][0]-cx,-poly[0][1]+cz);for(const p of poly.slice(1))s.lineTo(p[0]-cx,-p[1]+cz);s.closePath();
 const g=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:1});g.rotateX(-Math.PI/2);
 const m=new THREE.Mesh(g,[roofs[type],wallMats[type]]);m.position.set(cx,0,cz);m.receiveShadow=true;m.castShadow=h>20;world.add(m);if(h>3)addCollision(poly);
 return [cx,cz,h,name]
}
const namedBuildings=[];for(const [h,t,n,p] of buildings){try{const b=building(p,h,t,n);if(b&&n)namedBuildings.push(b)}catch(e){console.warn('Footprint skipped',n)}}
for(const [n,p] of water)addCollision(p);
function sign(text,position,scale=27,background='#131f37',accent='#ffe4be'){
 const c=document.createElement('canvas');c.width=640;c.height=160;const ctx=c.getContext('2d');ctx.fillStyle=background;ctx.fillRect(0,0,640,160);ctx.strokeStyle=accent;ctx.lineWidth=6;ctx.strokeRect(8,8,624,144);ctx.fillStyle=accent;ctx.font='bold 57px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,320,80,605);
 const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,depthTest:true}));s.position.set(...position);s.scale.set(scale,scale*.25,1);world.add(s);return s
}
const landmarks=[
 {name:'Bellagio',p:geo(36.11274,-115.17430),color:'#72dcec'},
 {name:'Caesars Palace',p:geo(36.1161,-115.1746),color:'#ffdfaa'},
 {name:'Paris / Eiffel Tower',p:geo(36.11264,-115.1720),color:'#f9bf95'},
 {name:'High Roller',p:geo(36.117402,-115.168127),color:'#f0d2ff'},
 {name:'Sphere',p:geo(36.12111,-115.16194),color:'#ff94b9'},
 {name:'The Venetian',p:geo(36.1212,-115.1688),color:'#e5e3d0'},
 {name:'The Cosmopolitan',p:geo(36.1103,-115.1749),color:'#9cefff'},
 {name:'Flamingo',p:geo(36.1150,-115.1711),color:'#ff8db7'},
 {name:'The LINQ',p:geo(36.1170,-115.1700),color:'#b7d6ff'}
];
const at=n=>landmarks.find(l=>l.name===n).p;
const warmMetal=mat('#856b42',{metalness:.65,roughness:.36}),lightGold=mat('#edd9a1',{emissive:'#b48332',emissiveIntensity:.42});
const purpleGlow=mat('#ebcaff',{emissive:'#aa53ff',emissiveIntensity:1});
{
 const [x,z]=at('Paris / Eiffel Tower'),g=new THREE.Group();g.position.set(x,0,z);world.add(g);
 const levels=[0,36,70,101,130,154,165],radii=[24,16,9,5,3,1.4,.3];for(let i=0;i<levels.length-1;i++){for(const [sx,sz] of [[1,1],[1,-1],[-1,1],[-1,-1]]){
 const a=[sx*radii[i],levels[i],sz*radii[i]],b=[sx*radii[i+1],levels[i+1],sz*radii[i+1]];rod(g,a,b,1.2-i*.12,warmMetal);
 let ns=[-sx,sz];rod(g,a,[ns[0]*radii[i+1],levels[i+1],ns[1]*radii[i+1]],.42,warmMetal);
 rod(g,a,[-sx*radii[i],levels[i],sz*radii[i]],.45,warmMetal);rod(g,a,[sx*radii[i],levels[i],-sz*radii[i]],.45,warmMetal);
 }}
 box(g,[0,62,0],[21,3,21],lightGold);box(g,[0,113,0],[8,2,8],lightGold);sphere(g,[0,166,0],[1.1,1.1,1.1],lightGold);
 sign('PARIS',[x,16,z+28],32,'#402e38','#ffcb85');
}
let wheel;
{
 const [x,z]=at('High Roller'),g=new THREE.Group();g.position.set(x,0,z);world.add(g);
 const steel=mat('#d8dbe5',{metalness:.3,roughness:.45}),led=mat('#d6ccff',{emissive:'#ac78ff',emissiveIntensity:1.7});
 rod(g,[-24,0,-9],[0,82,0],1.9,steel);rod(g,[24,0,-9],[0,82,0],1.9,steel);rod(g,[-24,0,9],[0,82,0],1.6,steel);rod(g,[24,0,9],[0,82,0],1.6,steel);
 wheel=new THREE.Group();wheel.position.y=82;g.add(wheel);const ring=new THREE.Mesh(new THREE.TorusGeometry(72,1.35,8,96),led);wheel.add(ring);
 for(let i=0;i<28;i++){const a=i*TAU/28,p=[Math.cos(a)*72,Math.sin(a)*72,0];rod(wheel,[0,0,0],p,.37,steel);sphere(wheel,p,[3.9,3.1,3.9],purpleGlow)}
 sign('HIGH ROLLER',[x,15,z+25],27,'#1f2140','#e2d8ff');
}
let sphereMaterial,sphereCanvas,sphereCtx;
{
 const [x,z]=at('Sphere');sphereCanvas=document.createElement('canvas');sphereCanvas.width=1024;sphereCanvas.height=512;sphereCtx=sphereCanvas.getContext('2d');
 const tex=new THREE.CanvasTexture(sphereCanvas);tex.colorSpace=THREE.SRGBColorSpace;
 sphereMaterial=new THREE.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:'#fff',emissiveIntensity:.7,roughness:.45});
 const o=new THREE.Mesh(new THREE.SphereGeometry(78,56,40),sphereMaterial);o.scale.y=.78;o.position.set(x,54,z);world.add(o);
 addCollision(Array.from({length:20},(_,i)=>[x+78*Math.cos(i*TAU/20),z+78*Math.sin(i*TAU/20)]));sign('SPHERE',[x,13,z+86],37,'#2c1740','#ffb0e2');
}
function drawSphere(t){const c=sphereCtx,w=1024,h=512;const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#081937');g.addColorStop(.46,'#6c20a7');g.addColorStop(1,'#fa705d');c.fillStyle=g;c.fillRect(0,0,w,h);const x=512+Math.sin(t*.13)*80,y=252;c.fillStyle='#e9f0ff';c.beginPath();c.ellipse(x,y,175,124,0,0,TAU);c.fill();c.fillStyle='#65cdfe';c.beginPath();c.arc(x+Math.cos(t*.21)*35,y,77,0,TAU);c.fill();c.fillStyle='#101b30';c.beginPath();c.arc(x+Math.cos(t*.21)*35,y,38,0,TAU);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(x-14,y-25,17,0,TAU);c.fill();c.fillStyle='#06121c44';for(let a=0;a<w;a+=8)c.fillRect(a,0,1,h);for(let a=0;a<h;a+=8)c.fillRect(0,a,w,1);sphereMaterial.map.needsUpdate=true}
const fountain=[];
{
 const [x,z]=at('Bellagio');const blue=mat('#b7eef8',{emissive:'#50bde7',emissiveIntensity:.5,transparent:true,opacity:.75});for(let i=0;i<33;i++){let a=TAU*i/33;const px=x+Math.cos(a)*48,pz=z+Math.sin(a)*91;const o=new THREE.Mesh(cylGeo,blue);o.scale.set(.4,1,.4);o.position.set(px,1,pz);world.add(o);fountain.push(o)}
 sign('BELLAGIO',[x-56,13,z],44,'#344b4a','#fff0bb');
}
for(const l of landmarks.filter(l=>!['Bellagio','Paris / Eiffel Tower','High Roller','Sphere'].includes(l.name))){const [x,z]=l.p;sign(l.name.toUpperCase(),[x,25,z],Math.max(30,l.name.length*2.4),'#1b2a36',l.color)}
// Ground-level details: palms, streetlights and desert mountain silhouettes.
const trunkMat=mat('#77634d'),leafMat=mat('#506a38'),poleMat=mat('#59616a',{metalness:.65}),lampMat=mat('#f0dfb2',{emissive:'#f4c86a',emissiveIntensity:.8}), curb=mat('#a5a19b');
const palms=[],lampPositions=[];
for(const s of roadSegments){if(s.typ>2||s.w<7)continue;const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],len=Math.hypot(dx,dz);if(len<17)continue;
 for(let u=10;u<len-5;u+=rand(38,65)){const side=rnd()>.5?1:-1,x=s.a[0]+dx*u/len-dz/len*(s.w/2+3.5)*side,z=s.a[1]+dz*u/len+dx/len*(s.w/2+3.5)*side;if(blocked(x,z,2)||!inBounds([x,z],0))continue;if(rnd()<.55)palms.push([x,z]);else lampPositions.push([x,z]);}
}
for(const [x,z] of palms.slice(0,170)){let h=rand(6,10);rod(world,[x,0,z],[x+.3,h,z],.26,trunkMat);const crown=new THREE.Group();crown.position.set(x+.3,h,z);world.add(crown);for(let j=0;j<7;j++){const a=j*TAU/7+rand(-.2,.2);const leaf=new THREE.Mesh(new THREE.ConeGeometry(.68,3.8,4),leafMat);leaf.position.set(Math.cos(a)*1.6,-.25,Math.sin(a)*1.6);leaf.quaternion.setFromUnitVectors(Y,new V(Math.cos(a),-.24,Math.sin(a)).normalize());crown.add(leaf)}}
for(const [x,z] of lampPositions.slice(0,130)){rod(world,[x,0,z],[x,8,z],.12,poleMat);rod(world,[x,8,z],[x+1.6,8,z],.1,poleMat);box(world,[x+1.6,7.88,z],[.85,.2,.45],lampMat)}
const mountainMat=mat('#7e7480',{roughness:1});for(let i=0;i<42;i++){const a=i*TAU/42,dist=rand(1750,2150),o=new THREE.Mesh(new THREE.ConeGeometry(rand(200,420),rand(100,260),5),mountainMat);o.position.set(Math.sin(a)*dist,30,Math.cos(a)*dist);o.rotation.y=rand(0,Math.PI);world.add(o)}
// Merge stationary geometry by material and city block to keep the draw-call cost small.
function batchWorld(){
 world.updateMatrixWorld(true);const groups=new Map(),remove=[];const p=new V(),n=new V();
 const dynamic=new Set([...fountain]);if(wheel)wheel.traverse(m=>dynamic.add(m));
 world.traverse(o=>{
  if(!o.isMesh||dynamic.has(o)||o.material===sphereMaterial||o===plane)return;
  const g=o.geometry;g.computeBoundingBox();const gs=g.boundingBox.getSize(new V());
  if(gs.x>250||gs.y>250||gs.z>250)return;
  const pos=g.getAttribute('position'),normal=g.getAttribute('normal'),uv=g.getAttribute('uv');if(!pos||!normal||!uv)return;
  const idx=g.index,center=o.getWorldPosition(new V()),nm=new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
  const parts=Array.isArray(o.material)?g.groups:[{start:0,count:idx?idx.count:pos.count,materialIndex:0}];
  for(const part of parts){const m=Array.isArray(o.material)?o.material[part.materialIndex]:o.material;
   const key=m.uuid+':'+Math.floor(center.x/240)+':'+Math.floor(center.z/240)+':'+Number(o.castShadow);
   if(!groups.has(key))groups.set(key,{m,shadow:o.castShadow,p:[],n:[],uv:[]});const r=groups.get(key);
   for(let i=part.start;i<part.start+part.count;i++){const j=idx?idx.getX(i):i;p.fromBufferAttribute(pos,j).applyMatrix4(o.matrixWorld);n.fromBufferAttribute(normal,j).applyMatrix3(nm).normalize();r.p.push(p.x,p.y,p.z);r.n.push(n.x,n.y,n.z);r.uv.push(uv.getX(j),uv.getY(j));}
  }remove.push(o)
 });for(const o of remove)o.removeFromParent();
 for(const r of groups.values()){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(r.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(r.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(r.uv,2));g.computeBoundingSphere();const m=new THREE.Mesh(g,r.m);m.castShadow=r.shadow;m.receiveShadow=true;scene.add(m)}
}
batchWorld();
// Vehicles and pedestrians use a real road graph (fictional traffic gameplay).
const tire=mat('#15171c'),rim=mat('#c1c8d1',{metalness:.8,roughness:.38}),glass=mat('#273847',{metalness:.5,roughness:.22}),headlight=mat('#fdffef',{emissive:'#d8efff',emissiveIntensity:.35}),taillight=mat('#c92d37',{emissive:'#b31026',emissiveIntensity:.5});
const paints=['#c34044','#d9d3cc','#193858','#7f8e86','#efb348','#080d14','#809eb9','#c4c5cb','#8d439d'].map(color=>mat(color,{metalness:.55,roughness:.29}));
function human(color=mat('#374b67')){
 const g=new THREE.Group();const skin=mat(pick(['#bb8c66','#8e6348','#c69b82','#e1baa0','#704c3d']));const pants=mat(pick(['#253347','#36353f','#4a403e','#2b303a']));
 box(g,[0,1.26,0],[.51,.61,.29],color,true);sphere(g,[0,1.84,0],[.19,.23,.18],skin);box(g,[0,1.99,0],[.3,.11,.30],mat('#2d2426'));
 const legs=[],arms=[];
 for(const side of [-1,1]){const l=new THREE.Group();l.position.set(side*.145,.94,0);g.add(l);box(l,[0,-.35,0],[.21,.70,.23],pants,true);box(l,[0,-.73,.07],[.23,.18,.36],tire);legs.push(l);
 const a=new THREE.Group();a.position.set(side*.34,1.55,0);g.add(a);box(a,[0,-.30,0],[.15,.54,.17],color,true);sphere(a,[0,-.60,0],[.09,.105,.095],skin);arms.push(a)}
 return {g,legs,arms,phase:rand(0,TAU)}
}
function animatePerson(p,speed,dt){p.phase+=dt*Math.min(12,speed*1.9);const stride=Math.sin(p.phase)*Math.min(.82,speed*.16);p.legs[0].rotation.x=stride;p.legs[1].rotation.x=-stride;p.arms[0].rotation.x=-stride*.8;p.arms[1].rotation.x=stride*.8;}
const roundedGeo=(()=>{const sh=new THREE.Shape();let r=.07;sh.moveTo(-.5+r,-.5);sh.lineTo(.5-r,-.5);sh.quadraticCurveTo(.5,-.5,.5,-.5+r);sh.lineTo(.5,.5-r);sh.quadraticCurveTo(.5,.5,.5-r,.5);sh.lineTo(-.5+r,.5);sh.quadraticCurveTo(-.5,.5,-.5,.5-r);sh.lineTo(-.5,-.5+r);sh.quadraticCurveTo(-.5,-.5,-.5+r,-.5);const g=new THREE.ExtrudeGeometry(sh,{depth:.86,bevelEnabled:true,bevelThickness:.07,bevelSize:.035,bevelSegments:2,curveSegments:3,steps:1});g.translate(0,0,-.43);g.computeVertexNormals();return g})();
function rounded(parent,p,s,m){const o=new THREE.Mesh(roundedGeo,m);o.position.set(...p);o.scale.set(...s);o.castShadow=true;parent.add(o);return o}
function cabin(parent,w,l,h,m,paint){const bottomY=.84,topY=h+.14,baseZ=l*.29,topZ=l*.17,baseX=w*.43,topX=w*.36;
 const pts=[[-baseX,bottomY,-baseZ],[baseX,bottomY,-baseZ],[baseX,bottomY,baseZ],[-baseX,bottomY,baseZ],[-topX,topY,-topZ],[topX,topY,-topZ],[topX,topY,topZ],[-topX,topY,topZ]];
 const positions=[];for(const f of [[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])for(const i of [f[0],f[1],f[2],f[0],f[2],f[3]])positions.push(...pts[i]);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.computeVertexNormals();const o=new THREE.Mesh(g,m);parent.add(o);rounded(parent,[0,topY+.02,0],[topX*2.05,.12,topZ*2.05],paint);return o}
function carModel(paint,kind){
 const g=new THREE.Group(),w=kind===2?2.0:1.78,l=kind===2?5.1:4.55,h=kind===2?1.58:1.3;
 rounded(g,[0,.58,0],[w,.65,l],paint);
 box(g,[0,.35,.15],[w+.04,.16,l+.04],tire);
 cabin(g,w,l,kind===2?1.52:1.26,glass,paint);
 rounded(g,[0,.86,1.42],[w*.94,.14,l*.24],paint);rounded(g,[0,.86,-1.55],[w*.94,.14,l*.20],paint);
 if(kind===2)box(g,[0,1.40,-.44],[w*.9,.35,l*.46],paint,true);else if(kind===1)box(g,[0,1.02,-1.92],[w*.91,.05,.23],paint);
 const wheels=[];for(const x of [-1,1])for(const z of [-1,1]){const wheel=new THREE.Group();wheel.position.set(x*w*.53,.36,z*l*.31);g.add(wheel);const o=new THREE.Mesh(new THREE.CylinderGeometry(.355,.355,.24,18),tire);o.rotation.z=Math.PI/2;wheel.add(o);const ro=new THREE.Mesh(new THREE.CylinderGeometry(.23,.23,.25,12),rim);ro.rotation.z=Math.PI/2;wheel.add(ro);wheels.push(wheel)}
 for(const side of [-1,1]){box(g,[side*w*.32,.69,l/2+.015],[w*.26,.19,.055],headlight);box(g,[side*w*.32,.67,-l/2-.015],[w*.25,.18,.05],taillight);box(g,[side*(w/2+.07),1.05,.30],[.18,.15,.25],paint)}
 box(g,[0,.43,-l/2-.03],[.52,.16,.04],mat('#ddd9d3'));
 return {g,wheels}
}
const cars=[],peds=[],pedColors=['#644157','#455a73','#c19b70','#446758','#a6a9a8','#504858','#494b5d'].map(c=>mat(c));
const carNames=['Sable GT','Vortex Sport','Mesa SUV'];
function posOn(e,t){const dx=e.b[0]-e.a[0],dz=e.b[1]-e.a[1],len=e.len||Math.hypot(dx,dz),offset=Math.min(e.w*.24,4.5);return {x:e.a[0]+dx*t/len+dz/len*offset,z:e.a[1]+dz*t/len-dx/len*offset,heading:Math.atan2(dx,dz)}}
const wideEdges=edges.filter(e=>e.t<=3&&e.len>12&&inBounds(e.a,0)&&inBounds(e.b,0));
function spawnCar(edge,dist,park=false){
 const kind=Math.floor(rnd()*3),model=carModel(pick(paints),kind),p=posOn(edge,dist);model.g.position.set(p.x,0,p.z);model.g.rotation.y=p.heading;scene.add(model.g);
 const c={...model,kind,name:carNames[kind],edge,dist,heading:p.heading,speed:park?0:rand(9,16),target:rand(10,18),npc:true,park,claimed:false};cars.push(c);return c
}
for(let i=0;i<60;i++){const e=pick(wideEdges);if(e)spawnCar(e,rand(0,e.len),false)}
// Place a vehicle and the player beside the Strip at the central intersection.
const startGuess=geo(36.11295,-115.17262);
function distSeg(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],s=dx*dx+dz*dz;if(!s)return {dist:Math.hypot(x-a[0],z-a[1]),t:0};const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/s,0,1);return {dist:Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t),t}}
function nearestEdge(x,z,items=wideEdges){let best=null,bd=1e9;for(const e of items){const d=distSeg(x,z,e.a,e.b);if(d.dist<bd){best={e,t:d.t};bd=d.dist}}return best}
const near=nearestEdge(...startGuess,wideEdges.filter(e=>/Las Vegas Boulevard/i.test(e.name)));
const startCar=spawnCar(near.e,clamp(near.e.len*near.t,2,near.e.len-2),true);startCar.name='Sable GT';
const startPos=new V(startCar.g.position.x+Math.cos(startCar.heading)*3.4,0,startCar.g.position.z-Math.sin(startCar.heading)*3.4);
if(blocked(startPos.x,startPos.z,.8)){startPos.x=startCar.g.position.x-Math.cos(startCar.heading)*3.4;startPos.z=startCar.g.position.z+Math.sin(startCar.heading)*3.4}
const actor=human(mat('#c3b8b0'));actor.g.scale.setScalar(1.12);actor.g.position.copy(startPos);scene.add(actor.g);
let yaw=startCar.heading+Math.PI,pitch=.31,heading=startCar.heading,driven=null,vertical=0,playerY=0,playerSpeed=0,health=100,wanted=0,cash=250,stealTime=-1,gameTime=0,paused=true,night=false,nearCar=null,viewMap=false;
const startOffset=startPos.clone();
function spawnPed(x,z,h=rand(0,TAU),flee=0){const person=human(pick(pedColors));person.g.position.set(x,0,z);person.g.rotation.y=h;scene.add(person.g);peds.push({...person,heading:h,speed:rand(.8,1.9),turn:rand(2,6),flee});}
for(let i=0;i<100;i++){
 const e=pick(wideEdges);if(!e)continue;const t=rand(0,e.len),p=posOn(e,t),off=e.w/2+2;
 const x=p.x+Math.cos(p.heading)*off,z=p.z-Math.sin(p.heading)*off;
 if(!blocked(x,z,.7))spawnPed(x,z,p.heading);
}
const keys=new Set();
const touch=matchMedia('(pointer:coarse)').matches;
const clampYaw=a=>Math.atan2(Math.sin(a),Math.cos(a));
function lerpAngle(a,b,t){return a+clampYaw(b-a)*t}
let toastEnd=0;function toast(msg){$('toast').textContent=msg;$('toast').style.opacity=1;toastEnd=gameTime+3}
function setNight(val){
 night=val;hemi.intensity=val?1.2:2.55;hemi.color.set(val?'#8298d7':'#c4d7ff');sun.color.set(val?'#9ab2ff':'#ffd0a7');sun.intensity=val?.6:3;
 sky.material.uniforms.top.value.set(val?'#101c43':'#355b86');sky.material.uniforms.horizon.value.set(val?'#49314f':'#ffb88a');scene.fog.color.set(val?'#252640':'#b59d9a');scene.fog.density=val?.0008:.00062;
 lampMat.emissiveIntensity=val?2.5:.35;headlight.emissiveIntensity=val?2:.35;taillight.emissiveIntensity=val?1.7:.5;
 wallMats.forEach((m,i)=>{m.emissive.set(val?'#5b536d':'#000000');m.emissiveMap=val?m.map:null;m.emissiveIntensity=val?.24:0;m.needsUpdate=true});
}
setNight(false);
function toggleMap(){viewMap=!viewMap;$('mapBox').classList.toggle('big',viewMap)}
function resetGame(){if(driven){driven.npc=false;driven=null}actor.g.visible=true;actor.g.position.copy(startOffset);playerY=0;vertical=0;yaw=startCar.heading+Math.PI;playerSpeed=0;wanted=0;cash=250;health=100;camera.position.set(startOffset.x+12,9,startOffset.z+15);toast('Back on the Strip')}
function nearestCar(){
 let best=null,bd=6.3;for(const c of cars){const d=c.g.position.distanceTo(actor.g.position);if(d<bd){best=c;bd=d}}return best
}
function interact(){
 if(driven){const c=driven;c.speed*=.28;let x=c.g.position.x+Math.cos(c.heading)*2.3,z=c.g.position.z-Math.sin(c.heading)*2.3;if(blocked(x,z,.7)){x=c.g.position.x-Math.cos(c.heading)*2.3;z=c.g.position.z+Math.sin(c.heading)*2.3}actor.g.position.set(x,0,z);actor.g.rotation.y=c.heading;actor.g.visible=true;driven=null;playerSpeed=0;toast('Vehicle exited');return}
 const c=nearestCar();if(!c){toast('Move closer to a vehicle');return}
 if(c.npc){spawnPed(c.g.position.x+Math.cos(c.heading)*2.2,c.g.position.z-Math.sin(c.heading)*2.2,c.heading+Math.PI*.5,7);toast('Driver fled • 1 star');wanted=Math.min(5,wanted+1);stealTime=gameTime}
 else toast('You took the '+c.name);
 c.npc=false;c.park=false;c.claimed=true;driven=c;actor.g.visible=false;yaw=c.heading+Math.PI;
}
function pause(v){paused=v;$('menu').classList.toggle('hidden',!v);if(v){keys.clear();if(document.pointerLockElement)document.exitPointerLock()}else if(!touch&&renderer.domElement.requestPointerLock){renderer.domElement.requestPointerLock()?.catch?.(()=>{})}}
function tap(code){if(code==='KeyE')interact();if(code==='KeyM')toggleMap();if(code==='KeyN'){setNight(!night);toast(night?'Nightfall':'Sunset')}if(code==='KeyR')resetGame()}
document.addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD','KeyE','KeyM','KeyN','KeyR','ShiftLeft'].includes(e.code))e.preventDefault();
 if(e.code==='Escape'){pause(!paused);return}if(paused)return;keys.add(e.code);if(!e.repeat)tap(e.code)});
document.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>keys.clear());
document.addEventListener('mousemove',e=>{if(paused)return;if(document.pointerLockElement===renderer.domElement||e.buttons===1){yaw-=e.movementX*.0035;pitch=clamp(pitch+e.movementY*.0025,.09,.78)}});
renderer.domElement.addEventListener('click',()=>{if(!paused&&!touch&&!document.pointerLockElement)renderer.domElement.requestPointerLock?.()?.catch?.(()=>{})});
let touchLook=null;renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')touchLook={id:e.pointerId,x:e.clientX,y:e.clientY}});renderer.domElement.addEventListener('pointermove',e=>{if(touchLook?.id===e.pointerId){yaw-=(e.clientX-touchLook.x)*.007;pitch=clamp(pitch+(e.clientY-touchLook.y)*.004,.1,.75);touchLook={id:e.pointerId,x:e.clientX,y:e.clientY}}});renderer.domElement.addEventListener('pointerup',()=>touchLook=null);
for(const b of document.querySelectorAll('.touch-button')){b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(b.dataset.key)keys.add(b.dataset.key);if(b.dataset.tap)tap(b.dataset.tap)});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>{if(b.dataset.key)keys.delete(b.dataset.key)})}
$('play').addEventListener('click',()=>pause(false));$('reset').addEventListener('click',resetGame);
function updateTraffic(dt){
 const focus=driven?driven.g.position:actor.g.position;
 for(const c of cars){
 if(!c.npc||c.park)continue;let e=c.edge;if(!e)continue;
 const close=c.g.position.distanceTo(focus);const goal=close<6&&!driven?1.7:c.target;
 c.speed=THREE.MathUtils.lerp(c.speed,goal,dt*2);c.dist+=dt*c.speed;
 if(c.dist>=e.len){const rest=c.dist-e.len;let opts=(graph.get(e.to)||[]).filter(n=>key(n.b)!==key(e.a)&&n.t<=4);
 if(!opts.length)opts=(graph.get(e.to)||[]).filter(n=>n.t<=4);
 if(!opts.length){const rev={...e,a:e.b,b:e.a,to:key(e.a)};opts=[rev]}
 const same=opts.filter(n=>n.name&&n.name===e.name);c.edge=pick(same.length&&rnd()<.80?same:opts);c.dist=Math.min(rest,c.edge.len);e=c.edge;
 }
 const p=posOn(e,c.dist);c.g.position.x=THREE.MathUtils.lerp(c.g.position.x,p.x,Math.min(1,dt*11));c.g.position.z=THREE.MathUtils.lerp(c.g.position.z,p.z,Math.min(1,dt*11));c.heading=lerpAngle(c.heading,p.heading,Math.min(1,dt*8));c.g.rotation.y=c.heading;
 c.wheels.forEach(o=>o.rotation.x+=c.speed*dt*2.8);
 }
}
function move(pos,dx,dz,r){if(!blocked(pos.x+dx,pos.z+dz,r)){pos.x+=dx;pos.z+=dz;return true}if(!blocked(pos.x+dx,pos.z,r))pos.x+=dx;if(!blocked(pos.x,pos.z+dz,r))pos.z+=dz;return false}
function updatePlayer(dt){
 if(keys.has('ArrowLeft'))yaw+=dt*1.8;if(keys.has('ArrowRight'))yaw-=dt*1.8;
 if(keys.has('ArrowUp'))pitch=clamp(pitch-dt*.7,.09,.8);if(keys.has('ArrowDown'))pitch=clamp(pitch+dt*.7,.09,.8);
 const forward=Number(keys.has('KeyW'))-Number(keys.has('KeyS')),side=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
 if(driven){
 const c=driven,accel=forward>0?12:forward<0?(c.speed>2?-28:-7):0,drag=keys.has('Space')?4:forward===0?.95:.22;
 c.speed=clamp(c.speed+accel*dt,-9,c.kind===1?40:c.kind===2?31:35);c.speed*=Math.max(0,1-drag*dt);
 if(Math.abs(c.speed)>.15&&side){const steer=side*dt*1.19*(.45+Math.min(Math.abs(c.speed)/8,1))*(c.speed<0?-1:1);c.heading-=steer;}
 c.g.rotation.y=c.heading;const dx=Math.sin(c.heading)*c.speed*dt,dz=Math.cos(c.heading)*c.speed*dt;
 const prev=c.g.position.clone();if(!move(c.g.position,dx,dz,1.6)){c.speed*=-.18;health=Math.max(30,health-2)}
 for(const oth of cars){if(oth!==c&&Math.abs(oth.g.position.x-c.g.position.x)<2.4&&Math.abs(oth.g.position.z-c.g.position.z)<3.2&&oth.g.position.distanceTo(c.g.position)<2.85){c.g.position.copy(prev);c.speed*=.31;break}}
 c.wheels.forEach(w=>w.rotation.x+=dt*c.speed*2.9);playerSpeed=Math.abs(c.speed);
 if(!keys.has('ArrowLeft')&&!keys.has('ArrowRight'))yaw=lerpAngle(yaw,c.heading+Math.PI,Math.min(1,dt*.85));
 }else{
 const speed=keys.has('ShiftLeft')?8.8:4.7;
 let dx=-Math.sin(yaw)*forward+Math.cos(yaw)*side,dz=-Math.cos(yaw)*forward-Math.sin(yaw)*side;const l=Math.hypot(dx,dz);
 if(l){dx/=l;dz/=l;heading=Math.atan2(dx,dz);actor.g.rotation.y=lerpAngle(actor.g.rotation.y,heading,Math.min(1,dt*16));move(actor.g.position,dx*speed*dt,dz*speed*dt,.54);playerSpeed=speed}else playerSpeed=0;
 if(keys.has('Space')&&playerY<.04&&vertical<=0)vertical=4.8;vertical-=dt*13;playerY=Math.max(0,playerY+vertical*dt);if(playerY===0)vertical=0;actor.g.position.y=playerY;animatePerson(actor,playerSpeed,dt);
 }
}
function updatePeds(dt){
 const f=driven?driven.g.position:actor.g.position;
 for(const p of peds){const pos=p.g.position;const d=Math.hypot(f.x-pos.x,f.z-pos.z);
 if(driven&&d<12&&Math.abs(driven.speed)>3){p.heading=Math.atan2(pos.x-f.x,pos.z-f.z);p.flee=2}
 if(p.flee>0)p.flee-=dt;p.turn-=dt;if(p.turn<0){p.heading+=rand(-.9,.9);p.turn=rand(2,6)}
 const v=p.flee>0?4.4:p.speed,dx=Math.sin(p.heading)*v*dt,dz=Math.cos(p.heading)*v*dt;if(!move(pos,dx,dz,.31)){p.heading+=Math.PI*rand(.65,1.2);p.turn=rand(1,3)}
 p.g.rotation.y=lerpAngle(p.g.rotation.y,p.heading,Math.min(1,dt*10));animatePerson(p,v,dt);p.g.visible=d<150;
 }
}
const target=new V(),camPos=new V();
function updateCamera(dt,snap=false){const focus=driven?driven.g.position:actor.g.position,dist=driven?11.5:7.2;target.set(focus.x,focus.y+(driven?1.35:1.5),focus.z);
 const horizontal=dist*Math.cos(pitch),desired=new V(target.x+Math.sin(yaw)*horizontal,target.y+dist*Math.sin(pitch)+1.05,target.z+Math.cos(yaw)*horizontal);
 // Keep the camera in front of walls rather than inside a building.
 for(let t=.15;t<=1;t+=.12){const p=target.clone().lerp(desired,t);if(blocked(p.x,p.z,.25)){desired.copy(target).lerp(desired,Math.max(.16,t-.13));desired.y+=.55;break}}
 camera.position.lerp(desired,snap?1:Math.min(1,dt*9));camera.lookAt(target);
 sun.position.set(focus.x-75,90,focus.z+72);sun.target.position.set(focus.x,0,focus.z);sky.position.copy(camera.position);
}
const map=$('map'),ctx=map.getContext('2d'),mapCache=document.createElement('canvas');mapCache.width=840;mapCache.height=1000;const mc=mapCache.getContext('2d'),sx=mapCache.width/(maxX-minX),sz=mapCache.height/(maxZ-minZ);
function mapXY(p){return [(p[0]-minX)*sx,(p[1]-minZ)*sz]}
mc.fillStyle='#222b3b';mc.fillRect(0,0,mapCache.width,mapCache.height);
for(const [h,t,n,p] of buildings){mc.beginPath();for(let i=0;i<p.length;i++){const a=mapXY(p[i]);if(!i)mc.moveTo(...a);else mc.lineTo(...a)}mc.closePath();mc.fillStyle='#37414e';mc.fill();}
for(const [n,p] of water){mc.beginPath();for(let i=0;i<p.length;i++){const a=mapXY(p[i]);if(!i)mc.moveTo(...a);else mc.lineTo(...a)}mc.closePath();mc.fillStyle='#257588';mc.fill()}
for(const [t,w,one,n,p] of [...roads].reverse()){mc.beginPath();for(let i=0;i<p.length;i++){const a=mapXY(p[i]);if(!i)mc.moveTo(...a);else mc.lineTo(...a)}mc.strokeStyle=t<3?'#84919a':'#4b5862';mc.lineWidth=Math.max(1,w*sx);mc.stroke();}
mc.font='bold 10px Arial';for(const l of landmarks){const a=mapXY(l.p);mc.fillStyle=l.color;mc.beginPath();mc.arc(...a,4.5,0,TAU);mc.fill();mc.fillStyle='#edf1ff';mc.fillText(l.name,a[0]+7,a[1]-5)}
function minimap(){const f=driven?driven.g.position:actor.g.position,[px,py]=mapXY([f.x,f.z]),w=map.width,h=map.height;ctx.fillStyle='#222b3b';ctx.fillRect(0,0,w,h);
 let scale=viewMap?Math.min(w/mapCache.width,h/mapCache.height):1.45,ox=viewMap?(w-mapCache.width*scale)/2:w/2-px*scale,oy=viewMap?(h-mapCache.height*scale)/2:h/2-py*scale;
 ctx.drawImage(mapCache,ox,oy,mapCache.width*scale,mapCache.height*scale);
 for(const c of cars){let [a,b]=mapXY([c.g.position.x,c.g.position.z]);ctx.fillStyle=c===driven?'#ffdf97':c.npc?'#b8c1d3':'#f1a868';ctx.fillRect(ox+a*scale-1.5,oy+b*scale-1.5,3,3)}
 ctx.save();ctx.translate(ox+px*scale,oy+py*scale);ctx.rotate(Math.PI-(driven?driven.heading:heading));ctx.fillStyle='#ffb36c';ctx.strokeStyle='#fff';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(6,7);ctx.lineTo(0,4);ctx.lineTo(-6,7);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();ctx.fillStyle='#fff';ctx.font='bold 12px Arial';ctx.fillText('N',9,18)
}
const discovered=new Set();let hudTick=0;
function updateHUD(dt){
 hudTick+=dt;if(hudTick>.16){hudTick=0;const f=driven?driven.g.position:actor.g.position;for(const l of landmarks){if(!discovered.has(l.name)&&Math.hypot(f.x-l.p[0],f.z-l.p[1])<45){discovered.add(l.name);cash+=100;toast('Discovered '+l.name+' • +$100')}}const e=nearestEdge(f.x,f.z,edges.filter(e=>e.name));$('location').textContent=(e?.e.name||'LAS VEGAS STRIP').toUpperCase().slice(0,32);$('cash').textContent='$'+String(cash).padStart(6,'0');$('stars').textContent='★'.repeat(wanted)+'☆'.repeat(5-wanted);$('vehicle').textContent=driven?driven.name.toUpperCase():'ON FOOT';$('speed').innerHTML=Math.round(playerSpeed*2.237)+' <small>MPH</small>';const min=Math.floor(gameTime/7)%60;$('clock').textContent=(night?'22':'18')+':'+String(min).padStart(2,'0');minimap();
 nearCar=driven?null:nearestCar();$('status').innerHTML=driven?'<span class="prompt"><span class="key">E</span> Exit vehicle</span>':nearCar?'<span class="prompt"><span class="key">E</span> '+(nearCar.npc?'Take vehicle':'Enter vehicle')+' · '+nearCar.name+'</span>':'';
 if(wanted&&gameTime-stealTime>35){wanted--;stealTime=gameTime;toast(wanted?'Heat reduced':'Heat cleared')}
 }
 if(gameTime>toastEnd)$('toast').style.opacity=0;
}
let last=performance.now(),frame=0;
function loop(now){let dt=Math.min(.12,(now-last)/1000);last=now;
 if(!paused){gameTime+=dt;updatePlayer(dt);updateTraffic(dt);updatePeds(dt);updateHUD(dt)}
 const focus=driven?driven.g.position:actor.g.position;for(const c of cars)c.g.visible=c===driven||c.g.position.distanceTo(focus)<(lowQuality?150:270);for(const p of peds)p.g.visible=p.g.position.distanceTo(focus)<(lowQuality?80:150);
 if(wheel)wheel.rotation.z-=dt*.016;
 for(let i=0;i<fountain.length;i++){const h=2.5+Math.max(0,Math.sin(now*.0013+i*.48))*12;fountain[i].scale.y=h;fountain[i].position.y=.5+h/2}
 if(frame++%30===0)drawSphere(now*.001);
 updateCamera(dt);renderer.render(scene,camera);requestAnimationFrame(loop);
}
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(lowQuality?Math.min(devicePixelRatio,.85):Math.min(devicePixelRatio,1.5))});
updateCamera(1,true);minimap();drawSphere(0);$('play').disabled=false;$('play').textContent='Enter Las Vegas';$('load').textContent=roads.length.toLocaleString()+' road segments • '+buildings.length.toLocaleString()+' building footprints • '+landmarks.length+' landmarks';
window.__vegas={get state(){return {paused,location:actor.g.position.toArray(),vehicle:driven?.name||null,carPosition:driven?.g.position.toArray()||null,speed:playerSpeed,wanted,cars:cars.length,peds:peds.length,night,roads:roads.length,buildings:buildings.length}},renderer,scene,camera};
requestAnimationFrame(loop);
