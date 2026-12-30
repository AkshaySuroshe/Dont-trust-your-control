import { Robot } from "./src/robot";
import assert from "node:assert/strict";
import { Game, idle } from "./src/game";
import { Mutator, mapping, pairs, random } from "./src/rules";
import { pilot } from "./pilot";
const codes = new Set<number>(),
  dt = 1 / 120;
for (let d = 0; d < 3; d++)
  for (let l = 0; l < 6; l++) {
    const r = new Mutator(l, d, random(1471 + d + l));
    for (let i = 0; i < 100; i++) {
      r.next(i === 0);
      codes.add(r.code);
      if (r.code === 12) assert(pairs.includes(r.active));
      if (r.has(3)) assert.equal(l, 1);
      if (r.has(1)) assert.equal(mapping(r.active, 0, 1).z, -1);
      if (r.has(2)) assert.equal(mapping(r.active, 0, 1).x, 1);
      assert(r.until >= 6 && r.until < 21);
    }
  }
assert.equal(codes.size, 13);
// Isolate the state owned by each rule and check expiration.
for (const active of [...Array.from({ length: 12 }, (_, i) => [i]), ...pairs]) {
  const run = new Game(137);
  run.rules.active = active;
  run.apply();
  assert.equal(
    run.scale,
    active.includes(4) ? 1.54 : active.includes(5) ? 0.5 : 1,
  );
  const original = run.pads[2].x;
  run.tick(dt, { ...idle(), jump: true });
  assert(run.vy > (active.includes(7) ? 14 : 10));
  for (let i = 0; i < 32; i++) run.tick(dt, idle());
  if (active.includes(8)) assert.notEqual(run.pads[2].x, original);
  run.pads[1].crack = 0.6;
  run.pads[1].gone = true;
  run.rules.active = [0];
  run.apply();
  assert.equal(run.scale, 1);
  assert.equal(run.shadow, undefined);
  assert.equal(run.history.length, 0);
  assert.equal(run.pads[1].gone, false);
  assert.equal(run.pads[1].crack, -1);
  for (let i = 0; i < 100; i++) run.tick(dt, idle());
  assert.equal(run.pads[2].x, original);
  assert.deepEqual(mapping(run.rules.active, 0, 1), { x: 0, z: 1 });
}
const collapse = new Game(91);
collapse.rules.active = [10];
collapse.apply();
collapse.ground = 1;
const fragile = collapse.pads[1];
collapse.y = fragile.y;
collapse.x = fragile.x;
collapse.z = fragile.z;
for (let i = 0; i < 185; i++) collapse.tick(dt, idle());
assert(fragile.gone);
const escape = new Game(62);
escape.load(5);
for (let i = 0; i < 470; i++) escape.tick(dt, idle());
assert(escape.deaths > 0);
const timing = new Game(435);
timing.z = 5.2;
timing.tick(dt, idle());
timing.tick(dt, { ...idle(), jump: true });
assert(timing.vy > 0);
timing.reset();
timing.ground = -1;
timing.y = 0.02;
timing.vy = -2;
timing.tick(dt, { ...idle(), jump: true });
timing.tick(dt, idle());
timing.tick(dt, idle());
assert(timing.vy > 0);
let g = new Game(71);
for (let i = 0; i < 970; i++) g.tick(dt, idle());
assert.equal(g.rules.code, 1);
g.tick(dt, { ...idle(), jump: true });
assert(g.vy > 0);
g.tick(dt, { ...idle(), dash: true });
assert(g.ready > 0);
g.fail(true);
for (let i = 0; i < 61; i++) g.tick(dt, idle());
assert.equal(g.ground, 0);
assert.equal(g.deaths, 0);
g.load(1);
for (let i = 0; i < 120; i++) g.tick(dt, idle());
assert.equal(g.y, 10);
g.mutate();
for (let i = 0; i < 120; i++) g.tick(dt, idle());
assert.equal(g.y, 0);
g.load(3);
for (let i = 0; i < 302; i++) g.tick(dt, idle());
assert.equal(g.deaths, 1);
for (let d = 0; d <= 2; d++)
  for (let seed = 1; seed <= Number(process.argv[2] || 6); seed++) {
    let g = new Game(seed * 919, d),
      levels = new Set(),
      visits = 0,
      where = "";
    g.event = (k, s, n) => {
      if (k === "fail")
        where = [
          g.level,
          g.cp,
          g.z.toFixed(1),
          g.rules.label,
          g.y.toFixed(1),
        ].join("/");
      if (k === "finish") visits++;
      if (k === "chamber" || k === "check") {
        assert(g.pads[g.cp].checkpoint);
        for (let i = 1; i < g.pads.length; i++) {
          const a = g.pads[i - 1],
            b = g.pads[i];
          assert(Math.abs(a.home - b.home) < 2.21);
          assert(b.z - a.z - (a.len + b.len) / 2 < 3.01);
          assert(Math.abs(a.y - b.y) < 0.74);
        }
      }
    };
    for (let step = 0; step < 120 * 450 && g.mode !== "results"; step++) {
      levels.add(g.level);
      g.tick(dt, pilot(g));
    }
    console.log(d, seed, Math.round(g.time), g.deaths, visits, where);
    assert.equal(g.mode, "results");
    assert.equal(levels.size, 6);
    assert.equal(visits, 6);
    assert.equal(g.completed, 6);
  }
console.log("Campaign passed");
// The body should hold its launch heading under alternating lateral corrections.
// Movement input still has to change the trajectory during the jump.
for (const fps of [24, 30, 60, 120]) {
  const actor = new Robot();
  const simulation = new Game(1838);
  let heading = 0,
    changes = 0,
    maxKnee = 0,
    airborne = 0;
  for (let frame = 0; frame < fps * 1.25; frame++) {
    const jump = frame === Math.floor(fps * 0.22);
    const steer = Math.floor((frame * 8) / fps) % 2 ? 1 : -1;
    for (let sub = 0; sub < 120 / fps; sub++)
      simulation.tick(1 / 120, {
        ...idle(),
        jump: jump && sub === 0,
        x: simulation.ground < 0 ? steer : 0,
        z: 1,
      });
    actor.animate(simulation, frame / fps, 1 / fps);
    if (simulation.ground >= 0) heading = actor.root.rotation.y;
    else {
      airborne++;
      assert.equal(actor.root.rotation.y, heading);
      assert.equal(actor.root.rotation.z, 0);
      if (Math.abs(simulation.vx) > 1) changes++;
      maxKnee = Math.max(maxKnee, ...actor.knees.map((k) => k.rotation.x));
    }
  }
  assert(airborne > fps * 0.6 && changes > 0 && maxKnee > 0.9);
}
console.log(
  "Air steering, jump heading and knee animation passed at 24, 30, 60 and 120 FPS",
);
