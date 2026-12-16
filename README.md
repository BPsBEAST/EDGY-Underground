# EDGY Underground

## Visão geral e estado atual

Jogo original de corridas arcade 3D no navegador, com exploração de cidades inspiradas em Portugal, garagem, seleção de carros, carreira, corridas e sessões online.

## Arquitetura e decisões de desenvolvimento

Frontend Three.js modular; módulos separados para veículos, física arcade, cidades, interface móvel, radar e atividades. Relay Node.js/WebSocket para lobbies, chat e sincronização. A arquitetura separa renderização do protocolo e permite alojamento estático com servidor multiplayer independente.

## Evolução e versões verificáveis

v0.1 condução → v0.2 Midnight → v0.3 garagem → v0.4 modelos → evolução de cidades, multiplayer e interfaces → v0.9.5 Cavalum City Overhaul (6ffee20), com melhorias visuais de estradas, arquitetura regional e testes. package.json do relay declara 0.8.9, numeração distinta do jogo.

Os identificadores acima correspondem a marcos no histórico Git, não necessariamente a releases publicadas. Consulte [o histórico completo](../../commits) para a sequência de alterações.

## Utilização, manutenção e limites

Node 22 para relay; npm install e npm start, npm test para regressões. Frontend por HTTP com WebGL e dependências disponíveis. Confirmar ligação ao relay, desempenho móvel e direitos dos recursos em CREDITS.md. Não inferir licenças de marcas.

A disponibilidade do alojamento deve ser confirmada após mudanças de visibilidade do repositório. Esta revisão documental não constitui uma nova release nem uma execução de testes.

---

## Documentação anterior e referência histórica

As notas abaixo preservam instruções e decisões anteriores; em caso de conflito, prevalece o estado descrito acima e o código atual. Endereços de publicação e afirmações de testes antigas são históricos.

### EDGY Underground

**Build. Race. Dominate.**

An original browser-based 3D arcade racing game. The first prototype takes place in Midnight District, a procedural neon-lit city.

## v0.4.0 — Car overhaul, phase one

- Four distinct original low-poly meshes for the Nissan Silvia S13, BMW M3 E46, Nissan Skyline GT-R R34 and Toyota Supra A80.
- Individual game-unit proportions, axle positions, wheel sizes, body sections, cabin geometry, front/rear fascia and spoiler layouts.
- Fixed Silvia coupe headlights, E46 twin grille and quad exhaust, R34 circular tail lamps, Supra rounded fascia and arch wing.
- Animated wheels use their own radii; selected models persist through garage selection, free roam and races. Three rivals use the new models.
- Factory and presets separated into `vehicle-factory.js` and `vehicle-presets.js`. Cached model instances avoid recreating geometry on every selection.
- The other six cars still use the generic concept mesh with different proportions. Career save format unchanged.
- Geometry smoke-tested with a mocked Three.js interface; actual browser rendering requires playtesting.

## v0.3.0 — Garage update

- Ten real-world vehicle names, represented by original generic procedural concept meshes with different proportions and colors, not licensed replicas.
- Dealership and owned vehicle selection, live orbit preview, free paint colors.
- Starting budget $12,000; first vehicle must be purchased.
- Race prizes and reputation unlocks; persistent local career and per-car upgrades.
- Three upgrade levels each for engine, tires and nitrous, affecting arcade driving parameters.
- Car names are used as references in this independent, unofficial non-commercial prototype. No manufacturer logos, official vehicle meshes or extracted game assets are included. No affiliation or endorsement is claimed; this notice is not a license.
- All prices and performance figures are game-balancing values, not real vehicle specifications.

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
- Browser localStorage for personal best and career; no accounts or server required.
- Web Audio oscillator for optional synthetic engine sound.

`index.html` defines the UI; `style.css` styles it; `game.js` contains the scene, vehicle simulation, race controller, input, audio and HUD. The career economy is separated into `career.js` and the garage UI into `garage.js`. Further simulation/rendering modularization and browser testing are planned.

## Deploy on GitHub Pages

In repository Settings → Pages, select **Deploy from a branch**, **main**, **/(root)**, then Save. A public HTTPS URL will be assigned after deployment. All asset references are relative except the pinned Three.js CDN and optional Google Fonts.

## Roadmap

- [x] v0.1 — driving and basic circuit prototype
- [x] v0.2 — initial handling, opponent steering, contact response and visual improvements; further race modes pending
- [x] v0.3 — garage, vehicle selection and basic upgrades
- [ ] v0.4 — career, economy and reputation
- [ ] v0.5 — expanded city, traffic and fictional police mechanics
- [ ] v0.6 — server-authoritative multiplayer
- [ ] v1.0 — polish, original/licensed assets, optimization and release

## Prototype limitations

Arcade handling rather than a full rigid-body vehicle physics engine. Opponents still follow waypoints with speed and lane adjustments; contact response is simplified and only affects the player. Vehicle models are procedural low-poly originals, with four individually sculpted models and six generic concepts; audio is synthesized and not recorded engine audio. No multiplayer or account system yet; career is local and limited to race payouts, reputation and garage upgrades. Browser compatibility and handling need playtesting.

This repository contains an independent game prototype; no commercial racing-game assets are bundled.

## v0.5.0 — Garage experience

- 15 catalog vehicles, all matched to uploaded GLB files in the manifest.
- Loading status and retry replace temporary procedural car previews; races wait for imported player and rival models.
- Recent-model cache (three player assets), cancellation of superseded downloads, and disposal on eviction.
- Drag to rotate, scroll to zoom, keyboard arrows, reset and optional auto rotation in the showroom.
- Eclipse and Escort retired pending suitable models. Fiesta Mk3 is reserved until a suitable model exists; the Mk2 temporarily inherits Pinto Edition stats. Retired purchases/upgrades refunded and existing Mk3 ownership migrated once.
- Verified module syntax, catalog/asset consistency and loader state transitions with mock objects; actual browser graphics and performance still require playtesting. Imported wheels are not yet individually animated.

## v0.5.2 — Replacement model review

- Replaced Skyline R34 and 992 GT3 RS with the new uploaded GLBs, retaining career IDs and stats. Asset metadata and hashes verified; Porsche alignment estimated from actual tire geometry. Both still require browser visual/drive verification.
- Temporarily retired RX-7, E60 and G80 due to reported defects. Refunds include purchased upgrades. Fiesta Pinto Edition is reserved, preserving ownership and upgrades until the original replacement is uploaded.
- 11 selectable cars; rival pool uses E46, E92 and Supra to avoid loading the complex R34 rig in every race.
- Removed superseded assets, duplicate root files and source ZIPs from the current branch; original commits retain their data. No procedural fallback vehicles.

## v0.5.3 — Vehicle Lab
- Toggle Test Mode from menu or garage. All 11 active cars available immediately, free individual upgrades and max/reset buttons. Test state and test records remain in memory; returning to Career restores the original save and personal best. Refresh starts normal Career.
- Garage displays model size, approximate triangle count, mesh count, initial download/parse time and recognized paint support; test mode displays an FPS estimate.
- Optional neutral showroom lighting for inspecting models, separate from the driving scene.
- Vehicle downloads use an abort timer of 45 seconds; failed models can be retried. Actual model rendering and wheel rig validation still require a browser and access to source assets. No parked vehicles re-enabled.
- Test: `node tests/career.test.mjs`.

## v0.5.4 — Driving Experience
- Drivetrain-specific arcade tuning (FWD/AWD/RWD), progressive braking and deliberate reverse engagement, gradual nitro overspeed decay, and less twitchy steering.
- Automatic gears with speed-based shift hysteresis, smoothed RPM and engine audio linked to the same RPM signal.
- Clear skid marks and reset simulation accumulator on a new run. Career/test mode isolation retained.
- Run `node tests/driving.test.mjs` for deterministic longitudinal and transmission checks; browser handling still needs playtesting.

### Vehicle rig and lighting
- Conservative wheel assembly recognition by names, geometry bounds and four-corner symmetry. Models with combined geometry, ambiguous assemblies or skeletons retain static wheels; the garage reports detected rig status. No specific imported model has been certified visually.
- Optional projected headlight and brake-light glow, fitted to vehicle dimensions without replacing imported lamp geometry. Press L or the HUD light button.
- Dimension-aware vehicle shadows and nitro effect positioning. These are arcade visual effects, not exact manufacturer-specific lamp/exhaust geometry.

## v0.5.5 — Vehicle Validation
- GLB node/material trees inspected for S13, EK9, Clio, Evo IX, E46, E92 and 996; wheel bounds calculated from transformed position accessor bounds for S13, EK9, Clio and Evo IX.
- Explicit wheel layouts for those four models; wheel/tire/disc meshes rotate independently of brake calipers. A geometry symmetry check and transform check must still pass at runtime. Pre-turned wheel axes are estimated from tire vertices; static fallback remains mandatory if validation fails.
- Unverified vehicles remain static instead of being modified by name guessing. The S13 secondary paint material name is recognized.
- No new vehicle files, no city changes. Full WebGL/visual inspection remains required before declaring the roster complete.

All 11 current GLB JSON node and material trees have now been inspected. The R34 is skinned and is not modified by the wheel rig; GT3 RS and GC8 have additional explicitly recognized untextured body paint materials. See `asset-report.json` for current asset sizes and per-car review notes. Visual approval is still pending for every car.

## v0.6.0 — Midnight City, phase one

- Four distinct neighbourhoods: Neon Row, Skyline Quarter, Iron Works and After Hours. District-specific building heights, roof silhouettes, facade lighting and landmark signage.
- Four discoverable landmarks on existing streets, with minimap markers and a live neighbourhood label. Discovery is session-only and grants no career reward.
- Existing map footprint, circuit route, car assets, controls and career save are unchanged. This is a visual and exploration pass, not a larger road network; traffic and additional race routes are planned.
- Run `node tests/city-layout.test.mjs` for deterministic map checks. Full browser rendering and driving verification are still required.

## v0.6.1 — Cavalum Region

- Separate fictional Santa Marta City and Penafiel City on either bank of Rio Cavalum. World bounds expand from 360 x 360 to 720 x 360 game units including the river.
- Three driveable crossings, water, illuminated rails, welcome signs and collision protection outside bridge lanes.
- Eight districts and landmarks, regional minimap and location HUD. Existing cars, career storage and Midnight Circuit route unchanged.
- Original game geography, not a reconstruction of actual Portuguese streets; static decorative water glints.
- Browser workflow runner pinned to Ubuntu 24.04 because Playwright 1.51.1 cannot install Chromium on Ubuntu 26.04. Visual verification still required.

## v0.6.2 — Portugal Street Design

- Original northern Portuguese-inspired street plan: retain the Santa Marta circuit avenues, add local curved streets and riverfront links, replace Penafiel's grid with curved connecting roads and a central roundabout. No real-world map data is used.
- Replaced block towers with varied plaster and granite houses, terracotta pitched roofs, apartment balconies, shopfronts and workshops. Static meshes are instanced by geometry/material to control draw calls.
- Green terrain, trees, pavements, Portuguese-style white road markings, warm streetlights, local names and a minimap based on the same road geometry.
- Plot clearance tests protect roads, bridge lanes and the existing circuit. Elevation remains flat; there is no real water simulation or traffic. Browser visual/performance verification is required.

## v0.6.3 — Connected Countryside

- Closed peripheral routes link every previously open road end in Santa Marta and Penafiel. All 55 street segments belong to one connected network; test asserts both ends of each segment connect, and all centerline samples stay inside playable bounds.
- Rolling decorative hills, woodland, agricultural rows and extended river cover the scenery beyond the map; low stone walls mark the playable limit instead of metal barriers.
- Granite chapel, roundabout monument and an accessible Cavalum car-meet parking lot (marked P on minimap). The parking lot is open for free roam; no event mechanics yet.
- Playable roads remain flat and the world bounds, original race and career are unchanged. Hills outside the boundary are scenery only. Browser visual/performance verification pending.

## v0.6.4 — Cavalum Hills

- Shared elevation field for terrain, roads, player/rival poses, checkpoint markers, skid marks and chase camera. Garage spawn and bridges stay level. Arcade grade affects acceleration modestly; not a full suspension or rigid-body model.
- Added curved regional bypass in Penafiel and N106-inspired fictional signage. 56 street segments remain connected. This is a regional road, not a motorway.
- Added fuel station and supermarket with map markers G and M; decorative traffic lights (no signal cycle or AI traffic yet). Fuel and shops do not yet have economic interactions.
- Logic tests check elevations, bridge levels, street connectivity and grade (maximum sampled longitudinal grade 21.4%). Visual/performance and handling validation still required; no tunnel yet.

## v0.6.5 — Mobile Edition

- Touch-device detection, automatic lower render resolution, 30 FPS target, adaptive pixel ratio down to 0.65, shorter camera distance and reduced decorative vegetation/lighting. No changes to road collision or vehicle roster. Desktop retains its higher profile. Quality selector cycles Auto/Low/High and persists locally; mobile antialias and initial geometry density remain fixed until reload/device change.
- Multi-pointer controls (steer/accelerate/brake/drift/nitro), touch reset/race, safe-area HUD, portrait/landscape responsive menu and garage, horizontal car picker, pinch zoom and one-finger orbit. Mobile car cache reduced to one model.
- Mobile logic tests and Chromium touch emulation smoke test added to CI. Native iOS Safari and physical phone frame rates are not certified.

## v0.6.6 — Vehicle Motion & Stability

- Wheel rotation follows actual displacement, including reversing, corner inside/outside speed and rear handbrake lock. Front steering uses wheelbase/track geometry and smoothed steering. Body pitch/roll reduced to avoid excessive wheel clipping.
- Conservative additional named-wheel discovery for non-skinned assets; existing four explicit layouts retained. Cars with merged/skinned/unverified wheel geometry remain static rather than being destructively modified.
- Disable per-mesh frustum culling on imported vehicles; remove only identical shared static geometry/material/transform duplicates. Improve depth precision, road/ground effects depth bias and cross-road terrain tessellation to address possible flicker sources. No visual flicker-free certification yet.
- Added wheel kinematics tests and browser driving screenshots/checks for each car. No new vehicle assets.

## v0.6.7 — Chassis & Grip

- Damped pitch, roll and heave derived from acceleration and cornering; independently mounted wheels compensate for chassis movement and local terrain. Static-wheel assets retain whole-car body motion only.
- FWD power understeer, RWD power oversteer and AWD traction, with speed-dependent steering, handbrake slip and surface-dependent grip. Roadside gravel/grass reduces grip and speed; service forecourts remain paved.
- Imported dimensions drive a three-disc vehicle footprint and swept collision checks, with contact sliding instead of repeated bounce. Road/river bounds preserved. Arcade approximation: no full rigid-body damage or independent wheel collision.
- Added deterministic chassis, tire and collision tests. Browser validation pending.

## v0.6.8 — GT3 RS Wheel Rig & Close Orbit

- GT3 RS specific material partition, based on the actual GLB metadata and transformed wheel coordinates: 4 tires, 4 rims and merged wheel/trim details; calipers, hub and brake paint follow steering without spinning. Original geometry, indices, materials and attributes preserved. Partition aborts if validation fails. No placeholder wheels.
- Default close chase camera, 4 camera modes, drag the mouse or touch on the world to orbit, scroll to zoom, double click or V to recenter. Approximate building obstruction protection. Existing garage orbit unchanged.
- Browser audit now requires GT3 RS four-wheel animation and camera orbit. Pending visual verification.

## v0.6.9 — Cavalum Navigation & Camera Polish
- Heading-up local radar follows the player; the arrow remains centered and the street map rotates around it. Smooth automatic zoom widens the view at higher speed. Cached street, river and building footprint layer, service markers, district names, north compass and off-screen race checkpoint indicator.
- Press M or tap MAP to toggle the north-up regional overview; tap RADAR to return. Overview is a HUD overlay, not a pause menu. No route finding or GPS waypoints in this release.
- Driving camera supports two-finger pinch zoom, normalized scroll and faster obstruction contraction. Existing garage camera and career storage remain unchanged.
- Radar projection tests extend the regional layout checks; mobile pinch browser test added. Browser visual verification remains required.

## v0.7.0 — Performance pass
- Start the shared manifest and GLTF loader before city construction. Revisioned models use browser HTTP cache; unversioned models revalidate. Existing decoded-model cache and pending-request coalescing remain intact. Network, parse and wheel rig timing shown in garage diagnostics.
- Render loading/menu scenes at 12/24 FPS instead of full frame rate; keep gameplay target and enable adaptive resolution on desktop as well as mobile.
- Static spatial collision broad phase preserves the exact swept footprint tests and camera obstruction checks. Shared skid geometry, reduced HUD updates, no race DOM writes in the physics loop, and no duplicate reset/unused drivetrain computation.
- Unified city layout import, unchanged original GLBs, wheel rig, geometry, career save and map. No claimed FPS/loading speedup without measurements.

Static city transforms are frozen after construction; dynamic vehicle, checkpoint and skid transforms remain live. High-DPI rendering adapts resolution only when frame rate falls below its target band.

## v0.7.1 — Private online free roam (beta)
- Private eight-character lobby codes, guest nicknames, up to four drivers, no accounts or Supabase. PeerJS 1.5.5 loads on demand; signaling uses its public cloud and WebRTC data channels. Connectivity depends on networks and signaling availability; no dedicated TURN guarantee.
- Host relays validated car/position/heading/color state at 10 Hz. Remote vehicles interpolate and load original models only within 130 game units (unload at 170); map markers remain visible at distance. No remote collisions, shared racing, host migration, or shared career rewards.
- Select your car before entering; host may leave the map for garage and return without closing the room. Leaving the room or closing host tab ends the session. Local free roam and races remain independent.
- Protocol and simulated transport tests do not certify real cross-device WebRTC.

## v0.7.2 — Lobby entry fix
A connected host or guest can enter online free roam with no owned car. Choose any original car in the lobby; unowned models are free loaners for online sessions only. Owned upgrades and paint are reused; the career inventory is unchanged. The online state advertises the chosen loaner, not the career active car. Solo purchase requirements remain unchanged.

## v0.7.3 — Lobby connection recovery
Reliable ordered PeerJS data channel; retry guest hello every 750 ms until admission, with idempotent host acknowledgment. Separate signaling, transport and handshake diagnostics and timeouts. Lobby roster admission no longer depends on every driving snapshot passing validation. Existing PeerJS ICE configuration retained; cross-network NAT/VPN restrictions may still require a dedicated relay. Simulated test deliberately drops the first hello and roster response.

## v0.7.4 — Optional WebSocket relay
Deploy this repo as a Render web service using render.yaml (free instance, Frankfurt), or run npm install && npm start on a Node 22 host with HTTPS/WSS termination. Health endpoint /health, WebSocket /ws. After deployment, put the actual HTTPS origin in relay-config.mjs or enter it in CONNECTION SERVER on both clients. No database or credentials in browser. Empty URL keeps P2P available. Sessions are ephemeral, max 4 players, host departure closes room. Server is a prototype with bounded message size, rate and capacity. No active relay is provisioned by this commit; deployment and cross-network verification are required. Render free instances can sleep.

## v0.7.5 — Explicit multiplayer transport and invitations
Lobby and driving HUD show P2P versus WebSocket relay. Empty server configuration is explicitly identified; P2P is experimental. Copy invite link includes the room and relay origin, prefilled for the guest to review before joining. No automatic connection on link open. A public HTTPS relay is still required for cross-network play when P2P fails.

## v0.7.6 — Driving presentation
Fixed-step 120 Hz physics retained; player position, chassis, steering and wheel spin are interpolated between simulation snapshots before rendering. Camera tracks interpolated translation, smoothing relative orbit only, with immediate obstacle contraction and damped recovery. Absolute render deadlines reduce dropped frames on high-refresh displays; auto resolution only reduces after sustained low FPS instead of oscillating. No model geometry changed. Visual verification still required.

## v0.7.7 — Shared relay enabled
The public game now defaults to the owner's deployed relay at https://edgy-underground-relay.onrender.com. All hosts and guests use this server; manual URLs and silent P2P fallback are removed from the game UI. Existing P2P codes must be recreated. The server may cold-start after inactivity. The standalone relay protocol and optional P2P module remain in the repository for testing. The configured public service must be verified over a real network.

## v0.7.8 — Online player HUD
HTML/CSS projected nameplates and distance up to 95 m, only while the real remote model is visible and within the camera frustum; unique roster-derived colors shared with directional minimap blips. Expanded regional map labels and edge arrows, compact session player list with car/location/distance, join/leave notifications, and click-to-track direct bearing (not road routing). DOM rows reused, list refresh at 4 Hz, nameplates only for up to three nearby peers. No server protocol changes. Labels are not occlusion-tested against buildings. Browser verification required.

## v0.7.9 — Session hub, private chat and auto-return camera
Main menu session roster and room chat, shared with the T-key driving chat. Server-authorized sender identity, 180-character messages, per-sender rate limiting, room-only broadcast, client history capped at 50 and cleared when leaving. No database or retained server history. Requires Render redeploy; older relay servers advertise no chat capability. Four driving camera presets remain selectable; mouse drag orbit returns after 650 ms inactivity while scroll/pinch zoom is retained. Garage camera unchanged.

## v0.8.0 — Online circuit & contact
Street lamp/sign posts registered in static collision index, and client-side three-disc contact against nearby visible remote cars (not server-authoritative; latency can affect contact). Single HUD camera cycle button with icon; menu selector unchanged. Host may start eight-checkpoint Santa Marta circuit from driving HUD or R when at least two drivers are in the map. Server countdown, grid, checkpoint and finish timing based on reported vehicle positions; no career rewards, no anti-cheat authority over movement. Race participants are snapshotted at start, late joiners remain in free roam. Server update required.

## v0.8.1 — Online body collision recovery
Online cars now use oriented bounding rectangles based on imported model dimensions, with a small buffer. Remote transforms update before local physics, collision checks include steering, and existing overlap recovery separates stationary cars as well as moving cars. Spawn/reset searches unoccupied road grid positions; interpolation cannot intentionally reintroduce a resolved overlap. The original static-world footprint remains in use. Contacts are still client-side and latency may cause temporary corrections; no server changes or real-time rigid-body simulation.

## v0.8.2 — Tree collisions, chat input and race challenges
Playable tree trunks are registered in the static collision index. Interior trees are identical on mobile/desktop (exterior decoration remains reduced). Chat inputs remain editable when connected even if an old relay lacks chat support; actual send still requires server capability. Explicit focus and pointer handling; browser test uses real keyboard typing. Any driving member may challenge the other active drivers; 20 seconds to accept/decline, only accepted active drivers enter, at least two required, no forced races. Initiator may cancel. Relay health advertises deployed version and feature flags; live smoke verifies chat and consent. Render redeploy required.

## v0.8.3 — Downtown routes and E46 wheels
Grass grip raised from 0.57 to 0.88, shoulder from 0.83 to 0.96, lower off-road drag. E46 original GLB material partitions verified directly: rubber, rims, discs, inner tire faces rotate, brake_disc1 follows steering without spinning. Two online courses: Santa Marta Downtown and Cavalum Cross-City Sprint with checkpoints along actual streets. Solo Midnight Circuit retained. R always reports why a challenge cannot be sent instead of silently ignoring it. Render must deploy the new backend for new routes. Browser E46 wheel animation test required.
