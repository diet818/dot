"use strict";
const car = new T.Group(),
  wheels = [];
world.add(car);
const pos = car.position,
  state = {
    yaw: 0,
    pitch: 0,
    roll: 0,
    v: 0,
    side: 0,
    vy: 0,
    turn: 0,
    steer: 0,
    grounded: 1,
    distance: 0,
    slip: 0,
    soft: 0,
    spin: 0,
    travel: 0,
    compression: 0,
  };
let diameter = 38,
  radius = 0.4826,
  time = 0,
  keys = {},
  running = false,
  paused = false;
function tireSize(value) {
  diameter = clamp(+value, 30, 44);
  radius = diameter * 0.0127;
  $("diameter").textContent = diameter + "″";
  $("tire").value = diameter;
  $("tire").style.setProperty("--pct", (100 * (diameter - 30)) / 14 + "%");
  for (let w of wheels)
    w.tire.scale.set(
      1 + (diameter - 38) * 0.014,
      radius / 0.485,
      radius / 0.485,
    );
}
function suspensionLink(p, q, mat, r, coil = false) {
  let g;
  if (coil) {
    let points = [];
    for (let j = 0; j <= 140; j++)
      points.push(V(0.065 * cos(j * 0.52), j / 140, 0.065 * sin(j * 0.52)));
    g = new T.TubeGeometry(new T.CatmullRomCurve3(points), 128, 0.013, 6);
  } else g = new T.CylinderGeometry(r, r, 1, 12).translate(0, 0.5, 0);
  let mesh = new T.Mesh(g, mat);
  mesh.castShadow = true;
  car.add(mesh);
  return { mesh, p, q };
}
const axisY = V(0, 1, 0);
function assemble(rail, env) {
  const steel = new T.MeshStandardMaterial({
    color: 0xbab9b2,
    metalness: 0.86,
    roughness: 0.21,
    envMap: env,
  });
  const rubber = new T.MeshStandardMaterial({
    color: 0x252323,
    metalness: 0.28,
    roughness: 0.53,
    envMap: env,
  });
  const spring = new T.MeshStandardMaterial({
    color: 0xff5507,
    metalness: 0.42,
    roughness: 0.26,
    envMap: env,
  });
  rail.traverse((o) => {
    if (!o.isMesh) return;
    let m = o.material;
    if (m.name.includes("paint")) {
      o.material = new T.MeshPhysicalMaterial({
        color: new T.Color(1, 0.068, 0.002),
        roughness: 0.205,
        metalness: 0.31,
        clearcoat: 1,
        clearcoatRoughness: 0.078,
        envMap: env,
        envMapIntensity: 0.88,
        side: T.DoubleSide,
      });
      o.material.onBeforeCompile = (s) => {
        s.vertexShader =
          "varying vec3 enamel;\n" +
          s.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\nenamel=position;",
          );
        s.fragmentShader =
          "varying vec3 enamel;\n" +
          s.fragmentShader
            .replace(
              "#include <normal_fragment_maps>",
              `
       vec3 bend=vec3(.026*sin(9.*enamel.x),.079*sin(enamel.y*7.+.24*sin(enamel.z*3.)),.033*cos(enamel.z*6.));
       normal=normalize(normal+mat3(viewMatrix)*bend);
      `,
            )
            .replace(
              "gl_FragColor = vec4( outgoingLight, diffuseColor.a );",
              `
      vec3 glint=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float line=pow(max(0.,1.-abs(glint.y-.146)*4.2),5.);
      float edge=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
      outgoingLight*=.72+.22*smoothstep(-.1,1.,enamel.y);
      outgoingLight+=vec3(.99,.84,.73)*line*(.24+edge)+edge*vec3(.36,.43,.51);
      gl_FragColor=vec4(outgoingLight,1.);
      `,
            );
      };
    } else {
      m.side = T.DoubleSide;
      if (m.name.includes("metal")) {
        m.metalness = 0.72;
        m.roughness = 0.28;
        m.envMap = env;
        m.envMapIntensity = 1.21;
      }
      if (m.name.includes("lit")) m.emissiveIntensity = 1.9;
      if (["302d2b", "242122"].includes(m.name)) {
        m.roughness = 0.9;
        m.onBeforeCompile = (s) => {
          s.uniforms.rubberMap = { value: noise };
          s.vertexShader =
            "varying vec3 tread;\n" +
            s.vertexShader.replace(
              "#include <begin_vertex>",
              "#include <begin_vertex>\ntread=position;",
            );
          s.fragmentShader =
            "uniform sampler2D rubberMap;varying vec3 tread;\n" +
            s.fragmentShader.replace(
              "#include <color_fragment>",
              "#include <color_fragment>\ndiffuseColor.rgb+=vec3(.13,.066,.028)*pow(texture2D(rubberMap,tread.yz*4.+tread.x).r,3.);",
            );
        };
      }
    }
    o.receiveShadow = o.castShadow = true;
  });
  const template = rail.getObjectByName("Wheel");
  rail.remove(template);
  car.add(rail);
  for (let s of [-1, 1])
    for (let end of [-1, 1]) {
      const x = 1.114 * s,
        z = 1.337 * end;
      const hub = new T.Group(),
        tire = template.clone();
      hub.add(tire);
      car.add(hub);
      hub.position.set(x, 0, z);
      if (s < 0) tire.rotation.y = PI;
      const links = [];
      for (let h of [-0.079, 0.085])
        for (let k of [-1, 1])
          links.push(
            suspensionLink(
              V(s * 0.414, h, z + k * 0.337),
              V(s * 0.97, h, 0),
              h < 0 ? rubber : steel,
              0.027,
            ),
          );
      links.push(
        suspensionLink(V(s * 0.29, 0, z), V(s * 1.06, 0, 0), rubber, 0.046),
      );
      for (let coil of [false, true])
        links.push(
          suspensionLink(
            V(0.697 * s, 0.697, z + 0.18 * end),
            V(0.963 * s, 0, 0.07 * end),
            coil ? spring : steel,
            0.035,
            coil,
          ),
        );
      wheels.push({
        s,
        end,
        x,
        z,
        hub,
        tire,
        links,
        h: 0,
        rot: 0,
        world: V(),
        contact: true,
      });
    }
  tireSize(diameter);
  reset();
}
// Each tire compresses loose sand into a firmer, slightly lower running surface.
// A bounded footprint cache prevents long drives from growing memory forever.
const ruts = new Map();
const keyAt = (x, z) => floor(x * 3) + "," + floor(z * 3);
function compact(w, dt) {
  if (!w.contact || abs(state.v) < 0.12) return;
  let key = keyAt(w.world.x, w.world.z);
  let pack = ruts.get(key) || 0;
  ruts.set(key, min(1, pack + dt * (abs(state.v) * 0.92 + state.slip * 0.33)));
  if (ruts.size > 8400) ruts.delete(ruts.keys().next().value);
}
function sample() {
  const a = state,
    cs = cos(a.yaw),
    sn = sin(a.yaw);
  let avg = 0,
    front = 0,
    roll = 0,
    soft = 0,
    touch = 0;
  for (let w of wheels) {
    let x = pos.x + cs * w.x + sn * w.z,
      z = pos.z - sn * w.x + cs * w.z;
    let packed = ruts.get(keyAt(x, z)) || 0,
      loose = softness(x, z) * (1 - 0.67 * packed);
    const sink =
      loose * (0.035 + min(a.slip * 0.006, 0.064)) * (38 / diameter) ** 1.6;
    w.h = height(x, z) + radius - sink - 0.028 * packed;
    w.world.set(x, w.h - radius + sink + 0.028 * packed, z);
    w.deflection = w.h - (pos.y - w.z * sin(a.pitch) + w.x * sin(a.roll));
    w.contact = w.deflection > -0.255;
    if (w.contact) touch++;
    avg += w.h;
    front -= w.end * w.h;
    roll += w.s * w.h;
    soft += loose;
  }
  a.soft = soft / 4;
  a.grounded = touch / 4;
  return {
    y: avg / 4,
    pitch: Math.atan(front / 5.348),
    roll: Math.atan(roll / 4.456),
  };
}
function reset() {
  const a = state;
  Object.assign(a, {
    v: 0,
    vy: 0,
    turn: 0,
    steer: 0,
    side: 0,
    slip: 0,
    spin: 0,
  });
  let ref = sample();
  pos.y = ref.y;
  a.prevY = ref.y;
  a.pitch = ref.pitch;
  a.roll = ref.roll;
  sample();
  animateCar();
}
function physics(dt) {
  const a = state,
    ref = sample(),
    v = a.v;
  const w = keys.KeyW || keys.ArrowUp,
    s = keys.KeyS || keys.ArrowDown;
  const steer =
    +!!(keys.KeyA || keys.ArrowLeft) - +!!(keys.KeyD || keys.ArrowRight);
  const brake = !!keys.Space,
    gas = w ? 1 : s ? -1 : 0;
  const flotation = diameter / 38,
    contact = a.grounded;
  const grip = (1 - 0.39 * a.soft) * flotation ** 0.4;
  a.steer = ease(a.steer, (steer * 0.61) / (1 + 0.046 * abs(v)), 9, dt);
  const limit = (12.6 * grip) / max(6, abs(v));
  let rate = clamp((v * Math.tan(a.steer)) / 2.674, -limit, limit);
  if (brake) rate *= 1.88;
  a.turn = ease(a.turn, rate, contact * 6 + 0.4, dt);
  a.yaw += a.turn * dt;
  const reverse = gas < 0;
  let accel =
    gas * v < -0.23
      ? gas * 15
      : gas *
        (reverse ? 6 : 11.7) *
        (1 - (0.64 * abs(v)) / (reverse ? 13 : 57));
  accel *= grip ** 0.55 / flotation ** 0.52;
  const slope = 9.81 * sin(ref.pitch);
  const drag =
    (0.86 + (1.87 * a.soft) / flotation + 0.0014 * v * v + (brake ? 12 : 0)) *
    contact;
  a.v += ((accel - slope) * contact - a.turn * a.side) * dt;
  let friction = (gas || abs(a.v) > 1 ? drag : drag + 4) * dt;
  a.v = clamp(a.v - Math.sign(a.v) * min(abs(a.v), friction), -13, 57);
  a.side += dt * (a.turn * v - 9.81 * sin(ref.roll) * contact);
  a.side *= exp(-(brake ? 1.23 : 6.6) * grip * contact * dt);
  if (!gas && abs(a.v) < 0.2 && abs(a.side) < 1.1) a.side = 0;
  a.slip =
    abs(a.side) +
    abs(gas) * a.soft * max(0, 5 - abs(v) * 0.17) +
    (brake ? abs(v) * 0.56 : 0);
  let cs = cos(a.yaw),
    sn = sin(a.yaw);
  pos.x += dt * (-sn * a.v + cs * a.side);
  pos.z += dt * (-cs * a.v - sn * a.side);
  a.distance += dt * hypot(a.v, a.side);
  for (let rock of stones) {
    for (let off of [-1.07, 0, 1.07]) {
      let dx = pos.x + off * sn - rock.x,
        dz = pos.z + off * cs - rock.z,
        d = hypot(dx, dz);
      if (d < rock.r + 0.95 && pos.y < height(rock.x, rock.z) + rock.r * 1.4) {
        let depth = (rock.r + 0.95 - d) / max(d, 0.001);
        pos.x += dx * depth;
        pos.z += dz * depth;
        if (abs(a.v) > 3) {
          a.v *= -0.24;
          a.side *= 0.16;
          a.vy += 1.8;
          shake = 0.17;
        }
      }
    }
  }
  // A sprung chassis follows the contact plane. On crests, the wheels droop
  // and gravity takes over until the tires find the surface again.
  const floorSpeed = (ref.y - a.prevY) / dt;
  a.prevY = ref.y;
  let push =
    196 * (ref.y - pos.y) +
    19 *
      ((Number.isFinite(floorSpeed) ? clamp(floorSpeed, -11, 11) : 0) - a.vy);
  a.vy += dt * clamp(push, -9.81, 51);
  pos.y += a.vy * dt;
  if (pos.y < ref.y - 0.16) {
    pos.y = ref.y - 0.16;
    a.vy = max(0, a.vy);
    shake = 0.06;
  }
  a.pitch = ease(a.pitch, ref.pitch + accel * 0.0042, contact * 9.7 + 1.4, dt);
  a.roll = ease(a.roll, ref.roll - a.turn * v * 0.0093, contact * 10 + 1.7, dt);
  a.spin = (brake ? 0.1 : a.v + gas * a.slip * 0.79) / radius;
  for (let wheel of wheels) {
    compact(wheel, dt);
    wheel.rot -= dt * a.spin;
  }
  a.travel = pos.y - ref.y;
}
function animateCar() {
  const a = state;
  axles.value.set(pos.x % 65536, pos.z % 65536, a.yaw);
  car.rotation.set(a.pitch, a.yaw, a.roll, "YXZ");
  for (let w of wheels) {
    const y = clamp(w.deflection, -0.25, 0.158);
    w.hub.position.y = y;
    w.hub.rotation.set(w.rot, w.end < 0 ? a.steer : 0, 0, "YXZ");
    for (let { mesh, p, q } of w.links) {
      let v = q
        .clone()
        .add(V(0, y, w.z))
        .sub(p);
      mesh.position.copy(p);
      mesh.scale.y = v.length();
      mesh.quaternion.setFromUnitVectors(axisY, v.normalize());
    }
  }
}
