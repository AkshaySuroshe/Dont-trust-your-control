import { Game, idle } from "./src/game";
import { clamp } from "./src/rules";
// Play with the same movement inputs available to a user.
export function pilot(g: Game) {
  const k = idle(),
    p = g.pads[g.ground],
    r = g.rules;
  if (g.mode !== "play" || g.lift >= 0 || g.respawn) return k;
  const near = g.pads.find((a) => a.z + a.len * 0.5 - 0.3 > g.z) ?? g.end;
  let goal = near;
  if (p && p !== g.end && p.z + p.len * 0.5 - g.z < 1.31) k.jump = true;
  if (p && p !== g.end && g.z > p.z + 1.13) goal = g.pads[p.id + 1];
  let target = goal.x;
  if (goal.kind === "electric" || goal.kind === "crusher")
    target -= g.hazard(goal).side * 1.4;
  if (goal.kind === "pendulum" && (!p || g.z < goal.z + 0.83)) {
    let eta = clamp((goal.z - g.z) / 7.65, 0, 1.5);
    const swing = Math.sin(
      2.4 * ((g.clock + eta) * (1 + g.difficulty * 0.13) + goal.phase),
    );
    target -= (swing < 0 ? -1 : 1) * 2.15;
  }
  if (goal.kind === "tunnel" && g.scale > 0.65) target += 2.8;
  const x =
    Math.abs(g.x - target + g.vx * 0.092) < 0.25
      ? 0
      : Math.sign(target - g.x - g.vx * 0.092);
  const z = g.z > g.end.z + 0.5 ? 0 : 1;
  k.x = r.has(2) ? -z : x;
  k.z = r.has(2) ? x : r.has(1) ? -z : z;
  return k;
}
