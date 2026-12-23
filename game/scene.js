"use strict";
const T = THREE,
  $ = (id) => document.getElementById(id),
  V = (...a) => new T.Vector3(...a),
  { PI, sin, cos, abs, hypot, min, max, atan2, random } = Math,
  tau = 2 * PI,
  clamp = (v, a, b) => min(b, max(a, v)),
  mix = (a, b, t) => a + (b - a) * t;
const renderer = new T.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  }),
  scene = new T.Scene(),
  cam = new T.PerspectiveCamera(67, 1, 0.06, 1600),
  mirror = cam.clone(),
  rt = new T.WebGLRenderTarget(640, 360);
document.body.prepend(renderer.domElement);
renderer.outputEncoding = T.sRGBEncoding;
scene.background = new T.Color(0x39305c);
scene.fog = new T.FogExp2(0x302b51, 0.00355);
scene.add(new T.HemisphereLight(0xffedff, 0x71639e, 0.85));
const moon = new T.DirectionalLight(0xaccdff, 0.78);
moon.position.set(30, 50, 10);
scene.add(moon);
const size = new T.Vector2();
function resize() {
  renderer.setPixelRatio(min(1.5, devicePixelRatio, 1800 / innerWidth));
  renderer.setSize(innerWidth, innerHeight);
  renderer.getDrawingBufferSize(size);
  cam.aspect = mirror.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  mirror.updateProjectionMatrix();
  rt.setSize(Math.round(size.x * 0.4), Math.round(size.y * 0.4));
}
onresize = resize;
resize();
const sky = new T.Mesh(
  new T.SphereGeometry(1150, 48, 24),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `
varying vec3 v;
void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`,
    fragmentShader: `
varying vec3 v;
void main(){
 vec3 p=normalize(v);
 float h=max(0.,p.y);
 vec3 col=mix(vec3(.99,.39,.32),vec3(.22,.17,.44),smoothstep(-.05,.19,h));
 col=mix(col,vec3(.018,.032,.105),smoothstep(.09,.57,h));
 vec3 cell=floor(p*540.);
 float s=fract(sin(dot(cell,vec3(123.1,87.7,33.7)))*4937.);
 float d=distance(p,normalize(vec3(.19,.44,-1.)));
 col+=vec3(.9,.95,1.)*(.085*exp(-9.*d)+.85*(1.-smoothstep(.028,.029,d)));
 col+=step(.998,s)*max(0.,1.-length(fract(p*540.)-.5)*2.)*smoothstep(.14,.55,h);
 gl_FragColor=vec4(col,1.);
}`,
  }),
);
scene.add(sky);
const loader = new T.GLTFLoader(),
  assets = {},
  types = ["coupe", "sedan", "suv", "pickup"],
  people = ["player", "tourist", "runner", "local", "dealer"],
  gear = ["fists", "pistol", "smg", "shotgun", "rifle", "sniper", "revolver"];
async function load(name) {
  let res = await fetch(
    window.embedded?.[name] || "models/" + name + ".glb.gz",
  );
  if (!res.ok) throw Error(name);
  let data = await new Response(
    res.body.pipeThrough(new DecompressionStream("gzip")),
  ).arrayBuffer();
  let obj = await new Promise((ok, no) =>
    loader.parse(data, "", (g) => ok(g.scene), no),
  );
  assets[name] = obj;
  // Bake base colors to vertices so each articulated part takes one draw per finish.
  for (let node of [...obj.children]) {
    if (node.name === "Screen") continue;
    const sets = {};
    node.traverse((o) => {
      if (!o.isMesh) return;
      let m = o.material,
        c = m.color,
        kind = m.name.replace(/^[0-9a-f]{6}/, "") || "solid";
      if (kind === "lit") c = m.emissive;
      const g = o.geometry.clone();
      let colors = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i);
      g.setAttribute("color", new T.BufferAttribute(colors, 3));
      (sets[kind] ??= []).push(g);
    });
    let root = new T.Group();
    root.name = node.name;
    root.position.copy(node.position);
    root.quaternion.copy(node.quaternion);
    root.scale.copy(node.scale);
    for (let [k, gs] of Object.entries(sets)) {
      let g =
        gs.length === 1
          ? gs[0]
          : T.BufferGeometryUtils.mergeBufferGeometries(gs);
      const m =
        k === "lit"
          ? new T.MeshBasicMaterial({ vertexColors: true })
          : new T.MeshStandardMaterial({
              vertexColors: k !== "paintmetal",
              roughness: k.includes("metal") ? 0.26 : 0.82,
            });
      m.name = k;
      if (k === "window") {
        m.transparent = true;
        m.opacity = 0.38;
        m.depthWrite = false;
      }
      if (k === "glass" || k === "asphalt" || k === "paintmetal") shade(m, k);
      root.add(new T.Mesh(g, m));
    }
    obj.remove(node);
    obj.add(root);
  }
}
function shade(m, k) {
  m.customProgramCacheKey = () => k;
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      "varying vec3 wp;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nwp=(modelMatrix*vec4(position,1.)).xyz;",
      );
    s.uniforms.reflection = { value: rt.texture };
    s.uniforms.res = { value: size };
    s.fragmentShader =
      `varying vec3 wp;uniform sampler2D reflection;uniform vec2 res;
 float hash(vec2 p){return fract(sin(dot(p,vec2(41.23,289.33)))*4571.13);}
 ` +
      s.fragmentShader.replace(
        "gl_FragColor = vec4( outgoingLight, diffuseColor.a );",
        (k === "glass"
          ? `
 vec2 coord=vec2((wp.x+wp.z)/2.45,wp.y/3.1);
 vec2 f=fract(coord);float t=hash(floor(coord));
 float win=step(.11,f.x)*step(.24,f.y)*step(f.y,.86)*step(.32,t);
 outgoingLight*=.52;
 outgoingLight+=mix(vec3(1.,.56,.21),vec3(.34,.61,1.),step(.83,t))*win*(.12+.94*hash(floor(coord)+39.));
 `
          : k === "asphalt"
            ? `
 vec2 uv=gl_FragCoord.xy/res;
 float grain=hash(floor(wp.xz*28.));
 float wave=sin(wp.z*18.+sin(wp.x*23.))*.002;
 vec3 ref=texture2D(reflection,vec2(uv.x,1.-uv.y+wave)+(grain-.5)*vec2(.003,.019)).rgb;
 float lane=min(abs(mod(wp.x+60.,120.)-60.),abs(mod(wp.z+80.,160.)-80.));
 float sheen=.18+.07*sin(lane*2.8)+.07*sin(wp.z*.4+wp.x*.22);
 outgoingLight=outgoingLight*(.54+grain*.72)+ref*sheen;
 `
            : `
 vec3 n=inverseTransformDirection(normal,viewMatrix);
 vec3 dir=reflect(normalize(wp-cameraPosition),n);
 float fres=pow(1.-abs(dot(n,normalize(cameraPosition-wp))),3.);
 outgoingLight+=vec3(.15,.12,.28)*max(dir.y,0.)+.25*fres;
 outgoingLight+=mix(vec3(1.,.22,.08),vec3(.11,.67,1.),step(0.,dir.x))*pow(max(0.,cos(22.*dir.x+wp.z*.18)),44.)*.56;
 `) + "gl_FragColor = vec4(outgoingLight,diffuseColor.a);",
      );
  };
}
const show = document.createElement("video");
show.src = window.embedded?.movie || "show.mp4";
show.muted = true;
show.loop = true;
show.playsInline = true;
const clockUniform = { value: 0 };
function sphere() {
  let screen = assets.strip.getObjectByName("Screen");
  const texture = new T.VideoTexture(show);
  screen.material = new T.ShaderMaterial({
    uniforms: {
      movie: { value: texture },
      time: clockUniform,
      ready: { value: 0 },
    },
    vertexShader: `varying vec3 v;void main(){v=position-vec3(59.,31.,-80.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform sampler2D movie;uniform float time;uniform float ready;varying vec3 v;
 void main(){
 vec3 p=normalize(v);
 vec2 uv=vec2(.5+atan(p.x+p.z,p.z-p.x)/6.283185,.5+asin(p.y)/3.14159);
 vec3 rgb=texture2D(movie,uv).rgb;
 if(ready<.5)rgb=.6+.4*sin(vec3(0.,2.,4.)+p.y*9.+p.x*7.+time*2.);
 gl_FragColor=vec4(rgb*(.94+.06*sin(uv.y*1050.)),1.);
 }`,
  });
  show.addEventListener(
    "playing",
    () => (screen.material.uniforms.ready.value = 1),
  );
  show.play().catch(() => {});
}
function gradient() {
  let c = document.createElement("canvas");
  c.width = c.height = 128;
  let ctx = c.getContext("2d"),
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let [k, v] of [
    [0, 1],
    [0.09, 0.62],
    [0.31, 0.22],
    [1, 0],
  ])
    g.addColorStop(k, "rgba(255,255,255," + v + ")");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}
const soft = gradient();
function patch(parent, x, y, z, w, h, color, alpha = 0.65) {
  let o = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({
      map: soft,
      color,
      transparent: true,
      opacity: alpha,
      depthWrite: false,
      blending: color ? T.AdditiveBlending : T.NormalBlending,
    }),
  );
  o.position.set(x, y, z);
  o.rotation.x = -PI / 2;
  parent.add(o);
  return o;
}
function glow(parent, x, y, z, w, c, o) {
  let light = new T.Sprite(
    new T.SpriteMaterial({
      map: soft,
      color: c,
      transparent: true,
      opacity: o,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  light.position.set(x, y, z);
  light.scale.set(w, w, 1);
  parent.add(light);
  return light;
}
const jets = [];
function setupCity() {
  const map = assets.strip;
  scene.add(map, assets.street, assets.resorts);
  sphere();
  let lamps = [];
  for (let x of [-14, 14])
    for (let j = -3; j < 3; j++)
      for (let k of [36, 70, 102, 136]) lamps.push(x, 8.65, j * 160 + k);
  let geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(lamps, 3));
  scene.add(
    new T.Points(
      geo,
      new T.PointsMaterial({
        color: 0xffdb97,
        map: soft,
        size: 8,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    ),
  );
  for (let j = 0; j < 17; j++) {
    let jet = new T.Mesh(
      new T.CylinderGeometry(0.13, 0.45, 1, 7),
      new T.MeshBasicMaterial({
        color: 0x99ebff,
        transparent: true,
        opacity: 0.7,
      }),
    );
    jet.position.set(-36, 0, 48 + j * 4);
    scene.add(jet);
    jets.push(jet);
  }
  const beam = new T.Mesh(
    new T.CylinderGeometry(5, 0.45, 370, 16),
    new T.MeshBasicMaterial({
      color: 0xc0eaff,
      transparent: true,
      opacity: 0.23,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  beam.position.set(-60, 247, 240);
  scene.add(beam);
  glow(scene, -60, 63, 240, 24, 0x94eeff, 1);
}
// The green direction has a two-second amber phase before giving way.
function signal(axis) {
  const phase = (t + axis * 10) % 20;
  return phase < 8 ? 2 : phase < 10 ? 1 : 0;
}
function lights() {
  for (let axis = 0; axis < 2; axis++)
    for (let i = 0; i < 3; i++) {
      const node = assets.street.getObjectByName("Lens" + axis + i);
      node.children[0].material.color.setScalar(
        signal(axis) === i ? 1.8 : 0.025,
      );
    }
}
let frame = 0;
function draw(t) {
  lights();
  clockUniform.value = t;
  jets.forEach((o, i) => {
    o.scale.y = 2 + 11 * (0.5 + 0.5 * sin(i * 0.54 + t * 2.2));
    o.position.y = o.scale.y * 0.5 + 0.36;
  });
  sky.position.copy(cam.position);
  const street = assets.strip.getObjectByName("Boulevard");
  if (frame++ % 2 === 0) {
    mirror.fov = cam.fov;
    mirror.updateProjectionMatrix();
    mirror.position.copy(cam.position);
    mirror.position.y *= -1;
    let d = cam.getWorldDirection(V());
    d.y *= -1;
    mirror.lookAt(d.add(mirror.position));
    street.visible = false;
    renderer.setRenderTarget(rt);
    renderer.render(scene, mirror);
    renderer.setRenderTarget(null);
    street.visible = true;
  }
  renderer.render(scene, cam);
}
