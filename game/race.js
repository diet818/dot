"use strict";
// Ridge Sprint is a non-contact sprint. Gate order, then distance to the
// next crossing, determines live position. Finished times always take priority.
const race = {
  active: false,
  clock: 0,
  next: 1,
  finish: null,
  best: null,
  field: new T.Group(),
  rivals: [],
  gates: [],
};
const route = [0, 0, 18, 48, 43, 6, -19, -14, 13, 38, 23],
  spacing = 95,
  finishZ = (route.length - 1) * spacing;
const elapsed = (s) => {
  const centis = Math.round(s * 100);
  return (
    floor(centis / 6000) +
    ":" +
    ((centis % 6000) / 100).toFixed(2).padStart(5, "0")
  );
};
function course(d) {
  let u = clamp(d / spacing, 0, route.length - 1),
    i = min(route.length - 2, floor(u)),
    f = u - i;
  let a = route[i],
    b = route[i + 1],
    m = (b - route[max(0, i - 1)]) * 0.5,
    n = (route[min(i + 2, route.length - 1)] - a) * 0.5;
  return (
    a + (m + (3 * (b - a) - 2 * m - n + (2 * (a - b) + m + n) * f) * f) * f
  );
}
function gateNumber(i) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#171a1c";
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = "#ff6526";
  ctx.fillRect(0, 119, 256, 9);
  ctx.fillStyle = "white";
  ctx.font = "italic 900 64px Arial";
  ctx.textAlign = "center";
  ctx.fillText(
    i === route.length - 1 ? "FINISH" : String(i).padStart(2, "0"),
    128,
    85,
  );
  const map = new T.CanvasTexture(c);
  map.encoding = T.sRGBEncoding;
  let sprite = new T.Sprite(
    new T.SpriteMaterial({
      map,
      depthTest: false,
      depthWrite: false,
      fog: false,
    }),
  );
  sprite.renderOrder = 8;
  return sprite;
}
function initRace() {
  world.add(race.field);
  race.field.visible = false;
  const pole = new T.CylinderGeometry(0.12, 0.16, 11, 8),
    cloth = new T.BoxGeometry(2.3, 7, 0.14);
  const orange = new T.MeshBasicMaterial({ color: 0xff3902 }),
    dark = new T.MeshBasicMaterial({ color: 0x211913 });
  for (let i = 1; i < route.length; i++) {
    let gate = new T.Group(),
      x = route[i],
      z = -i * spacing;
    let sign = gateNumber(i);
    for (let s of [-1, 1]) {
      let y = height(x + 20 * s, z);
      let post = new T.Mesh(pole, dark),
        flag = new T.Mesh(cloth, orange);
      post.position.set(x + 20 * s, y + 5.4, z);
      flag.position.set(x + 21.1 * s, y + 7, z);
      gate.add(post, flag);
      for (let k = 0; k < 3; k++) {
        let slash = new T.Mesh(new T.BoxGeometry(2.42, 0.49, 0.16), dark);
        slash.position.set(x + 21.1 * s, y + 5 + k * 1.2, z);
        slash.rotation.z = s * 0.31;
        gate.add(slash);
      }
    }
    sign.position.set(x, height(x, z) + 9, z);
    gate.add(sign);
    race.field.add(gate);
    race.gates.push({ gate, sign });
  }
  // Clone the assembled car once, retaining shared geometry and independent wheels.
  for (let [i, color] of [0x0d78fc, 0x3bd698, 0xffcb15].entries()) {
    const rig = car.clone(),
      paint = new T.MeshStandardMaterial({
        color: new T.Color(color).convertSRGBToLinear(),
        roughness: 0.29,
        metalness: 0.18,
        side: T.DoubleSide,
      });
    rig.traverse((o) => {
      if (o.material?.isMeshPhysicalMaterial) o.material = paint;
    });
    const hubs = wheels.map((w) => rig.children[car.children.indexOf(w.hub)]);
    const tag = new T.Mesh(
      new T.ConeGeometry(0.31, 0.58, 4),
      new T.MeshBasicMaterial({ color }),
    );
    tag.rotation.x = PI;
    tag.position.y = 2.25;
    rig.add(tag);
    race.field.add(rig);
    race.rivals.push({
      rig,
      hubs,
      pace: [19.7, 17.6, 15.9][i],
      lane: [-4.7, 4.7, -8.8][i],
      name: ["Cobalt", "Jade", "Gold"][i],
      i,
    });
  }
  for (const id of ["startRace", "again"]) $(id).onclick = beginRace;
  for (const id of ["exitRace", "free"]) $(id).onclick = freeDrive;
  $("startRace").disabled = false;
  try {
    race.best = Number(localStorage.getItem("dune.sprint.v1")) || null;
  } catch {}
}
function freeDrive() {
  race.active = race.field.visible = false;
  for (let id of ["timing", "guide", "results", "count"]) $(id).hidden = true;
  $("startRace").textContent = "COMPETITIVE RACE";
  $("exitRace").hidden = true;
  document.body.classList.remove("racing");
  setup(false);
  say("Free drive");
}
function beginRace() {
  setup(false);
  race.active = race.field.visible = true;
  document.body.classList.add("racing");
  race.clock = -3;
  race.next = 1;
  race.finish = null;
  state.distance = 0;
  mode = 0;
  orbit = 0;
  tilt = 0.19;
  state.yaw = 0;
  pos.set(0, 0, 0);
  ruts.clear();
  for (let t of imprints) {
    t.verts.fill(0);
    t.last = null;
    t.g.attributes.position.needsUpdate = true;
  }
  dustdata.forEach((d) => (d.life = 0));
  refresh(0, 0);
  reset();
  for (let r of race.rivals)
    Object.assign(r, { d: r.i === 2 ? -4 : 0, speed: 0, finish: null });
  $("results").hidden = true;
  $("timing").hidden = false;
  say("Ridge Sprint · Pass between the flags", 2.7);
  raceDisplay();
}
function raceStep(dt) {
  race.clock += dt;
  if (race.clock < 0) return;
  for (let r of race.rivals) {
    if (r.finish != null) continue;
    let bend = abs(course(r.d + 18) - course(r.d - 18)) / 36;
    let x = course(r.d) + r.lane;
    let slope = (height(x, -r.d - 2) - height(x, -r.d + 2)) * 0.25;
    let desired =
      r.pace *
      (1 - 0.24 * bend - 0.42 * slope + 0.07 * sin(0.037 * r.d + r.i * 2));
    r.speed += clamp(desired - r.speed, -8 * dt, (6.7 - r.i * 0.4) * dt);
    r.d += r.speed * dt;
    if (r.d >= finishZ) r.finish = race.clock;
  }
  if (race.finish != null) return;
  const i = race.next;
  if (abs(pos.z + i * spacing) < 2 && abs(pos.x - route[i]) <= 20) {
    race.next++;
    if (race.next === route.length) {
      race.finish = race.clock;
      race.best = min(race.best || Infinity, race.finish);
      try {
        localStorage.setItem("dune.sprint.v1", race.best);
      } catch {}
      $("placing").textContent = [
        "1st place",
        "2nd place",
        "3rd place",
        "4th place",
      ][rank() - 1];
      $("times").textContent =
        elapsed(race.finish) + "  ·  Best " + elapsed(race.best);
      $("results").hidden = false;
      say("", 0);
    } else say("Gate " + i + " cleared", 0.72);
  }
}
function rank() {
  let ahead = 0;
  for (let r of race.rivals) {
    if (r.finish != null) {
      if (race.finish == null || r.finish < race.finish) ahead++;
      continue;
    }
    if (race.finish != null) continue;
    const next = floor(max(0, r.d) / spacing) + 1;
    if (
      next > race.next ||
      (next === race.next &&
        hypot(r.x - route[next], next * spacing - r.d) <
          hypot(pos.x - route[next], pos.z + next * spacing))
    )
      ahead++;
  }
  return 1 + ahead;
}
function raceDisplay() {
  for (let r of race.rivals) {
    let d = r.d,
      x = course(d) + r.lane + sin(d * 0.032 + r.i) * 0.84,
      z = -d;
    r.x = x;
    r.rig.visible = r.finish == null && hypot(x - pos.x, z - pos.z) < 170;
    if (!r.rig.visible) continue;
    r.rig.position.set(x, height(x, z) + 0.476, z);
    const yaw = -Math.atan((course(d + 2) - course(d - 2)) * 0.25);
    let dx = cos(yaw),
      dz = -sin(yaw);
    r.rig.rotation.set(
      Math.atan((height(x + dz, z - dx) - height(x - dz, z + dx)) * 0.5),
      yaw,
      Math.atan((height(x + dx, z + dz) - height(x - dx, z - dz)) * 0.5),
      "YXZ",
    );
    for (let hub of r.hubs) hub.rotation.x = -d / 0.4826;
  }
  let countdown = race.clock < 0;
  $("count").hidden = race.clock > 0.75;
  $("count").textContent = countdown ? Math.ceil(-race.clock) : "GO";
  race.gates.forEach(({ gate, sign }, j) => {
    gate.visible = j + 1 === race.next || j === race.next;
    sign.visible = j + 1 === race.next;
    let size = clamp(pos.distanceTo(sign.position) * 0.078, 3, 16);
    sign.scale.set(size, size * 0.5, 1);
  });
  $("position").textContent = rank() + " / 4";
  $("gateCount").textContent = "GATE " + min(race.next, 10) + "/10";
  $("stopwatch").textContent = elapsed(max(0, race.finish ?? race.clock));
  $("guide").hidden = countdown || race.finish != null;
  if (race.finish != null) return;
  let dx = route[race.next] - pos.x,
    dz = -(spacing * race.next) - pos.z;
  $("pointer").style.transform =
    "rotate(" + (atan2(dx, -dz) + state.yaw) + "rad)";
  $("range").textContent = Math.round(hypot(dx, dz)) + " m";
}
