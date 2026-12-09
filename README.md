# EDGY Underground

**Build. Race. Dominate.**

An original browser-based 3D arcade racing game. The first prototype takes place in Midnight District, a procedural neon-lit city.

## v0.2.0 — Midnight update

- Sculpted original coupe meshes, animated wheel assemblies, brake lights, headlight glow and nitro flames.
- Textured asphalt, crosswalks, illuminated storefront signs and decorative light pools.
- Smooth steering, revised longitudinal acceleration and lateral grip, handbrake drift points and pooled skid marks.
- AI acceleration, corner braking, separate lane targets and simplified contact response with the player.
- Speed-dependent field of view, collision feedback, checkpoint direction and distance, camera button.
- These changes use the same static hosting and save key as v0.1.

## v0.1.0 — Driving prototype

- Free roam and an eight-checkpoint circuit against three computer-controlled racers.
- Arcade driving model with acceleration, braking, reverse, lateral grip, handbrake drift and regenerating nitro.
- Procedural city, building and boundary collisions, original low-poly vehicles.
- Three camera modes, speedometer, gear indicator, minimap and race position.
- Local personal best, optional synthesized engine audio, keyboard and touch input.

## Run locally

Requires a modern browser with WebGL 2 and internet access to load the pinned Three.js dependency. No build step or installation required.

```bash
git clone https://github.com/BPsBEAST/EDGY-Underground.git
cd EDGY-Underground
python -m http.server 8000
```

Open http://localhost:8000. Do not open index.html via file:// because the JavaScript module requires an HTTP origin.

## Controls

| Input | Action |
|---|---|
| WASD / arrow keys | Drive |
| Space | Handbrake drift |
| Shift | Nitro |
| C / CAM button | Cycle camera |
| R | Start/restart circuit |
| Backspace | Reset vehicle (restarts circuit in race mode) |
| Esc | Return to menu |

Touch controls are displayed on coarse-pointer devices. Sound can be toggled in the HUD.

## Technical design

- Three.js 0.170.0, native ES modules, HTML and CSS.
- Fixed-step driving simulation (120 Hz), separate render loop, exponential smoothing.
- Planar velocity decomposition into longitudinal and lateral components, grip-dependent handling and simplified axis-aligned collision checks.
- Seeded procedural geometry and window textures; waypoint-following opponents.
- Browser localStorage for personal best; no accounts or server required.
- Web Audio oscillator for optional synthetic engine sound.

`index.html` defines the UI; `style.css` styles it; `game.js` contains the scene, vehicle simulation, race controller, input, audio and HUD. The prototype is deliberately compact; future versions should split simulation, rendering and game state into modules and add automated tests.

## Deploy on GitHub Pages

In repository Settings → Pages, select **Deploy from a branch**, **main**, **/(root)**, then Save. A public HTTPS URL will be assigned after deployment. All asset references are relative except the pinned Three.js CDN and optional Google Fonts.

## Roadmap

- [x] v0.1 — driving and basic circuit prototype
- [x] v0.2 — initial handling, opponent steering, contact response and visual improvements; further race modes pending
- [ ] v0.3 — garage, vehicle selection and upgrades
- [ ] v0.4 — career, economy and reputation
- [ ] v0.5 — expanded city, traffic and fictional police mechanics
- [ ] v0.6 — server-authoritative multiplayer
- [ ] v1.0 — polish, original/licensed assets, optimization and release

## Prototype limitations

Arcade handling rather than a full rigid-body vehicle physics engine. Opponents still follow waypoints with speed and lane adjustments; contact response is simplified and only affects the player. Vehicle models are procedural low-poly originals; audio is synthesized and not recorded engine audio. No multiplayer, account system, garage or career yet. Browser compatibility and handling need playtesting.

This repository contains an independent game prototype; no commercial racing-game assets are bundled.
