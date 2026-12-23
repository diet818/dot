"use strict";
let active = false,
  paused = false,
  wheel = false,
  chosen = 0,
  mouse = false,
  last = 0,
  alertUntil = 0,
  attackAt = 0,
  reloadAt = 0,
  audio,
  engine,
  gain,
  muted = false,
  run = null;
const ammo = [0, 15, 32, 7, 24, 5, 6],
  rounds = [...ammo],
  damageBy = [22, 37, 17, 82, 32, 104, 61],
  delay = [0.15, 0.24, 0.085, 0.78, 0.115, 1.1, 0.48],
  guns = [];
const lamp = new T.PointLight(0xffac49, 0, 6),
  headlamp = new T.SpotLight(0xfff0cc, 2.7, 37, 0.51, 0.7, 1);
scene.add(lamp, headlamp, headlamp.target);
const line = new T.Line(
  new T.BufferGeometry().setFromPoints([V(), V()]),
  new T.LineBasicMaterial({
    color: 0xffce87,
    transparent: true,
    opacity: 0.74,
  }),
);
line.visible = false;
scene.add(line);
let muzzle = 0;
function sound() {
  audio = new AudioContext();
  engine = audio.createOscillator();
  engine.type = "triangle";
  gain = audio.createGain();
  gain.gain.value = 0;
  engine.connect(gain).connect(audio.destination);
  engine.start();
}
function noise(duration, volume) {
  if (!audio || muted) return;
  let n = audio.createBuffer(
      1,
      Math.ceil(audio.sampleRate * duration),
      audio.sampleRate,
    ),
    arr = n.getChannelData(0);
  for (let i = 0; i < arr.length; i++)
    arr[i] = (random() * 2 - 1) * (1 - i / arr.length) ** 3;
  let s = audio.createBufferSource(),
    g = audio.createGain();
  g.gain.value = volume;
  s.buffer = n;
  s.connect(g).connect(audio.destination);
  s.start();
}
function notify(text, d = 2) {
  $("notice").textContent = text;
  alertUntil = t + d;
}
function hurt(n) {
  health -= n;
  damage = 0.76;
  shake = 0.11;
  noise(0.12, 0.22);
  if (health <= 0) {
    health = 100;
    duel = null;
    hero.p.set(3, 0, 26);
    yaw = 0;
    for (let a of crowd) if (a.state === "angry") a.state = "flee";
    notify("Back on the Strip", 2);
  }
}
function equip(i) {
  weapon = i;
  reloadAt = 0;
  guns.forEach((o, j) => (o.visible = j + 1 === i && !ride));
}
function reload() {
  if (!ride && weapon && rounds[weapon] !== ammo[weapon] && !reloadAt) {
    reloadAt = t + 1.25;
    noise(0.17, 0.1);
  }
}
function nearby() {
  let best = 3.65,
    found;
  for (let c of cars) {
    let d = distance(c.p, hero.p);
    if (d < best && abs(c.speed) < 4) {
      found = c;
      best = d;
    }
  }
  return found;
}
function interact() {
  if (ride) {
    if (abs(ride.speed) > 3) {
      notify("Brake before getting out");
      return;
    }
    let car = ride;
    ride = null;
    leave(car);
    yaw = car.dir;
    pitch = 0.09;
    hero.root.visible = true;
    camMode = 0;
    equip(weapon);
    return;
  }
  if (duel) {
    notify("Tap E repeatedly to fight off the driver");
    return;
  }
  let c = nearby();
  if (!c) {
    notify("Move closer to a stopped car");
    return;
  }
  if (c.driver) {
    duel = leave(c, 1);
    duel.state = "angry";
    duel.cool = 0.65;
    // Pick a free stance on the player's side, even when facing the door.
    for (let step of [0, 1, -1, 2, -2, 3, -3, 4]) {
      const spot = hero.p
        .clone()
        .addScaledVector(forward(yaw + (step * PI) / 4), 1.32);
      if (!blocked(spot, 0.35) && !carAt(spot, 0.31)) {
        duel.p.copy(spot);
        duel.dir = heading(duel.p, hero.p);
        break;
      }
    }
    yaw = heading(hero.p, duel.p);
    equip(0);
    notify("Driver resisted · tap E repeatedly", 2);
    return;
  }
  ride = c;
  c.route = null;
  seat(hero, c);
  equip(weapon);
  orbit = 0;
  yaw = c.dir;
  pitch = 0.09;
  hero.root.visible = true;
}
function impact(a) {
  a.hp -= damageBy[weapon];
  if (a.hp <= 0) {
    a.state = "down";
    if (a === duel) {
      duel = null;
      notify("Driver down · F to take the car");
    }
  } else {
    a.state = "angry";
    a.cool = max(a.cool, 0.12);
  }
}
function attack() {
  if (ride || wheel || paused || t < attackAt || reloadAt) return;
  if (weapon && !rounds[weapon]) {
    reload();
    return;
  }
  attackAt = t + delay[weapon];
  hero.side = hero.side === 1 ? -1 : 1;
  hero.punch = 0.14;
  noise(weapon ? 0.25 : 0.1, weapon ? 0.32 : 0.12);
  let target = null,
    best = Infinity;
  if (!weapon) {
    for (let a of crowd) {
      if (["down", "seat"].includes(a.state)) continue;
      let d = distance(hero.p, a.p);
      if (
        d < 2.15 &&
        (a === duel || abs(wrap(heading(hero.p, a.p) - yaw)) < 1.45) &&
        d < best
      ) {
        best = d;
        target = a;
      }
    }
    if (target) {
      impact(target);
      shake = 0.047;
      hero.dir = heading(hero.p, target.p);
    }
    return;
  }
  rounds[weapon]--;
  shake = weapon === 3 ? 0.15 : 0.06;
  let start = hero.p
    .clone()
    .add(V(0, 1.45, 0))
    .addScaledVector(forward(yaw), 0.78);
  let f = cam.getWorldDirection(V()),
    range = [0, 70, 60, 30, 110, 190, 65][weapon];
  for (let j = 3; j < range; j += 0.6) {
    let p = cam.position.clone().addScaledVector(f, j);
    if (p.y < 0 || blocked(p, 0) || (p.y < 1.55 && carAt(p, 0.02))) {
      range = j;
      break;
    }
  }
  for (let a of crowd) {
    if (["down", "seat"].includes(a.state)) continue;
    const d = a.p
      .clone()
      .add(V(0, 1.14, 0))
      .sub(cam.position)
      .dot(f);
    if (d < 0 || d > range) continue;
    const p = cam.position.clone().addScaledVector(f, d);
    if (
      distance(p, a.p) < (weapon === 3 ? 0.7 + d * 0.055 : 0.52) &&
      abs(p.y - a.p.y - 1.08) < 1.06 &&
      d < best
    ) {
      best = d;
      target = a;
    }
    if (distance(a.p, hero.p) < 18 && a.state === "walk") a.state = "flee";
  }
  if (target) impact(target);
  lamp.position.copy(start);
  muzzle = t + 0.064;
  line.geometry.setFromPoints([
    start,
    cam.position.clone().addScaledVector(f, min(best, range)),
  ]);
  line.frustumCulled = false;
}
function reset() {
  let dest = ride.p;
  let x = clamp(Math.round(dest.x / 120) * 120, -240, 240) + 2.5,
    z = dest.z;
  for (let offset of [0, 8, -8, 16, -16, 24, -24]) {
    let p = V(x, 0, clamp(z + offset, -470, 470));
    if (!carAt(p, 2.5, ride)) {
      dest.copy(p);
      break;
    }
  }
  ride.speed = ride.lat = ride.steer = ride.dir = yaw = orbit = 0;
}
function onFoot(dt) {
  let norm = forward(yaw)
    .multiplyScalar(+!!keys.KeyW - +!!keys.KeyS)
    .addScaledVector(right(yaw), +!!keys.KeyD - +!!keys.KeyA)
    .normalize();
  let speed = (keys.ShiftLeft ? 6.4 : 3.55) * norm.length();
  walk(hero, norm.multiplyScalar(speed), dt);
  hero.dir = weapon
    ? yaw
    : duel
      ? heading(hero.p, duel.p)
      : speed
        ? heading(V(), norm)
        : yaw;
  pose(hero, speed, dt);
  if (weapon) guns[weapon - 1].rotation.x = -pitch;
  if (mouse && (weapon === 2 || weapon === 4)) attack();
  if (reloadAt && t >= reloadAt) {
    rounds[weapon] = ammo[weapon];
    reloadAt = 0;
    noise(0.11, 0.1);
  }
}
const path = [
  [2, -105],
  [2, -317],
  [119, -320],
  [120, -155],
  [120, 158],
  [-3, 160],
  [-119, 160],
  [-120, 320],
  [-2, 320],
  [2, 30],
].map(([x, z]) => V(x, 0, z));
const gate = new T.Mesh(
  new T.TorusGeometry(5, 0.22, 10, 48),
  new T.MeshBasicMaterial({ color: 0x6affdd }),
);
scene.add(gate);
gate.visible = false;
function trial() {
  if (run) {
    run = null;
    gate.visible = false;
    notify("Checkpoint run ended");
    return;
  }
  if (!ride) {
    notify("Get in a car first");
    return;
  }
  run = { i: 0, start: t };
  gate.visible = true;
}
function race() {
  if (!run) return;
  let p = path[run.i];
  gate.position.copy(p);
  gate.position.y = 1;
  gate.rotation.y = heading(p, (ride || hero).p);
  if (ride && distance(ride.p, p) < 7) {
    if (++run.i === path.length) {
      let secs = (t - run.start).toFixed(2);
      notify("Finish · " + secs + " seconds", 6);
      gate.visible = false;
      run = null;
    } else notify("Checkpoint " + run.i + " / " + path.length, 0.85);
  }
}
function camera(dt) {
  const obj = ride || hero,
    p = obj.p;
  if (ride) {
    if (orbit < t) yaw += wrap(ride.dir - yaw) * (1 - Math.exp(-dt * 5));
    headlamp.visible = true;
    headlamp.position.copy(p).addScaledVector(forward(ride.dir), 2.5);
    headlamp.position.y += 0.9;
    headlamp.target.position.copy(p).addScaledVector(forward(ride.dir), 17);
  } else headlamp.visible = false;
  const f = forward(yaw),
    r = right(yaw);
  let look = f.clone().multiplyScalar(cos(pitch));
  look.y = -sin(pitch);
  let focus = p.clone();
  focus.y += ride ? 1.19 : 1.48;
  if (!ride) focus.addScaledVector(r, weapon ? 0.48 : 0.56);
  if (ride && camMode === 2) {
    focus.y += 0.17;
    cam.position.copy(focus).addScaledVector(forward(ride.dir), 1.54);
  } else {
    let len = ride ? (camMode ? 10 : 6.65) : weapon ? 2.4 : 3.6;
    let back = look.clone().negate();
    back.y += ride ? 0.13 : 0.07;
    for (let d = 0.35; d < len; d += 0.25)
      if (blocked(focus.clone().addScaledVector(back, d), 0.23)) {
        len = d - 0.2;
        break;
      }
    cam.position.copy(focus).addScaledVector(back, len);
  }
  cam.position.y = max(0.42, cam.position.y + shake * (random() - 0.5));
  cam.lookAt(cam.position.clone().add(look));
  let fov = ride
    ? 64 + min(13, abs(ride.speed) * 0.35)
    : weapon === 5
      ? 31
      : weapon
        ? 54
        : 66;
  cam.fov = mix(cam.fov, fov, min(1, dt * 8));
  cam.updateProjectionMatrix();
}
const radar = $("radar").getContext("2d");
function gps(pos) {
  const ctx = radar;
  ctx.fillStyle = "#0b1120";
  ctx.fillRect(0, 0, 456, 306);
  ctx.save();
  ctx.translate(228, 178);
  ctx.scale(1.46, 1.46);
  ctx.rotate(yaw);
  ctx.translate(-pos.x, -pos.z);
  ctx.fillStyle = "#354259";
  for (let i = -3; i <= 3; i++) {
    ctx.fillRect(-250, i * 160 - 9, 500, 18);
    if (abs(i) < 3) ctx.fillRect(i * 120 - 9, -489, 18, 978);
  }
  function dot(p, r, col) {
    ctx.beginPath();
    ctx.fillStyle = col;
    ctx.arc(p.x, p.z, r, 0, tau);
    ctx.fill();
  }
  for (let c of cars)
    if (c !== ride) dot(c.p, 2.65, c.driver ? "#9facbd" : "#ffdba9");
  for (let a of crowd) if (a.state === "angry") dot(a.p, 3.6, "#ff533e");
  for (let [x, z, title] of [
    [59, -80, "SPHERE"],
    [-53, -80, "PARIS"],
    [-60, 80, "BELLAGIO"],
    [60, 80, "HIGH ROLLER"],
    [-60, 240, "LUXOR"],
    [60, 240, "MGM"],
    [-60, -240, "CAESARS"],
    [60, -240, "VENETIAN"],
  ]) {
    ctx.save();
    ctx.translate(x, z);
    ctx.rotate(-yaw);
    ctx.textAlign = "center";
    ctx.fillStyle = "#eea584";
    ctx.font = "bold 8px Arial";
    ctx.fillText(title, 0, 2);
    ctx.restore();
  }
  if (run) {
    ctx.strokeStyle = "#71ffe2";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.z);
    ctx.lineTo(path[run.i].x, path[run.i].z);
    ctx.stroke();
    dot(path[run.i], 5, "#78ffe1");
  }
  ctx.restore();
  ctx.save();
  ctx.translate(228, 178);
  ctx.rotate(yaw - (ride || hero).dir);
  ctx.fillStyle = "#6cffe0";
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(10, 10);
  ctx.lineTo(0, 6);
  ctx.lineTo(-10, 10);
  ctx.fill();
  ctx.restore();
}
function hud() {
  let p = (ride || hero).p,
    c = ride ? null : nearby();
  gps(p);
  $("street").textContent =
    abs(p.x) < 11
      ? "LAS VEGAS BLVD"
      : abs(p.x - 120) < 11
        ? "KOVAL LANE"
        : abs(p.x + 120) < 11
          ? "FRANK SINATRA DR"
          : abs(p.z) < 11
            ? "FLAMINGO RD"
            : "PARADISE  /  NV";
  $("time").textContent = run
    ? "GATE " + (run.i + 1) + " / 10   ·   " + (t - run.start).toFixed(1) + " s"
    : "FREE ROAM";
  $("hp").style.width = health + "%";
  $("flash").style.opacity = damage;
  $("reticle").style.display = !ride && weapon ? "block" : "none";
  $("model").textContent = ride
    ? types[ride.type].toUpperCase() +
      "   /   " +
      (ride.speed < -0.1 ? "R" : 1 + Math.floor(ride.speed / 12))
    : gear[weapon].toUpperCase();
  $("speed").innerHTML = ride
    ? Math.round(abs(ride.speed) * 2.237) + "<span>MPH</span>"
    : weapon
      ? rounds[weapon] +
        "<span>" +
        (reloadAt ? "RELOADING" : "/ " + ammo[weapon]) +
        "</span>"
      : "<span>ON FOOT</span>";
  $("tip").textContent = duel
    ? "Tap E to fight  •  " + Math.ceil(duel.hp / 22) + " hits left"
    : ride
      ? t < 9
        ? "WASD  Drive    ·    F  Exit    ·    T  Time trial"
        : ""
      : c
        ? "F   " + (c.driver ? "Challenge driver" : "Enter " + types[c.type])
        : "Q   Gear    ·    E   Attack";
  if (t > alertUntil) $("notice").textContent = "";
}
function update(dt) {
  t += dt;
  if (keys.ArrowLeft || keys.ArrowRight) {
    yaw += (+!!keys.ArrowLeft - +!!keys.ArrowRight) * dt * 2;
    orbit = t + 1.6;
  }
  if (keys.ArrowUp || keys.ArrowDown)
    pitch = clamp(
      pitch + (+!!keys.ArrowDown - +!!keys.ArrowUp) * dt,
      -0.51,
      0.68,
    );
  updateCrowd(dt);
  if (!ride) onFoot(dt);
  race();
  shake = max(0, shake - dt * 0.6);
  damage = max(0, damage - dt * 1.7);
  lamp.intensity = t < muzzle ? 5 : 0;
  line.visible = t < muzzle;
}
function loop(now) {
  requestAnimationFrame(loop);
  let dt = clamp((now - last) / 1000, 0, 0.1);
  last = now;
  if (paused) return;
  if (active) {
    if (wheel) dt *= 0.12;
    let steps = Math.ceil(dt / 0.016);
    for (let i = 0; i < steps; i++) update(dt / steps);
    camera(dt);
    hud();
    let speed = abs(ride?.speed || 0);
    if (gain) {
      gain.gain.setTargetAtTime(
        muted || !ride ? 0 : 0.065 + (0.04 * speed) / 70,
        audio.currentTime,
        0.08,
      );
      engine.frequency.setTargetAtTime(
        44 + (speed % 12) * 7 + speed * 1.55 + (keys.KeyW ? 11 : 0),
        audio.currentTime,
        0.065,
      );
    }
  } else {
    cam.position.set(-0.2, 1.2, 31.8);
    cam.lookAt(5, 2, 1);
  }
  draw(now * 0.001);
}
function lock() {
  try {
    renderer.domElement.requestPointerLock()?.catch(() => {});
  } catch {}
}
function pause(value) {
  paused = value;
  $("help").classList.toggle("hide", !paused);
  for (let key in keys) keys[key] = false;
  mouse = false;
  toggleWheel(false);
  if (paused) {
    document.exitPointerLock?.();
    audio?.suspend();
    show.pause();
  } else {
    audio?.resume();
    show.play().catch(() => {});
    lock();
  }
}
function select(i) {
  chosen = i;
  $("choice").textContent = gear[i];
  document
    .querySelectorAll(".slot")
    .forEach((el, n) => el.classList.toggle("active", i === n));
}
let mx = 0,
  my = 0;
function toggleWheel(v) {
  if (v) {
    mx = my = 0;
    select(weapon);
  } else if (wheel) equip(chosen);
  wheel = v;
  $("wheel").classList.toggle("hide", !wheel);
}
function inputs() {
  gear.forEach((name, i) => {
    let el = document.createElement("div"),
      a = (i * tau) / gear.length;
    el.className = "slot";
    el.style.left = 50 + sin(a) * 34 + "%";
    el.style.top = 50 - cos(a) * 34 + "%";
    el.innerHTML = "<strong>" + (i + 1) + "</strong>" + name;
    $("wheel").appendChild(el);
  });
  $("play").onclick = () => {
    active = true;
    $("start").classList.add("hide");
    $("hud").style.display = "block";
    sound();
    show.play().catch(() => {});
    lock();
    yaw = ride.dir;
  };
  renderer.domElement.onmousedown = (e) => {
    if (!active || paused || wheel) return;
    if (!document.pointerLockElement) {
      lock();
      return;
    }
    if (e.button === 0) {
      mouse = true;
      attack();
    }
  };
  onmouseup = () => (mouse = false);
  onmousemove = (e) => {
    if (!active || paused) return;
    if (wheel) {
      mx += e.movementX;
      my += e.movementY;
      let len = hypot(mx, my);
      if (len > 8) select((Math.round((atan2(mx, -my) * 7) / tau) + 7) % 7);
      if (len > 92) {
        mx *= 92 / len;
        my *= 92 / len;
      }
    } else if (document.pointerLockElement || e.buttons) {
      yaw -= e.movementX * 0.003;
      pitch = clamp(pitch + e.movementY * 0.002, -0.51, 0.68);
      orbit = t + 1.6;
    }
  };
  onkeydown = (e) => {
    if (!active) {
      if (e.code === "Enter") $("play").click();
      return;
    }
    if (e.repeat) return;
    let k = e.code;
    if (k === "KeyH" || k === "Escape") {
      pause(!paused);
      return;
    }
    if (paused) return;
    keys[k] = true;
    if (!ride && /^Digit[1-7]$/.test(k)) {
      let i = +k.slice(-1) - 1;
      wheel ? select(i) : equip(i);
    }
    if (wheel) return;
    if (k === "KeyQ" && !ride) toggleWheel(true);
    if (k === "KeyF") interact();
    if (k === "KeyE") attack();
    if (k === "KeyR") ride ? reset() : reload();
    if (k === "KeyV" && ride) camMode = (camMode + 1) % 3;
    if (k === "KeyT") trial();
    if (k === "KeyM") {
      muted = !muted;
      notify(muted ? "Sound off" : "Sound on");
    }
  };
  onkeyup = (e) => {
    keys[e.code] = false;
    if (e.code === "KeyQ") toggleWheel(false);
  };
  onblur = () => {
    if (active && !paused) pause(true);
  };
}
const ready = Promise.all(
  ["strip", "street", "resorts", ...types, ...people, ...gear.slice(1)].map(
    load,
  ),
)
  .then(() => {
    setupCity();
    populate();
    for (let type of gear.slice(1)) {
      let gun = assets[type].clone();
      hero.mesh.add(gun);
      gun.position.set(0.13, 1.39, -0.59);
      guns.push(gun);
    }
    equip(0);
    inputs();
    $("play").disabled = false;
    $("play").textContent = "ENTER THE STRIP   ↗";
    requestAnimationFrame(loop);
  })
  .catch((e) => {
    console.error(e.stack);
    $("play").textContent = "LOAD FAILED · USE THE LAUNCHER";
    throw e;
  });
