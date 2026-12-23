"use strict";
const T = THREE,
  V = (...v) => new T.Vector3(...v),
  $ = (id) => document.getElementById(id);
const { PI, cos, sin, sqrt, abs, hypot, min, max, floor, exp, atan2, random } =
    Math,
  TAU = PI * 2;
const clamp = (v, l, h) => max(l, min(v, h)),
  mix = (a, b, s) => a + (b - a) * s,
  ease = (a, b, k, dt) => mix(a, b, 1 - exp(-k * dt));
const handheld = matchMedia("(pointer:coarse)").matches,
  brushRange = handheld ? 53 : 95;
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(54, 1, 0.055, 4000);
const renderer = new T.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance",
});
document.body.prepend(renderer.domElement);
renderer.outputEncoding = T.sRGBEncoding;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(
    min(devicePixelRatio, handheld ? 1.34 : 1.7, 1980 / innerWidth),
  );
  renderer.setSize(innerWidth, innerHeight);
}
onresize = resize;
resize();
const sun = new T.DirectionalLight(0xffeccb, 1.47),
  skyLight = new T.HemisphereLight(0xb4c9f3, 0xc68a60, 0.88);
const sunDir = V(-0.76, 0.49, -0.52).normalize();
scene.add(sun, sun.target, skyLight);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -23,
  right: 23,
  top: 23,
  bottom: -23,
  near: 1,
  far: 150,
});
sun.shadow.mapSize.setScalar(handheld ? 1024 : 2048);
sun.shadow.bias = -0.00013;
sun.shadow.normalBias = 0.024;
scene.fog = new T.FogExp2(0xf7d8b8, 0.00375);
const loader = new T.GLTFLoader();
async function model(name) {
  const response = await fetch("models/" + name + ".glb.gz");
  if (!response.ok) throw Error("Could not load " + name);
  const buf = await new Response(
    response.body.pipeThrough(new DecompressionStream("gzip")),
  ).arrayBuffer();
  return new Promise((resolve, reject) =>
    loader.parse(buf, "", (g) => resolve(g.scene), reject),
  );
}
function hash(i, j, seed = 0) {
  let v =
    Math.imul(i, 374761393) +
    Math.imul(j, 668265263) +
    Math.imul(seed, 982451653);
  v = Math.imul(v ^ (v >>> 13), 1274126177);
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
}
// Tileable multi-octave noise, used for wind streaks, fine grain and rock mottling.
function noiseMap() {
  let n = 512,
    data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let i = 4 * (x + y * n),
        sum = 0;
      for (let k = 4; k <= 256; k *= 2) {
        const px = (x * k) / n,
          py = (y * k) / n,
          u = floor(px),
          v = floor(py);
        let s = px - u,
          t = py - v;
        s *= s * (3 - 2 * s);
        t *= t * (3 - 2 * t);
        let h = mix(
          mix(hash(u, v), hash((u + 1) % k, v), s),
          mix(hash(u, (v + 1) % k), hash((u + 1) % k, (v + 1) % k), s),
          t,
        );
        sum += (h * 2.1) / k;
      }
      data[i] = min(255, sum * 255);
      data[i + 1] = hash(x, y, 3) * 255;
      data[i + 2] = hash(x, y, 8) * 255;
      data[i + 3] = 255;
    }
  const tex = new T.DataTexture(data, n, n, T.RGBAFormat);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}
const noise = noiseMap(),
  wind = { value: 0 };
const sky = new T.Mesh(
  new T.SphereGeometry(2600, 64, 32),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { sunDir: { value: sunDir }, n: { value: noise }, wind },
    vertexShader: `varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
 varying vec3 ray;uniform vec3 sunDir;uniform sampler2D n;uniform float wind;
 void main(){
 vec3 d=normalize(ray);float h=max(.001,d.y);
 float r=length(sunDir-d);
 vec3 sky=mix(vec3(.99,.79,.56),vec3(.105,.336,.558),1.-exp(-6.8*h));
 sky=mix(sky,vec3(.025,.123,.307),smoothstep(.07,.94,h));
 vec2 cloud=d.xz/(h+.035)*vec2(.057,.16)+vec2(.00075*wind,.2);
 float veil=texture2D(n,cloud).r*.78+texture2D(n,cloud*4.).r*.22;
 sky=mix(sky,vec3(1.,.927,.8),.53*smoothstep(.51,.81,veil)*smoothstep(.02,.22,h));
 sky+=vec3(1.,.77,.48)*(.38*exp(-3.*r)+.83*exp(-14.*r)+2.*exp(-58.*r));
 sky+=vec3(3.)*(1.-smoothstep(.019,.022,r));
 gl_FragColor=vec4(sky,1.);
 #include <encodings_fragment>
 }`,
  }),
);
scene.add(sky);
// Capture the sky and a warm horizon for the rail's clear coat.
const horizon = new T.Group();
scene.add(horizon);
for (let b = 0; b < 3; b++) {
  const verts = [],
    idx = [],
    r = 620 + 226 * b;
  for (let j = 0; j <= 640; j++) {
    let a = (j / 640) * TAU;
    let top =
      16 +
      b * 26 +
      18 * sin(11 * a + b) +
      10 * cos(29 * a + 3 * b) +
      4 * sin(71 * a) +
      hash(j % 640, b) * 9;
    for (let v = 0; v <= 3; v++)
      verts.push(
        (r + v * 16) * sin(a),
        mix(-64, top, v / 3),
        -(r + v * 16) * cos(a),
      );
    if (j)
      for (let k = 0; k < 3; k++) {
        let i = (j - 1) * 4 + k;
        idx.push(i, i + 1, i + 4, i + 1, i + 5, i + 4);
      }
  }
  let g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  let m = new T.MeshLambertMaterial({
    color: [0x795a53, 0x81635c, 0xb09784][b],
    fog: false,
    side: T.DoubleSide,
  });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "gl_FragColor = vec4( outgoingLight, diffuseColor.a );",
      "gl_FragColor=vec4(mix(outgoingLight,vec3(.87,.677,.5)," +
        (0.56 + 0.112 * b).toFixed(3) +
        "),1.);",
    );
  };
  m.customProgramCacheKey = () => "hills" + b;
  horizon.add(new T.Mesh(g, m));
}
function height(x, z) {
  x -= 46;
  z += 82;
  const a =
    x * 0.033 +
    z * 0.012 +
    1.07 * sin(z * 0.027 + x * 0.008) +
    0.29 * sin(x * 0.057 - z * 0.037);
  const ridge = sin(a) + 0.28 * sin(2 * a + 0.7) + 0.086 * cos(3 * a + 0.8);
  const b = z * 0.057 - x * 0.029 + 0.96 * cos(x * 0.041 + z * 0.023);
  return (
    6.6 * ridge +
    2.86 * sin(b) +
    1.17 * sin(z * 0.093 + x * 0.075 + 1.5 * sin(x * 0.04)) +
    0.34 * cos(0.16 * x - 0.19 * z + sin(z * 0.17)) +
    0.088 * sin(0.57 * x + 0.14 * z) * cos(0.39 * z) +
    0.029 * cos(1.11 * x - 0.47 * z)
  );
}
function softness(x, z) {
  return clamp(
    0.53 +
      0.32 * sin(x * 0.091 - z * 0.057) +
      0.19 * cos(z * 0.127 + 0.039 * x),
    0.05,
    1,
  );
}
const origin = V(),
  world = new T.Group();
scene.add(world);
const count = 225,
  mid = 112;
const groundGeo = new T.PlaneGeometry(1, 1, count - 1, count - 1);
groundGeo.rotateX(-PI / 2);
const groundMat = new T.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.93,
});
const offset = { value: new T.Vector2() },
  footprint = { value: new T.Vector2(1.114, 1.337) },
  axles = { value: new T.Vector3() };
groundMat.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, {
    sandMap: { value: noise },
    offset,
    axles,
    footprint,
  });
  s.vertexShader =
    "varying vec3 dunePos;uniform vec2 offset;\n" +
    s.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\ndunePos=position+vec3(offset.x,0.,offset.y);",
    );
  s.fragmentShader =
    "varying vec3 dunePos;uniform sampler2D sandMap;uniform vec3 axles;uniform vec2 footprint;\n" +
    s.fragmentShader
      .replace(
        "#include <color_fragment>",
        `
 vec2 p=dunePos.xz;
 float d=length(vViewPosition);
 float fade=1.-smoothstep(6.,58.,d);
 float n=texture2D(sandMap,p*.015).r;
 float n2=texture2D(sandMap,p*.082).r;
 float grain=texture2D(sandMap,p*.077).g;
 float crust=texture2D(sandMap,p*.67).r;
 float phase=dot(p,vec2(17.4,6.7))+sin(p.y*2.8+p.x*.34)+16.*n2+4.*n;
 float wave=sin(phase)+.34*sin(phase*2.+.53);
 float ripple=wave*fade*(.4+.55*n);
 float soft=clamp(.53+.32*sin(p.x*.091-p.y*.057)+.19*cos(p.y*.127+.039*p.x),.05,1.);
 vec3 albedo=mix(vec3(.49,.189,.058),vec3(.86,.48,.197),n*.63+soft*.36);
 albedo*=.86+.25*n2+.118*ripple+fade*(.41*(grain-.5)+.16*(crust-.5));
 vec2 delta=p-axles.xy;
 float ca=cos(axles.z),sa=sin(axles.z);
 vec2 at=abs(vec2(delta.x*ca-delta.y*sa,delta.x*sa+delta.y*ca));
 float tire=length((at-footprint)*vec2(1.55,1.1));
 float occlusion=.49*exp(-dot(at*vec2(1.1,.58),at*vec2(1.1,.58)))+.77*exp(-8.*tire*tire);
 diffuseColor.rgb=albedo*(1.-occlusion);
 `,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `
 normal=normalize(normal+mat3(viewMatrix)*vec3(.113*ripple+.055*fade*(grain-.5),0.,.047*ripple));
 `,
      );
};
const ground = new T.Mesh(groundGeo, groundMat);
ground.receiveShadow = true;
ground.frustumCulled = false;
scene.add(ground);
let tileX, tileZ, tileScale;
function grid(i) {
  let a = abs(i - mid);
  return (
    Math.sign(i - mid) *
    (0.48 * a +
      0.00265 * a * a +
      0.00285 * max(0, a - 53) ** 3 +
      max(0, tileScale - 1) * 620 * (max(0, a - 64) / 48) ** 4)
  );
}
function refresh(x, z) {
  let tx = Math.round(x / 5) * 5,
    tz = Math.round(z / 5) * 5;
  // Preserve the dense grid under the vehicle, extending only outer rings
  // when the setup or chase camera retreats to frame oversized wheels.
  if (tileX === tx && tileZ === tz && tileScale === viewScale) return;
  tileScale = viewScale;
  tileX = tx;
  tileZ = tz;
  origin.set(tx, 0, tz);
  world.position.copy(origin).negate();
  offset.value.set(tx % 65536, tz % 65536);
  const attr = groundGeo.attributes.position;
  for (let j = 0; j < count; j++) {
    let dz = grid(j);
    for (let i = 0; i < count; i++) {
      let dx = grid(i);
      attr.setXYZ(i + j * count, dx, height(tx + dx, tz + dz), dz);
    }
  }
  attr.needsUpdate = true;
  groundGeo.computeVertexNormals();
  scatter(tx, tz);
}
const batches = [],
  stones = [];
function habitat(source) {
  for (let k = 0; k < 8; k++) {
    const node = source.getObjectByName(k < 5 ? "Rock" + k : "Scrub" + (k - 5)),
      geos = [];
    node.traverse((o) => {
      if (!o.isMesh) return;
      let g = o.geometry.clone(),
        arr = new Float32Array(3 * g.attributes.position.count);
      for (let i = 0; i < arr.length; i += 3) o.material.color.toArray(arr, i);
      g.setAttribute("color", new T.BufferAttribute(arr, 3));
      geos.push(g);
    });
    let mat = new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.94,
    });
    if (k < 5) {
      mat.flatShading = true;
      mat.onBeforeCompile = (s) => {
        s.uniforms.noiseRock = { value: noise };
        s.vertexShader =
          "varying vec3 stone;\n" +
          s.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\nstone=position;",
          );
        s.fragmentShader =
          "uniform sampler2D noiseRock;varying vec3 stone;\n" +
          s.fragmentShader.replace(
            "#include <color_fragment>",
            `
    diffuseColor.rgb*=vColor;vec2 q=stone.xz*.77+stone.y*vec2(.44,.62);
    float n=texture2D(noiseRock,q).r;
    diffuseColor.rgb*=.49+.67*n+.37*texture2D(noiseRock,q*5.).r+.1*sin(stone.y*37.+n*4.);
    `,
          );
      };
    }
    const mesh = new T.InstancedMesh(
      T.BufferGeometryUtils.mergeBufferGeometries(geos),
      mat,
      700,
    );
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    mesh.count = 0;
    batches.push(mesh);
    world.add(mesh);
  }
}
function scatter(x, z) {
  stones.length = 0;
  batches.forEach((o) => (o.count = 0));
  const obj = new T.Object3D();
  function put(k, px, pz, s, a) {
    let batch = batches[k];
    if (batch.count >= 700) return;
    obj.position.set(px, height(px, pz) - s * 0.075, pz);
    obj.rotation.set(0.11 * sin(a * 11), a, 0.12 * cos(a * 6));
    obj.scale.set(s, s * (0.78 + 0.34 * sin(a * 5)), s);
    obj.updateMatrix();
    batch.setMatrixAt(batch.count++, obj.matrix);
    if (k < 4 && s > 0.48 && hypot(x - px, z - pz) < 21)
      stones.push({
        x: px,
        z: pz,
        y: height(px, pz),
        r: s * 0.79,
        h: max(0.18, obj.scale.y * (0.855 - 0.125 * k) - s * 0.075),
      });
  }
  for (let i = floor(x / 9) - 19; i <= floor(x / 9) + 19; i++)
    for (let j = floor(z / 9) - 19; j <= floor(z / 9) + 19; j++) {
      let r = (k) => hash(i, j, k),
        px = 9 * (i + r(2)),
        pz = 9 * (j + r(3)),
        dist = hypot(px - x, pz - z);
      if (dist > 158 || hypot(px, pz) < 9) continue;
      let fade = clamp((158 - dist) / 36, 0, 1);
      if (r(8) < 0.31) {
        let scale = (0.28 + 2.65 * r(4) ** 3) * fade;
        put(floor(r(5) * 5), px, pz, scale, TAU * r(7));
        for (let b = 0; b < 3; b++)
          put(
            4,
            px + r(b + 14) * 5 - 2.5,
            pz + r(b + 19) * 4 - 2,
            scale * (0.08 + 0.22 * r(b + 24)),
            TAU * r(b + 31),
          );
      } else if (dist < brushRange && r(11) > 0.23) {
        put(
          r(13) < 0.52 ? 5 : 6,
          px,
          pz,
          (0.45 + 0.98 * r(14)) * clamp((brushRange - dist) / 18, 0, 1),
          r(12) * TAU,
        );
        for (let b = 0; b < 3; b++)
          put(
            7,
            px + 4 * r(18 + b) - 2,
            pz + 3 * r(24 + b) - 1.5,
            (0.19 + 0.65 * r(b + 28)) * clamp((brushRange - dist) / 20, 0, 1),
            TAU * r(32 + b),
          );
      }
    }
  for (let o of batches) o.instanceMatrix.needsUpdate = true;
}
function capture() {
  const env = new T.WebGLCubeRenderTarget(256, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  const probe = new T.CubeCamera(0.1, 1900, env);
  probe.position.set(0, height(0, 0) + 1.4, 0);
  probe.update(renderer, scene);
  const pmrem = new T.PMREMGenerator(renderer);
  const map = pmrem.fromCubemap(env.texture).texture;
  pmrem.dispose();
  env.dispose();
  return map;
}
