# External vehicle asset shortlist (not yet imported)

The current vehicle factory remains active. These are candidate downloadable 3D assets, not installed vehicles. The source listings advertise the licenses below; inspect the downloaded files and verify authorship/provenance before distribution. A Creative Commons asset license does not grant separate automaker trademark or design rights.

| Vehicle | Candidate / creator | Listed license | Triangles |
| --- | --- | --- | ---: |
| Nissan Silvia S13 | [1992 Nissan Silvia S13 — bagged_ls](https://sketchfab.com/3d-models/1992-nissan-silvia-s13-6fa8f1948f954e3b980b5e96f203815a) | CC Attribution | 54,100 |
| BMW M3 E46 | [BMW M3 E46 CSL — Nieve5677](https://sketchfab.com/3d-models/bmw-m3-e46-csl-602369fdf95b4b70bc8e2485e4fdc8d3) | CC Attribution | 937,200 |
| Nissan Skyline GT-R R34 | [Nissan Skyline R34 GTR 2002 — vecarz](https://sketchfab.com/3d-models/nissan-skyline-r34-gtr-2002-wwwvecarzcom-03907515f2e24316b6fefa3ebdd4dd0a) | CC Attribution | 227,000 |
| Toyota Supra A80 | [Toyota Supra mk4 — Black Snow](https://sketchfab.com/3d-models/toyota-supra-mk4-8bebdee25b774067929bb33e648533ac) | CC Attribution | 226,700 |

Alternative BMW: [BMW M3 E46 — Lexyc16](https://sketchfab.com/3d-models/bmw-m3-e46-a067132c75f5456daa4f60c4001337d7), 32,800 triangles, CC Attribution-NonCommercial. Only consider after confirming the use complies with NC; avoid NC assets if the project may be commercialized.

Alternative lighter R34: [Nissan Skyline R34 GTT/GTR — Unprofessional Modeler](https://sketchfab.com/3d-models/nissan-skyline-r34-gttgtr-d7943862efdb4f3b91dc2f395398c706), 14,700 triangles, CC Attribution. Check whether the lower polygon count meets the desired visual quality.

## Import plan
1. Download through Sketchfab's official authenticated download flow (GLB preferred, or complete glTF archive).
2. Inspect source geometry, textures, material assignments, orientation and license; reject assets extracted from commercial games without authorization.
3. In Blender, optimize the heavy meshes, retain separate wheel and paint meshes, and export a self-contained glTF 2.0 binary. Target roughly 30–80k triangles for initial browser race meshes, subject to quality and performance testing; higher-detail garage LOD optional.
4. Save approved files as `assets/cars/s13.glb`, `e46.glb`, `r34.glb`, `a80.glb`. Record precise license URL, original creator, source URL and modifications in credits.
5. Integrate with Three.js GLTFLoader, normalize scale and axis, attach wheel pivots, map paint materials, preserve physics and local career saves, and test the rendered results. Keep procedural models as fallbacks until replacements pass.
6. Test memory usage, draw calls, frame rate, steering and nitro on desktop and mobile.

No asset binaries have been downloaded or committed at this stage. The license statements are based on indexed source listings and require confirmation when downloading.
