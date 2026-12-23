"use strict";
const cars = [],
  crowd = [],
  solids = [],
  keys = {},
  paint = [
    0xe53b32, 0x145baf, 0xffae26, 0xd3d4cd, 0x313b53, 0x159384, 0x7c2657,
  ];
const specs = [
  // length, radius, wheelbase, acceleration, top speed, grip, seat height
  [4.58, 0.35, 2.83, 10.4, 76, 10, 0.89],
  [4.88, 0.345, 3.13, 7.6, 61, 9, 1],
  [5, 0.42, 3.25, 6.7, 55, 7, 1.18],
  [5.75, 0.46, 4, 6.2, 51, 6, 1.24],
];
const pick = (a) => a[Math.floor(random() * a.length)],
  distance = (a, b) => hypot(a.x - b.x, a.z - b.z),
  heading = (a, b) => atan2(a.x - b.x, a.z - b.z),
  wrap = (a) => atan2(sin(a), cos(a)),
  forward = (a) => V(-sin(a), 0, -cos(a)),
  right = (a) => V(cos(a), 0, -sin(a));
let hero,
  ride,
  duel,
  weapon = 0,
  health = 100,
  t = 0,
  yaw = 0,
  pitch = 0.07,
  shake = 0,
  damage = 0,
  camMode = 0,
  orbit = 0;
function bounds() {
  solids.push(
    [-44, -26, 25, 6],
    [44, -134, 25, 6],
    [-57, 190, 31, 5],
    [-57, 290, 31, 5],
  );
  for (let x of [-180, -60, 60, 180])
    for (let z = -400; z <= 400; z += 160) {
      if (abs(x) == 180) {
        for (let k of [-1, 1]) solids.push([x, z + 32 * k, 40, 25]);
      } else if ((x === 60 && z === -80) || (x === -60 && z === 240))
        solids.push([x, z, 42, 42]);
      else if (x === -60 && z === -80)
        solids.push([-53, z, 24, 24], [-95, z, 8, 56]);
      else if (x === 60 && z === 80) solids.push([60, z, 24, 22]);
      else solids.push([x, z, 43, 59]);
    }
}
function blocked(p, r) {
  if (abs(p.x) > 249 - r || abs(p.z) > 489 - r) return true;
  for (let [x, z, w, d] of solids)
    if (abs(p.x - x) < w + r && abs(p.z - z) < d + r) return true;
  return false;
}
function height(p) {
  return abs(p.x - Math.round(p.x / 120) * 120) > 10 &&
    abs(p.z - Math.round(p.z / 160) * 160) > 10
    ? 0.18
    : 0;
}
function pivot(obj, name, x, y, z, parent = obj) {
  let o = obj.getObjectByName(name),
    p = new T.Group();
  p.position.set(x, y, z);
  obj.add(p);
  p.attach(o);
  if (parent !== obj) parent.attach(p);
  return p;
}
function actor(type, x, z, dir = 0) {
  const mesh = assets[people[type]].clone(),
    root = new T.Group();
  root.add(mesh);
  scene.add(root);
  let a = {
    root,
    mesh,
    p: root.position,
    dir,
    hp: 100,
    state: "walk",
    phase: random() * 5,
    cool: 0,
    punch: 0,
    limbs: [],
    home: x,
    pace: 1 + random() * 0.6,
  };
  for (let s of [-1, 1]) {
    let id = s < 0 ? "L" : "R";
    let arm = pivot(mesh, "Arm" + id, s * 0.226, 1.4, 0),
      leg = pivot(mesh, "Leg" + id, s * 0.101, 0.93, 0);
    let fore = pivot(mesh, "Fore" + id, s * 0.271, 1.105, 0.03, arm),
      shin = pivot(mesh, "Shin" + id, s * 0.114, 0.508, -0.031, leg);
    a.limbs.push({ arm, leg, fore, shin, s });
  }
  a.shadow = patch(root, 0, 0.019, 0, 1.35, 1.3, 0, 0.97);
  a.p.set(x, 0, z);
  root.rotation.y = dir;
  if (type) crowd.push(a);
  return a;
}
function pose(a, speed, dt) {
  const seated = a.state === "seat",
    down = a.state === "down",
    fight = a.state === "angry" || (a === hero && duel),
    aim = a === hero && weapon && !ride;
  a.phase += dt * min(13, speed * 4.8);
  a.punch = max(0, a.punch - dt);
  let bounce = min(1, speed * 0.65),
    swing = sin(a.phase) * bounce;
  a.root.rotation.y = a.dir;
  a.mesh.position.y = down ? 0.16 : seated ? 0 : abs(swing) * 0.05;
  a.mesh.rotation.x = down ? -PI / 2 : seated ? 0.09 : -0.025 * speed;
  a.shadow.visible = !seated;
  for (let { s, arm, leg, fore, shin } of a.limbs) {
    leg.rotation.x = seated ? 1.42 : swing * s * 0.67;
    shin.rotation.x = seated
      ? -1.29
      : -max(0, cos(a.phase) * s) * bounce * 0.88;
    let hitting = a.punch > 0 && a.side === s;
    arm.rotation.x = seated
      ? 0.95
      : aim
        ? 1.41 - pitch
        : hitting
          ? 1.56
          : fight
            ? 0.53
            : -swing * s * 0.52;
    arm.rotation.z = aim ? -s * 0.26 : 0;
    fore.rotation.x = seated
      ? 0.6
      : aim
        ? 0.16
        : hitting
          ? 0.07
          : fight
            ? 1.7
            : 0.1 + bounce * 0.46;
  }
}
function seat(a, c) {
  c.driver = a;
  a.state = "seat";
  c.root.add(a.root);
  a.root.scale.setScalar(0.83);
  a.p.set(-0.43, specs[c.type][6] - 1.13, -0.03);
  a.dir = 0;
  pose(a, 0, 0);
}
function leave(c, sign = -1) {
  const a = c.driver;
  c.driver = null;
  c.speed = c.lat = 0;
  scene.add(a.root);
  a.root.scale.setScalar(1);
  a.state = "walk";
  for (let d of [sign, -sign, 0]) {
    a.p.copy(c.p).addScaledVector(right(c.dir), d * 1.85);
    if (!d) a.p.addScaledVector(forward(c.dir), -3.5);
    if (!blocked(a.p, 0.35) && !carAt(a.p, 0.34)) break;
  }
  a.dir = c.dir;
  a.home = a.p.x;
  a.p.y = height(a.p);
  pose(a, 0, 0);
  return a;
}
function vehicle(type, x, z, dir, color, driver = false, route = null) {
  let root = new T.Group(),
    mesh = assets[types[type]].clone(),
    [len, r] = specs[type];
  root.add(mesh);
  scene.add(root);
  let c = {
    root,
    mesh,
    type,
    p: root.position,
    dir,
    len,
    speed: 0,
    lat: 0,
    steer: 0,
    wheels: [],
    route,
    goal: 1,
    brake: 0,
    cruise: 10 + random() * 6,
    driver: null,
  };
  c.p.set(x, 0, z);
  root.rotation.y = dir;
  mesh.traverse((o) => {
    if (o.material?.name === "paintmetal") {
      o.material = o.material.clone();
      shade(o.material, "paintmetal");
      o.material.color.setHex(color).convertSRGBToLinear();
    }
  });
  for (let s of [-1, 1]) {
    for (let j of [-1, 1]) {
      let node = pivot(
        mesh,
        "Wheel" + (s < 0 ? "L" : "R") + (j < 0 ? "F" : "B"),
        s * 0.96,
        r,
        j < 0 ? -len / 2 + 0.86 : len / 2 - 0.89,
      );
      c.wheels.push(node);
    }
    glow(
      root,
      s * 0.65,
      specs[type][6] - 0.16,
      len / 2 + 0.11,
      1,
      0xff1d19,
      0.88,
    );
    glow(
      root,
      s * 0.65,
      specs[type][6] - 0.2,
      -len / 2 - 0.13,
      1.25,
      0xffe7bf,
      0.84,
    );
  }
  c.red = patch(root, 0, 0.045, len / 2 + 0.63, 3.8, 2.6, 0xfe261e, 0.37);
  patch(root, 0, 0.032, -len / 2 - 4, 6.5, 12, 0xbadcff, 0.52);
  patch(root, 0, 0.025, 0, 4.1, len * 1.56, 0, 1);
  if (driver) seat(actor(1 + (cars.length % 4), x, z), c);
  cars.push(c);
  return c;
}
function carAt(p, r, skip) {
  for (let c of cars) {
    if (c === skip || distance(c.p, p) > c.len * 0.6 + r) continue;
    let dx = p.x - c.p.x,
      dz = p.z - c.p.z;
    if (
      abs(dx * cos(c.dir) - dz * sin(c.dir)) < 1.06 + r &&
      abs(dx * sin(c.dir) + dz * cos(c.dir)) < c.len / 2 + r
    )
      return c;
  }
}
function populate() {
  bounds();
  hero = actor(0, 0, 0);
  ride = vehicle(0, 2.55, 26, 0, paint[0]);
  seat(hero, ride);
  vehicle(1, -2.5, -48, PI, paint[1], true, [
    V(-2.5, 0, -48),
    V(-2.5, 0, 157.5),
    V(-117.5, 0, 157.5),
    V(-117.5, 0, -157.5),
    V(-2.5, 0, -157.5),
  ]);
  vehicle(2, 8.1, 21, 0, paint[3], true);
  vehicle(1, -8, 34, PI, paint[4]);
  vehicle(3, 8, 43, 0, paint[2]);
  for (let j = 0; j < 14; j++) {
    let x = ((j % 3) - 1) * 120,
      z = ((j % 7) - 3) * 134 + 28,
      s = j % 2 ? 1 : -1;
    if (abs(z) < 60 && x === 0) continue;
    vehicle(j % 4, x + s * 8, z, s === 1 ? 0 : PI, pick(paint), j % 3 === 0);
  }
  for (let j = 0; j < 6; j++) {
    const x = 120 * ((j % 3) - 1),
      z = j < 3 ? -320 : 0;
    let loop = [
      [x + 2.5, z + 2.5],
      [x + 117.5, z + 2.5],
      [x + 117.5, z + 317.5],
      [x + 2.5, z + 317.5],
    ].map(([x, z]) => V(x, 0, z));
    for (let i = 0; i < 4; i++) {
      let route = loop.slice(i).concat(loop.slice(0, i)),
        start = route[0].clone().lerp(route[1], 0.24 + random() * 0.47);
      vehicle(
        (i + j) % 4,
        start.x,
        start.z,
        heading(start, route[1]),
        pick(paint),
        true,
        route,
      );
    }
  }
  for (let i = 0; i < 60; i++) {
    let s = i % 2 ? -1 : 1,
      x = (i < 36 ? 0 : i % 3 === 1 ? 120 : -120) + s * (11.6 + random() * 2.3);
    actor(
      1 + (i % 4),
      x,
      i < 6 ? 12 + i * 6 : random() * 897 - 448,
      i % 3 ? PI : 0,
    );
  }
}
function control(c, dt) {
  let [l, r, base, power, limit, grip] = specs[c.type],
    v = c.speed;
  const gas = !!keys.KeyW,
    braking = !!keys.KeyS,
    slide = keys.Space;
  let thrust = gas
    ? v < -0.2
      ? 16
      : power * (1 - (0.53 * max(0, v)) / limit)
    : braking
      ? v > 0.2
        ? -17
        : -5
      : 0;
  let drag = (0.8 + 0.0019 * v * v + (slide ? 8 : 0)) * dt;
  c.speed = clamp(v + thrust * dt, -12, limit);
  c.speed -= Math.sign(c.speed) * min(abs(c.speed), drag);
  const steer = (+!!keys.KeyA - +!!keys.KeyD) * (0.59 / (1 + abs(v) * 0.048));
  c.steer = mix(c.steer, steer, 1 - Math.exp(-dt * 7));
  // Cap cornering by grip and blend tire response across speed and handbrake states.
  const maxRate = min(1.32, (grip + 2.7) / max(abs(v), 1));
  const rate =
    clamp((v * Math.tan(c.steer)) / base, -maxRate, maxRate) *
    (slide ? 1.7 : 1);
  c.skid = !!slide && abs(v) > 6;
  c.dir += rate * dt;
  c.lat = (c.lat + rate * v * dt) * Math.exp(-dt * (slide ? 1.9 : grip));
  c.brake = braking || slide;
  c.mesh.rotation.z = mix(c.mesh.rotation.z, -rate * v * 0.0018, dt * 6);
  c.mesh.rotation.x = mix(c.mesh.rotation.x, thrust * 0.003, dt * 6);
}
function auto(c, dt) {
  let dest = c.route[c.goal],
    d = distance(c.p, dest);
  if (d < 3) {
    c.goal = (c.goal + 1) % c.route.length;
    dest = c.route[c.goal];
  }
  let delta = wrap(heading(c.p, dest) - c.dir);
  let stop = false;
  // Measure the next stop line along the active lane, including mid-route crossings.
  const across = abs(sin(c.dir)) > 0.78,
    coord = across ? c.p.x : c.p.z,
    step = across ? 120 : 160;
  const axis = across ? 1 : 0,
    sign = Math.sign(across ? -sin(c.dir) : -cos(c.dir));
  const cross = Math.round(coord / step) * step,
    remaining = (cross - coord) * sign - 15;
  if (
    signal(axis) !== 2 &&
    remaining > -0.45 &&
    remaining < max(1, (c.speed * c.speed) / 19 + 0.8)
  )
    stop = true;
  for (let k of [3, 6, 9]) {
    let p = c.p.clone().addScaledVector(forward(c.dir), k);
    if (carAt(p, 0.8, c) || (!ride && distance(hero.p, p) < 1.4)) {
      stop = true;
      break;
    }
  }
  if (stop && c.speed < 0.3) c.speed = 0;
  let goal = stop ? 0 : min(c.cruise, 4 + d * 0.43) / (1 + abs(delta) * 1.7);
  c.brake = goal < c.speed - 1;
  c.speed += clamp(goal - c.speed, -dt * 10, dt * 3);
  c.dir += clamp(delta, -dt * 1.45, dt * 1.45);
}
function moveCar(c, dt) {
  if (c === ride) control(c, dt);
  else if (c.driver && c.route) auto(c, dt);
  else return;
  const f = forward(c.dir),
    p = c.p
      .clone()
      .addScaledVector(f, c.speed * dt)
      .addScaledVector(right(c.dir), c.lat * dt);
  let hit = false;
  for (let d of [-1, 0, 1]) {
    const q = p.clone().addScaledVector(f, d * (c.len * 0.5 - 0.93));
    let other = carAt(q, 0.98, c);
    if (
      blocked(q, 1.03) ||
      (other && distance(p, other.p) <= distance(c.p, other.p))
    ) {
      hit = true;
      break;
    }
  }
  if (hit) {
    if (c === ride) c.dir = c.root.rotation.y;
    if (c === ride && abs(c.speed) > 3) {
      shake = 0.18;
      noise(0.19, 0.26);
      notify("Impact · R to reset", 1.2);
    }
    c.speed = c === ride ? -c.speed * 0.25 : 0;
    c.lat = 0;
  } else c.p.copy(p);
  c.p.y = mix(c.p.y, height(c.p), min(1, dt * 16));
  c.root.rotation.y = c.dir;
  c.red.material.opacity = c.brake ? 0.95 : 0.32;
  c.wheels.forEach((w, i) => {
    w.rotation.order = "YXZ";
    w.rotation.x -= (dt * c.speed) / specs[c.type][1];
    w.rotation.y = i % 2 ? 0 : c.steer;
  });
}
function walk(a, v, dt) {
  let p = a.p.clone();
  for (let k of ["x", "z"]) {
    p[k] += v[k] * dt;
    if (blocked(p, 0.33) || carAt(p, 0.29)) p[k] = a.p[k];
  }
  a.p.copy(p);
  a.p.y = height(p);
}
function updateCrowd(dt) {
  const center = ride || hero;
  for (let c of cars) {
    let dist = distance(center.p, c.p);
    c.root.visible = dist < 215;
    if (c.driver)
      c.driver.root.visible = dist < 48 && !(c === ride && camMode === 2);
    if (c === ride || dist < 280 || c.route) moveCar(c, dt);
  }
  for (let a of crowd) {
    if (a.state === "seat") continue;
    let dist = distance(a.p, center.p);
    a.root.visible = dist < 100;
    if (!a.root.visible) continue;
    if (a.state === "down") {
      pose(a, 0, dt);
      continue;
    }
    a.cool -= dt;
    let speed = a.pace;
    if (a.state === "angry") {
      if (ride || dist > 19) {
        a.state = "walk";
        if (duel === a) duel = null;
      } else {
        a.dir = heading(a.p, hero.p);
        speed = dist > 1.3 ? 3.15 : 0;
        if (dist < 1.7 && a.cool <= 0) {
          a.punch = 0.25;
          a.side = random() < 0.5 ? 1 : -1;
          a.cool = 0.75;
          hurt(9);
        }
      }
    } else if (a.state === "flee") {
      a.dir = heading(center.p, a.p);
      speed = 4.6;
      if (dist > 26) a.state = "walk";
    } else {
      if (a.p.z > 467) a.dir = 0;
      if (a.p.z < -467) a.dir = PI;
      if (ride && dist < 6) {
        a.dir = heading(ride.p, a.p);
        speed = 3.4;
      }
    }
    walk(a, forward(a.dir).multiplyScalar(speed), dt);
    pose(a, speed, dt);
  }
}
