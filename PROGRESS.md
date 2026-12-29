# Verification

Implemented six linked 3D chambers, twelve mutations, three difficulty modes, a seeded course, checkpoints, an animated robot and GLITCH, a chaser monitor, procedural audio, graphics and shake settings, ranking, local best scores and replay. Both a standalone file and a relative-path web build are included.

## Local testing

- TypeScript and Vite production build passed. Vite reports a bundle-size advisory for the main module with Three.js. Keeping a single entry simplifies offline packaging.
- 75 deterministic playthroughs passed across three difficulty modes with 25 seeds each. A scripted player used movement and jump inputs at 120 Hz. Times ranged from 213 to 237 seconds. Tests also covered coyote time, jump buffering, dash, reverse, gravity transfers, rule changes, collapse, clone contact and the escape wall.
- Chrome opened PLAY.html directly. Tested menus, quality settings, jumping, movement, dash, mouse, pause, resume, checkpoint reset, reverse indicators and restart. No console errors were recorded.
- Accelerated Chrome campaign testing passed through all six chambers to results and Play Again. This uses the same simulation with a test driver loaded through the Vite server.
- At 1600 × 900 on High in headless Chrome with Intel Iris Xe via D3D11, a 4.45-second opening chamber sample averaged 60.05 frames per second and had a 16.9 ms 95th-percentile frame interval. Dynamic resolution was enabled. This measures animation frame timing.

## Limits

GTX 1050 Ti performance, other browsers, human playthrough times and all possible seeds remain unverified. Settings and scores depend on browser storage policy. The time and score counters are local. The animation and sound system uses synthesized chirps and captions for GLITCH. Lighting includes a projected contact shadow and bright-pass bloom on High. Low and Medium skip bloom. Screen shake reduction preserves the camera mutation.
