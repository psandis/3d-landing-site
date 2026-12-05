# landing-site

**[Open the live demo](https://psandis.github.io/landing-site/)** in your browser.

![The interactive 3D landscape](assets/screenshot.png)

An interactive 3D landscape built with React and Three.js. Five animated characters walk and run through a procedurally built landscape while you track their journeys through a real-time GPS tracker HUD. Jump into first-person POV mode to see the world through their eyes.

## Live Features

- **Procedural Landscape** - Rolling meadows with worn trails, a lake, spruces and birches, bushes, rocks, flowers and forested hills on the horizon, all built in code
- **Wind** - Dense grass and reeds that sway on the graphics card
- **A Living Pond** - Moving waves and spreading rings, water lilies that ride the surface, cattails along the shore and three swimming ducks
- **Lighter on Phones** - Small screens get less grass and smaller shadow maps
- **Five Characters** - Rigged 3D people with their own looks, pace and routes, blending between standing, walking and running so that the feet match the ground
- **Gestures** - On reaching the line they wave or clap, and again when clicked
- **Line-up Command** - One button calls all five to a clearing, where they stand side by side facing the camera until told to carry on
- **GPS Tracker HUD** - Draggable panel showing character bios, live GPS coordinates (LAT/LNG/ALT), raw world coordinates (X/Y/Z), animated heartbeat pulse, and live tracking status
- **POV Camera Mode** - First-person view through any character's eyes with smooth following and look-ahead direction
- **Tree & Character Avoidance** - Steering behavior with exponential force falloff, hard collision prevention, and stuck detection with automatic waypoint skipping
- **Atmospheric Sky** - A sky with a sun and drifting clouds, drawn by its own shader, with haze that matches the horizon
- **Intro Screen** - Clean entry experience with "Enter World" button that transitions into exploration mode

## Characters

| Name | Role | Style | Speed | BPM |
|------|------|-------|-------|-----|
| **Alex** | Explorer | Blue shirt, backpack | 1.9 | 72 |
| **Rosa** | Hiker | Red jacket | 1.8 | 65 |
| **Kai** | Jogger | Green shirt, runs | 3.8 | 142 |
| **Milo** | Wanderer | Purple hoodie | 1.5 | 58 |
| **Nia** | Scout | Teal shirt | 2.4 | 95 |

## Tech Stack

- **Vite** - Dev server and build tool
- **React 19** - UI framework
- **React Three Fiber** - React renderer for Three.js
- **Three.js** - 3D graphics engine
- **@react-three/drei** - Utility helpers (OrbitControls)
- **Vitest** - Tests

## Project Structure

```
src/
├── App.jsx                    # Root component with CharacterProvider
├── main.jsx                   # Entry point
├── index.css                  # Global styles
└── components/
    ├── Scene.jsx              # Canvas, lighting, fog
    ├── Terrain.jsx            # Ground shape and colours
    ├── Grass.jsx              # Grass tufts and wind
    ├── Plants.jsx             # Trees, bushes, rocks and flowers
    ├── plantShapes.js         # Geometry of the plants and rocks
    ├── Water.jsx              # Lake surface, waves and rings
    ├── Pond.jsx               # Lilies, reeds and ducks
    ├── pondLife.js            # Where they grow and swim
    ├── pondShapes.js          # Their geometry
    ├── waves.js               # Wave shape shared with the shaders
    ├── waterClock.js          # Shared time for the water
    ├── SkyDome.jsx            # Sky, sun and clouds
    ├── scatter.js             # Where things grow, and trail distance
    ├── noise.js               # Repeatable random numbers and noise
    ├── quality.js             # Detail level for the device
    ├── Overlay.jsx            # Intro screen, top bar, bottom bar
    ├── Overlay.css            # Overlay styles
    ├── TrackerHUD.jsx         # Draggable GPS tracker panel
    ├── TrackerHUD.css         # Tracker styles
    ├── CharacterContext.jsx   # Shared state (selection, positions, POV)
    ├── People.jsx             # The five characters and their routes
    ├── PersonBase.jsx         # One character: movement, animation, clicks
    ├── useCharacterModel.js   # Loads a model and prepares its animations
    ├── gait.js                # Blend of standing, walking and running
    ├── FollowCamera.jsx       # First-person POV camera
    ├── CommandCamera.jsx      # Turns the view toward the line-up
    ├── walker.js              # Acceleration, turning and line-up steps
    ├── formation.js           # Places in the line and camera distance
    ├── navigation.js          # Pathfinding, avoidance, collision logic
    ├── paths.js               # Predefined waypoint paths per character
    ├── terrainHeight.js       # Shared terrain height function
    └── worldData.js           # Deterministic tree positions
src/data/
├── formation.json             # Line-up place, spacing, camera and button texts
├── cast.json                  # Models, pace, size, colours and animations
├── walking.json               # Acceleration, turning and detour settings
├── landscape.json             # Terrain, lake, plants, colours and detail levels
├── pond.json                  # Waves, water colours, lilies, reeds and ducks
└── light.json                 # Sun, sky, haze and shadows
tests/
├── formation.test.js          # Simulates the line-up on the real map
├── landscape.test.js          # Lake, trails and planting rules
├── models.test.js             # Shipped models and gait blending
└── pond.test.js               # Waves, lilies, reeds and ducks
public/models/                 # Character models as served
tools/prepare-models.js        # Trims the downloaded models
```

## Requirements

Node.js 22.12 or newer and a browser with WebGL 2.

## Getting Started

The same commands work on macOS, Linux and Windows.

```bash
# Install dependencies
npm install

# Start dev server (port 3111)
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run the tests
npm test
```

## Configuration

The world is described in the files under `src/data/`: change a number or a colour and reload.

## Storage

The site stores nothing. It has no accounts, cookies or server.

## Replacing the Characters

The models in `public/models/` are ready to use. To rebuild them, put the original GLB files in `downloads/polypizza/` under the names listed in `src/data/cast.json`, then run `npm run models`. Only the animations named there are kept.

## How It Works

### Terrain Generation
One function, `getTerrainHeight(x, z)`, combines waves, noise, the lake basin and the outer hills. The ground mesh, the plants and the characters all use it, so everything sits on the same surface. The ground is coloured per vertex by height, slope, shore and distance to the walking routes.

### Character Navigation
Each character follows a predefined loop of waypoints validated against tree positions. Movement includes:
- **Tree avoidance** - Exponential repulsion force within 5-unit radius
- **Person avoidance** - Characters steer away from each other (3-unit radius)
- **Hard collision** - Movement blocked if destination is inside a tree trunk
- **Stuck detection** - If a character moves less than 0.5 units/sec for 0.8s, it skips to the next waypoint

### GPS Tracker
The HUD converts world coordinates to simulated GPS values:
- LAT: `x × 0.001 + 61.4978` (Tampere, Finland region)
- LNG: `z × 0.001 + 23.7610`
- ALT: `y × 10 + 120` meters

Raw world X/Y/Z coordinates are also displayed for debugging.

### POV Camera
When activated, the camera positions at eye height (2.3 units) slightly behind the selected character and looks 15 units ahead in the character's facing direction. Facing direction is derived from movement deltas with smooth interpolation. The selected character is hidden meanwhile.

## Controls

- **Mouse drag** - Rotate camera (OrbitControls)
- **Scroll** - Zoom in/out
- **Click character** - Select for tracking
- **Top bar → Line up / Carry on** - Call everyone into a line, then send them walking again
- **Tracker → POV CAM** - Enter first-person view
- **Tracker → RESET CAM** - Return to default view
- **Top bar → Tracker** - Toggle HUD visibility
- **Top bar → Exit** - Return to intro screen

## Credits

Character models by [Quaternius](https://quaternius.com/), released as CC0 and downloaded from [Poly Pizza](https://poly.pizza/bundle/Ultimate-Modular-Men-Pack-ZiH8muWqwQ). Their colours are adjusted and unused animations removed.

## License

[MIT](LICENSE) for the code. The character models are CC0.

---

© 2026 Petri Sandholm
