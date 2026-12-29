# Maintenance

- Keep simulation code in src/game.ts independent of Three.js, browser time and UI. Use fixed 1/120 second ticks. Consume jump and dash once per key press.
- Use the seeded generators for game decisions. Keep visual randomness outside the game state. Positive simulation Z points down the course and maps to negative Three.js Z.
- Add rules to src/rules.ts and implement their state transitions and restoration in Game. Pair new rules only after testing composition. Keep indicators derived from mapping().
- src/view.ts handles camera, scene, pooled geometry, rear display and adaptive resolution. src/course.ts draws pads from the same hazard and collision data as the simulation. src/robot.ts holds the jointed character. src/art.ts builds facility props and textures. src/grade.ts implements bloom.
- Keep browser automation outside the shipped runtime. Format files with Prettier and run the README checks after changes. Verify the offline file after modifying the bundling pipeline.
- Document licensing and update PROGRESS.md with new measurements and known issues.
