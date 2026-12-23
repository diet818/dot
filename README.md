# Afterglow · Las Vegas

An original single-player night drive built in Blender and Three.js. Cruise past the Sphere, the Paris tower, the High Roller, the Bellagio fountains, Caesars Palace, the Venetian, the STRAT and the Luxor pyramid. The map compresses the Strip into a roughly 500 by 980 metre playground.

![The opening drive](preview.jpg)

## Play

[Play online on GitHub Pages](https://diet818.github.io/dot/game/) in desktop Chrome. Click **Enter the Strip** to begin.

### Offline version

Download or clone the repository. From its top-level directory, run the following command with Python 3. No packages or paid services are needed.

```sh
python3 tools/portable.py
```

Open **Afterglow.html** in a recent desktop Chrome browser with hardware acceleration enabled. The standalone file includes all models, scripts, shaders and the Sphere movie. It works offline.

For development, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory game` and visit [localhost](http://127.0.0.1:8000/). Opening the raw game/index.html from disk will prevent model loading.

## First drive

Click **Enter the Strip**. Drive straight ahead to see the Sphere on your right, or press **T** for a ten-gate timed run. To try a takeover, get out of the red coupe and walk around its front toward the white SUV. Press **F** near the door, tap **E** repeatedly when its driver resists, then press **F** again to get in.

| Input | Action |
| --- | --- |
| W / S | Accelerate and brake. Hold S to reverse |
| A / D | Steer or strafe |
| Space | Handbrake |
| V | Chase, wide chase or hood view |
| Mouse or arrows | Look around. Click the scene to capture the mouse |
| F | Get out at low speed, enter a parked car or challenge a stopped driver |
| Shift + WASD | Sprint on foot |
| Hold Q | Point at a weapon and release Q to equip it |
| 1–7 | Fists, pistol, SMG, shotgun, rifle, sniper or revolver |
| Tap E or click | Punch or fire. Hold click for automatic weapons |
| R | Reload on foot or recover the car on a nearby road |
| T | Start or cancel the timed run |
| M / H | Mute or pause and show controls |

## Files

- **art/** contains the editable Blender originals. The combined city uses strip.blend, resorts.blend and street.blend in the same coordinate space. Each of the four vehicle bodies, five people and six weapons has its own file.
- **game/models/** contains gzip-compressed GLBs. The game attaches limbs and wheel pivots, renders the video, lights the hotel windows and animates the signals at runtime.
- **game/scene.js** loads meshes, builds materials and renders the reflected scene. **world.js** manages physics, traffic, pedestrians and character poses. **play.js** handles player input, combat, sound, cameras, the HUD and time trial.
- **tools/** contains the Blender generation scripts and packaging tools. Running `sh tools/build.sh` regenerates **and replaces** the Blender sources and exported models. Save hand edits elsewhere first. Use a group argument such as `sh tools/build.sh cars` to build just that group. Set BLENDER to override the default macOS Blender executable.
- **game/show.mp4** is an original 12-second loop. To regenerate it, run `python3 tools/show.py` with NumPy and FFmpeg installed. Preserve the filename when replacing it.
- **game/vendor/** includes Three.js r128, GLTFLoader and BufferGeometryUtils under the bundled MIT license.

## Scope

This is a stylized playable prototype. The street layout and landmark dimensions are approximate. Cars use a speed-dependent steering and lateral grip model with simplified impacts. Traffic follows loops and may queue behind obstructions. Collision boundaries cover major buildings and cars, with some small props passable. Buildings are exteriors. The prototype has no interior exploration, persistent saves, police system or campaign.
