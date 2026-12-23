"use strict";
// Paired ribbons sample the same height field as the tires. An edge highlight
// and alternating tread blocks keep individual tracks legible near the camera.
const imprints = [],
  trackCount = 460;
for (let side of [-1, 1]) {
  let g = new T.BufferGeometry(),
    verts = new Float32Array(trackCount * 18),
    uvs = new Float32Array(trackCount * 12);
  g.setAttribute(
    "position",
    new T.BufferAttribute(verts, 3).setUsage(T.DynamicDrawUsage),
  );
  g.setAttribute("uv", new T.BufferAttribute(uvs, 2));
  let mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    vertexShader: `varying vec2 st;varying float d;void main(){st=uv;vec4 mv=modelViewMatrix*vec4(position,1.);d=length(mv.xyz);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying vec2 st;varying float d;
  void main(){
   float u=abs(st.x-.5)*2.;
   float block=smoothstep(.29,.38,abs(fract(st.y*6.8-u*.28)-.5));
   float ridge=smoothstep(.69,.89,u);
   vec3 col=mix(vec3(.24,.107,.041),vec3(.995,.785,.521),ridge);
   gl_FragColor=vec4(col,(1.-smoothstep(.85,1.,u))*(.29+block*.23+ridge*.19)*(1.-smoothstep(23.,85.,d)));
  }`,
  });
  let mesh = new T.Mesh(g, mat);
  mesh.frustumCulled = false;
  world.add(mesh);
  imprints.push({ side, g, verts, uvs, index: 0, len: 0 });
}
function tracks() {
  for (let track of imprints) {
    const w = wheels.find((w) => w.s === track.side && w.end === 1);
    if (!w.contact) {
      track.last = null;
      continue;
    }
    let p = w.world;
    if (track.last && p.distanceTo(track.last) < 0.224) continue;
    let edge = 0.242 + (diameter - 38) * 0.003 + min(0.074, state.slip * 0.012);
    let segment = [-1, 1].map((s) => {
      let x = p.x + edge * s * cos(state.yaw),
        z = p.z - edge * s * sin(state.yaw);
      return V(x, height(x, z) + 0.017, z);
    });
    if (track.last && p.distanceTo(track.last) < 3.8) {
      let d = track.len + p.distanceTo(track.last);
      let i = track.index * 6,
        j = 0;
      for (let n of [0, 1, 2, 2, 1, 3]) {
        const which = n < 2 ? track.previous : segment;
        which[n % 2].toArray(track.verts, 3 * (i + j));
        track.uvs[2 * (i + j)] = n % 2;
        track.uvs[2 * (i + j) + 1] = n < 2 ? track.len : d;
        j++;
      }
      track.g.attributes.position.needsUpdate = true;
      track.g.attributes.uv.needsUpdate = true;
      track.index = (track.index + 1) % trackCount;
      track.len = d;
    }
    track.previous = segment;
    track.last = p.clone();
  }
}
const grains = 540,
  dustdata = Array.from({ length: grains }, () => ({
    p: V(),
    v: V(),
    life: 0,
    total: 1,
  })),
  dustgeo = new T.BufferGeometry();
let dustIndex = 0,
  spawn = 0;
for (let [key, n] of [
  ["position", 3],
  ["info", 3],
])
  dustgeo.setAttribute(
    key,
    new T.BufferAttribute(new Float32Array(grains * n), n),
  );
const cloud = new T.Points(
  dustgeo,
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { n: { value: noise } },
    vertexShader: `attribute vec3 info;varying vec3 v;void main(){v=info;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(info.x*910./max(1.,-mv.z),1.,232.);}`,
    fragmentShader: `varying vec3 v;uniform sampler2D n;void main(){
 vec2 q=gl_PointCoord-.5;float u=texture2D(n,gl_PointCoord*.8+vec2(v.z)).r;
 float a=(1.-smoothstep(.055,.47,length(q)+.19*(u-.5)))*v.y;
 gl_FragColor=vec4(mix(vec3(.83,.596,.344),vec3(1.,.867,.679),u),a);
 }`,
  }),
);
cloud.frustumCulled = false;
world.add(cloud);
function particles(dt) {
  let speed = abs(state.v);
  if (speed > 1.1) spawn += dt * min(235, speed * 7 + state.slip * 16);
  while (spawn >= 1) {
    spawn--;
    let w = wheels[random() > 0.5 ? 1 : 3];
    if (!w.contact) continue;
    const grain = random() < 0.34,
      a = dustdata[dustIndex++ % grains],
      s = sin(state.yaw),
      c = cos(state.yaw);
    a.life = a.total = grain ? 0.43 + random() * 0.38 : 1.25 + random() * 1.57;
    a.p.copy(w.world);
    a.p.y += 0.14;
    const fling = state.v * (0.04 + random() * 0.18);
    a.v.set(
      fling * s + (random() - 0.5) * 2 + 1,
      random() * (grain ? 4.5 : 1.27) + min(1, state.slip * 0.13),
      fling * c + (random() - 0.5) * 1.6,
    );
    a.grain = grain;
    a.size = 0.71 + random() * 1.05;
    a.alpha = 0.113 + state.soft * 0.147 + min(0.11, state.slip * 0.014);
  }
  dustdata.forEach((a, i) => {
    a.life -= dt;
    if (a.life <= 0) {
      dustgeo.attributes.info.setXYZ(i, 0, 0, 0);
      return;
    }
    a.p.addScaledVector(a.v, dt);
    if (a.grain) a.v.y -= dt * 9.81;
    let f = a.life / a.total;
    dustgeo.attributes.position.setXYZ(i, a.p.x, a.p.y, a.p.z);
    dustgeo.attributes.info.setXYZ(
      i,
      a.grain ? 0.023 : a.size * (0.43 + 2.9 * (1 - f)),
      a.grain ? f : a.alpha * f * f,
      i * 0.618,
    );
  });
  dustgeo.attributes.position.needsUpdate =
    dustgeo.attributes.info.needsUpdate = true;
}
