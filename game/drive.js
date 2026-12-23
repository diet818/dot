"use strict";
let previous = 0,
  shake = 0,
  mode = 0,
  orbit = 0,
  dragging = false,
  tilt = 0.19,
  until = 0,
  muted = false,
  audio,
  volume,
  engine,
  hiss,
  windGain;
function sound() {
  if (audio) return audio.resume();
  audio = new AudioContext();
  volume = audio.createGain();
  volume.gain.value = 0;
  volume.connect(audio.destination);
  engine = [0.5, 1, 2.02, 3.03].map((f, i) => {
    let osc = audio.createOscillator(),
      g = audio.createGain();
    osc.type = i === 0 ? "triangle" : "sine";
    g.gain.value = [0.61, 0.77, 0.36, 0.18][i];
    osc.connect(g).connect(volume);
    osc.start();
    return { osc, f };
  });
  let buffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate),
    data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = random() * 2 - 1;
  let src = audio.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  hiss = audio.createBiquadFilter();
  hiss.type = "lowpass";
  windGain = audio.createGain();
  windGain.gain.value = 0;
  src.connect(hiss).connect(windGain).connect(audio.destination);
  src.start();
}
function engineNote(v) {
  const rpm = clamp((v % 11) * 0.061 + 0.21 + state.slip * 0.036, 0, 1);
  $("rev").style.setProperty("--rpm", 100 * rpm + "%");
  if (!audio) return;
  let now = audio.currentTime;
  for (let { osc, f } of engine)
    osc.frequency.setTargetAtTime(
      (31 + rpm * 104 + sin(time * 23) * 1.29) * f,
      now,
      0.078,
    );
  volume.gain.setTargetAtTime(muted ? 0 : 0.052 + rpm * 0.085, now, 0.084);
  windGain.gain.setTargetAtTime(
    muted ? 0 : min(0.34, v * 0.005 + state.slip * 0.021),
    now,
    0.051,
  );
  hiss.frequency.setTargetAtTime(352 + v * 34 + state.slip * 83, now, 0.11);
}
function say(msg, seconds = 2) {
  $("message").textContent = msg;
  until = time + seconds;
}
function setup(value) {
  paused = value;
  keys = {};
  dragging = false;
  orbit = 0;
  $("menu").hidden = !value;
  $("hud").hidden = value;
  document.body.classList.toggle("driving", !value);
  if (value) {
    $("go").textContent = race.active ? "RESUME RACE" : "RESUME DRIVE";
    $("startRace").textContent = race.active
      ? "RESTART RACE"
      : "COMPETITIVE RACE";
    $("exitRace").hidden = !race.active;
    audio?.suspend();
  } else {
    $("custom").blur();
    $("tire").blur();
    $("go").blur();
    if (!running) {
      running = true;
      say(
        coarse
          ? "Drag to look around"
          : "C   Camera     ·     R   Recover     ·     M   Sound",
        4,
      );
    }
    sound();
  }
}
$("go").onclick = () => setup(false);
$("setup").onclick = () => setup(true);
const coarse = matchMedia("(pointer:coarse)").matches;
function applySize(v) {
  if (!tireSize(v)) return;
  if (wheels.length) {
    if (tumble.active) {
      reset();
      say("Buggy recovered");
    }
    const ref = sample();
    pos.y = state.prevY = ref.y;
    state.vy = 0;
    sample();
    animateCar();
  }
}
$("tire").oninput = (e) => applySize(e.target.value);
$("custom").oninput = (e) => applySize(e.target.value);
$("custom").onblur = (e) => (e.target.value = diameter);
$("less").onclick = () => applySize(max(30, diameter / 2));
$("more").onclick = () => applySize(diameter * 2);
$("unlimited").onclick = () => {
  const open = $("customRow").hidden;
  $("customRow").hidden = !open;
  $("unlimited").setAttribute("aria-pressed", open);
  $("unlimited").textContent = open
    ? "↩   Standard sizes"
    : "∞   Unlimited diameter";
  $("tire").hidden = open;
  document.querySelector(".limits").hidden = open;
  if (!open) applySize(min(44, diameter));
};
function action(k) {
  if (k === "KeyC") {
    mode = (mode + 1) % 3;
    orbit = 0;
    say(["Chase", "Wide", "Hood"][mode]);
  }
  if (k === "KeyR") {
    reset();
    say("Buggy recovered");
  }
  if (k === "KeyM") {
    muted = !muted;
    $("muteBtn").textContent = muted ? "Unmute" : "Mute";
    say(muted ? "Sound off" : "Sound on");
  }
}
$("cameraBtn").onclick = () => action("KeyC");
$("recoverBtn").onclick = () => action("KeyR");
$("muteBtn").onclick = () => action("KeyM");
onkeydown = (e) => {
  if (e.repeat) return;
  const k = e.code;
  if (!running || paused) {
    if (
      k === "Enter" &&
      document.activeElement === document.getElementById("custom")
    ) {
      e.preventDefault();
      document.activeElement.blur();
      return;
    }
    if ((k === "Enter" || k === "Escape") && !$("go").disabled) setup(false);
    return;
  }
  keys[k] = true;
  if (k === "Escape" || k === "KeyT") setup(true);
  action(k);
};
onkeyup = (e) => (keys[e.code] = false);
onblur = () => {
  keys = {};
  if (running && !paused) setup(true);
};
// Keep long presses in the game. Only the driving buttons use touchstart
// cancellation because the other controls need native clicks and input.
if (coarse || navigator.maxTouchPoints > 0) {
  document.documentElement.classList.add("touch-game");
  const blockNative = (event) => {
    if (event.cancelable) event.preventDefault();
  };
  for (const type of ["contextmenu", "selectstart", "dragstart", "copy", "cut", "paste"]) {
    document.addEventListener(type, blockNative, true);
  }
  $("mobile").addEventListener("touchstart", blockNative, { passive: false });
}
for (let btn of document.querySelectorAll("[data-key]")) {
  btn.onpointerdown = (e) => {
    btn.setPointerCapture(e.pointerId);
    keys[btn.dataset.key] = true;
  };
  btn.onpointerup =
    btn.onpointercancel =
    btn.onlostpointercapture =
      () => (keys[btn.dataset.key] = false);
}
let mx, my;
renderer.domElement.onpointerdown = (e) => {
  dragging = true;
  mx = e.clientX;
  my = e.clientY;
  renderer.domElement.setPointerCapture(e.pointerId);
};
renderer.domElement.onpointermove = (e) => {
  if (!dragging) return;
  orbit -= (e.clientX - mx) * 0.007;
  tilt = clamp(tilt + (e.clientY - my) * 0.005, -0.02, 0.64);
  mx = e.clientX;
  my = e.clientY;
};
onpointerup = () => (dragging = false);
function view(dt) {
  const p = pos.clone().sub(origin);
  const menu = !running || paused,
    portrait = camera.aspect < 0.88;
  let target = p.clone().add(V(0, 0.63, 0)),
    yaw = state.yaw;
  if (menu) {
    let oversized = clamp((diameter - 58) / 120, 0, 1);
    let a = yaw - 2.29 - oversized * 0.33 + orbit + 0.084 * sin(time * 0.24),
      len = portrait
        ? max(9.75, 4.38 / camera.aspect)
        : max(8.19, 12.9 / camera.aspect);
    camera.position
      .copy(p)
      .add(
        V(
          sin(a) * len,
          1.752 + (tilt - 0.19) * 4 + oversized * 5.25,
          cos(a) * len,
        ),
      );
    target.add(
      V(-cos(a), 0, sin(a)).multiplyScalar(
        portrait ? 0 : 1.525 * min(1.28, camera.aspect / 1.58),
      ),
    );
    if (portrait) target.y -= len * 0.296 + oversized * 1.35;
    camera.fov = portrait ? 59 : 36;
  } else {
    if (!dragging) {
      orbit = ease(orbit, 0, 3.1, dt);
      tilt = ease(tilt, 0.19, 3, dt);
    }
    let a = yaw + orbit,
      len =
        (mode === 1 ? 9.7 : 6.32) + 1.65 * clamp((diameter - 55) / 120, 0, 1);
    camera.fov = mode === 2 ? 75 : 54 + min(abs(state.v) * 0.36, 13);
    if (mode === 2 && !tumble.active) {
      camera.position
        .copy(V(0, 1.07, -0.73).applyQuaternion(car.quaternion))
        .add(p);
      target
        .copy(camera.position)
        .add(V(-sin(a), state.pitch - 0.095, -cos(a)).multiplyScalar(7));
    } else {
      camera.position
        .copy(target)
        .add(
          V(
            sin(a) * len,
            len * (tilt - (tumble.active ? -0.14 : state.pitch * 0.68)) + 0.38,
            cos(a) * len,
          ),
        );
      target.add(
        V(
          -sin(a) * 2.58,
          0.55 -
            0.82 * clamp((diameter - 55) / 120, 0, 1) +
            (tumble.active ? 0 : state.pitch * 2),
          -cos(a) * 2.58,
        ),
      );
      if (portrait) camera.fov = 76;
    }
  }
  const cp = camera.position;
  const scale = mode === 2 && !menu && !tumble.active ? 1 : viewScale;
  cp.sub(p).multiplyScalar(scale).add(p);
  target.sub(p).multiplyScalar(scale).add(p);
  camera.near = 0.055 * scale;
  camera.far = 4000 * scale;
  sky.scale.setScalar(scale);
  horizon.scale.setScalar(scale);
  scene.fog.density = 0.00375 / scale;

  cp.y = max(cp.y, height(cp.x + origin.x, cp.z + origin.z) + 0.39);
  cp.y += shake * (random() - 0.5);
  camera.lookAt(target);
  camera.updateProjectionMatrix();
  sky.position.copy(cp);
  horizon.position.copy(cp);
  sun.target.position.copy(p);
  sun.position.copy(p).addScaledVector(sunDir, 76);
}
function telemetry() {
  let a = state,
    v = abs(a.v),
    deg = ((((-a.yaw * 180) / PI) % 360) + 360) % 360;
  $("heading").textContent =
    ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(deg / 45) % 8] +
    "   " +
    String(floor(deg)).padStart(3, "0") +
    "°";
  $("speed").textContent = Math.round(v * 3.6);
  $("tires").textContent =
    (diameter > 99999 ? diameter.toExponential(1) : diameter) +
    "″   /   " +
    (a.v < -0.2
      ? "REVERSE"
      : a.grounded < 0.2
        ? "AIRBORNE"
        : "GEAR " + (1 + floor(v / 11)));
  $("mileage").textContent = (a.distance / 1000).toFixed(2) + " KM";
  $("surface").textContent =
    a.soft > 0.63 ? "SOFT SAND" : a.soft > 0.3 ? "LOOSE SAND" : "FIRM SAND";
  $("meter").firstElementChild.style.width = a.soft * 100 + "%";
  if (time > until) $("message").textContent = "";
  engineNote(v);
}
function frame(now) {
  const dt = min(0.075, (now - previous) * 0.001);
  previous = now;
  time += dt;
  wind.value = time;
  if (running && !paused) {
    let n = Math.ceil(dt * 105);
    for (let i = 0; i < n; i++) {
      if (!race.active || race.clock >= 0) physics(dt / n);
      if (race.active) raceStep(dt / n);
    }
    if (race.active) raceDisplay();
    sample();
    animateCar();
    particles(dt);
    tracks();
    telemetry();
    shake = max(0, shake - dt * 0.5);
  }
  refresh(pos.x, pos.z);
  view(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
const ready = Promise.all([model("rail"), model("habitat")])
  .then(([rail, plants]) => {
    habitat(plants);
    refresh(0, 0);
    assemble(rail, capture());
    initRace();
    frame(performance.now());
    $("go").textContent = "FREE DRIVE";
    $("go").disabled = false;
  })
  .catch((e) => {
    console.error(e.stack);
    $("go").textContent = "LOAD ERROR · REFRESH";
    throw e;
  });
