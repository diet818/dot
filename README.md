# Dune

[Drive on GitHub Pages](https://diet818.github.io/dot/game/?dune)

Choose **Free Drive** to explore procedurally generated dunes, or **Competitive Race** to run Ridge Sprint against three computer-controlled rivals. A recent Chrome browser with hardware acceleration is recommended.

![Dune sand rail](preview.jpg)

## Ridge Sprint

Pass between ten pairs of orange flags in order on a 950-metre course. The arrow points to the next gate. If you miss one, turn back and cross it. Your position, gate count and time appear above the buggy. The rivals follow separate lines at different speeds and do not collide with you. The fastest time is saved in this browser when local storage is available.

Use Setup to restart or return to Free Drive. On the finish screen, choose Race Again or Free Drive.

## Driving

| Controls | Function |
| --- | --- |
| W / S or up / down | Accelerate, brake and reverse |
| A / D or left / right | Steer |
| Space | Handbrake |
| Drag the scene | Orbit the buggy |
| C | Chase, wide or hood camera |
| Esc or T | Pause and adjust the tires |
| M | Toggle sound |
| R | Settle the suspension and stop the buggy |

**Unlimited diameter** switches the 30–44 inch slider to a numeric input. Enter inches directly or use the doubling and halving buttons. The axles extend sideways to clear the arches and lengthen the wheelbase for extreme diameters. The camera scales with the tires. There is no preset upper size limit, but graphics precision and physics become less reliable at extreme values.

**On phones**, hold Gas and steer at the same time. Brake doubles as reverse. Use Drift for the handbrake and drag the view to orbit. View, Recover, Mute and Setup are at the top. Landscape gives the widest field of view.

Slow impacts climb over rocks. Fast hits can pitch the buggy into the air, and striking off-center can roll it. In either mode, the buggy keeps rolling, bouncing and sliding after an impact. Steering helps rock it over. A low-speed assist rolls the cage back onto the tires when momentum fades. Recover remains optional. The race clock keeps running through a flip.

Larger tires increase clearance and flotation. Smaller tires spin faster at the same speed. Wheel contact samples local slope and softness. Sand compacts under the tires, reducing resistance if you cross a recent track. Climbing a dune takes more power and lifting off a crest lets the suspension extend. Tire marks and compacted sand use limited buffers.

The physics is an approximation for real-time driving, with a sprung chassis, four contact samples, lateral slip, drag and simulated sinkage. It does not model individual sand grains or structural damage. The scenery rolls with the vehicle, with no defined map boundary. The horizon is decorative. Large boulders affect the suspension and momentum, while brush and loose stones are passable.

## Project

- The editable Blender models are in **art/rail.blend** and **art/habitat.blend**. The four wheels share one tire mesh. Animated links and springs are assembled in **game/rail.js**.
- **game/race.js** manages the sprint, AI rivals, gate checks and timing. **game/land.js** builds the terrain, procedural materials, sky and scattered scenery. **game/sand.js** animates tire imprints and sand spray. **game/drive.js** handles input, cameras, audio and the display.
- **game/vendor** contains Three.js r128, GLTFLoader and BufferGeometryUtils under the included MIT license.

To run locally from the repository root, use `python3 -m http.server 8000 --bind 127.0.0.1` and visit [localhost](http://127.0.0.1:8000/game/).

To regenerate the models, run `sh tools/build.sh` with Blender 5.3 and gzip installed. Set BLENDER to the executable path outside the default macOS installation. Regeneration overwrites the generated Blender projects and their compressed GLB exports, so save manual edits separately.
