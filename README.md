# Vegas After Dark

An original, browser-based third-person sandbox set in central Las Vegas, Nevada. It is a small playable prototype, not a Rockstar game; all meshes, textures, world simulation and UI are original procedures. No GTA game assets are included.

## Run
Open a local server in the repository root (the browser needs HTTP to fetch the map file):

```sh
python3 -m http.server 8000
```

Open http://localhost:8000. A modern WebGL2-capable browser is required.

## Deploy to GitHub Pages
This project is entirely static, includes its own Three.js engine, and needs no package install, build command, API key, or backend.
In GitHub's repository Settings → Pages, choose **Deploy from a branch**, then **main**, **/ (root)**. GitHub Pages on private repositories requires an eligible GitHub paid plan; public repositories can use GitHub Free. Do not make a private repo public unless you intend to share its entire contents.

## Controls
- WASD: Walk, accelerate/reverse/steer
- Mouse or arrow keys: Camera
- E: Enter a nearby vehicle or exit. Occupied vehicles can be taken in the fictional sandbox.
- Shift: Sprint
- Space: Jump on foot, handbrake when driving
- M: Toggle enlarged map
- N: Toggle day/night
- R: Reset position
- Escape: Pause

On touch devices, on-screen directional buttons and drag-to-look are available.

## Map and scope

The central Strip terrain is derived from geographically projected OpenStreetMap road centerlines and building footprints around the Flamingo Road area. Key attractions feature original simplified models or signs. Streets are not an exact driving simulator: road widths, traffic, heights for missing data, scenery and some boundaries are simplified. The map covers approximately 1.86 km east–west by 2.21 km north–south.

**Map data © OpenStreetMap contributors**, licensed under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). See [copyright and attribution](https://www.openstreetmap.org/copyright). The derived map database is provided in `map.json` under that same license. Source extracts from https://api.openstreetmap.org/api/0.6/map with bounding boxes -115.179,36.104,-115.163,36.124 and -115.164,36.104,-115.158,36.124, retrieved December 23, 2026.

Three.js r180 is distributed in `vendor/` under the MIT License, preserved in `vendor/LICENSE`.
