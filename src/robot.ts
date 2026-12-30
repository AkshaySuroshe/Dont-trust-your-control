import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Game } from "./game";
import { clamp } from "./rules";
export const steel = 0x435774,
  ink = 0x111b30,
  white = 0xe9f2f9,
  gold = 0xff7e09,
  aqua = 0x47ffff,
  pink = 0xc976ff;
const paints = new Map<number, T.Material>(),
  shapes = new Map<string, T.BufferGeometry>();
export function paint(c: number, glow = false) {
  const key = c + (glow ? 0x1000000 : 0);
  if (!paints.has(key))
    paints.set(
      key,
      glow
        ? new T.MeshBasicMaterial({ color: c })
        : new T.MeshStandardMaterial({
            color: c,
            roughness: 0.32,
            metalness: 0.27,
          }),
    );
  return paints.get(key)!;
}
export function attach<TObj extends T.Object3D>(
  root: T.Object3D,
  m: TObj,
  x = 0,
  y = 0,
  z = 0,
) {
  root.add(m);
  m.position.set(x, y, z);
  return m;
}
export function box(
  root: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0,
  light = false,
) {
  const k = [w, h, d, r].join(",");
  if (!shapes.has(k))
    shapes.set(
      k,
      r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
    );
  return attach(root, new T.Mesh(shapes.get(k), paint(c, light)), x, y, z);
}
const joint = new T.SphereGeometry(0.105, 12, 8);
export class Robot {
  root = new T.Group();
  hip = attach(this.root, new T.Group());
  head = attach(this.hip, new T.Group(), 0, 0.59, 0);
  limbs: T.Group[] = [];
  eyes: T.Mesh[] = [];
  boots: T.Group[] = [];
  knees: T.Group[] = [];
  stride = 0;
  facing = 0;
  private lastLevel = -1;
  private previousZ = -100;
  private onAir = false;
  private lead = 1;
  private flight = 0;
  private impact = 0;
  private pace = 0;
  private lean = 0;
  private lastX = 0;
  private lastY = 0;
  private drift = 0;
  constructor(ghost = false) {
    const color = ghost ? pink : gold,
      cool = ghost ? 0xff3166 : aqua;
    const b = box,
      h = this.head,
      f = this.hip;
    b(f, ink, 0, 0.04, 0, 0.6, 0.57, 0.46, 0.13);
    b(f, white, 0, 0.077, 0, 0.66, 0.38, 0.51, 0.11);
    b(f, color, 0, 0.14, 0.211, 0.48, 0.25, 0.12, 0.06);
    b(f, ink, 0, 0.1, -0.26, 0.43, 0.47, 0.22, 0.07);
    for (let i = 0; i < 3; i++)
      b(f, cool, 0, 0.19 - i * 0.096, -0.374, 0.265, 0.046, 0.018, 0.01, true);
    b(h, color, 0, 0.06, 0, 1.05, 0.79, 0.86, 0.22);
    b(h, white, 0, 0.048, 0.1, 1.07, 0.74, 0.75, 0.211);
    b(h, 0x09122a, 0, 0.053, 0.3, 0.983, 0.62, 0.45, 0.18);
    b(h, ink, 0, 0.06, -0.427, 0.57, 0.26, 0.074, 0.034);
    for (let i = -2; i <= 2; i++)
      b(
        h,
        i === 0 ? cool : steel,
        i * 0.087,
        0.056,
        -0.47,
        0.04,
        0.14,
        0.01,
        0.004,
        true,
      );
    b(h, white, 0, 0.455, -0.099, 0.136, 0.014, 0.41);
    const a = attach(h, new T.Group(), 0.302, 0.402, -0.14);
    a.rotation.z = -0.31;
    b(a, steel, 0, 0.109, 0, 0.044, 0.23, 0.044);
    b(a, cool, 0, 0.25, 0, 0.117, 0.117, 0.117, 0.055, true);
    for (let s of [-1, 1]) {
      b(h, ink, 0.53 * s, 0, 0, 0.103, 0.384, 0.34, 0.052);
      b(h, color, 0.565 * s, 0, 0, 0.09, 0.31, 0.276, 0.045);
      b(h, cool, 0.614 * s, 0, 0, 0.014, 0.164, 0.049, 0, true);
      this.eyes.push(
        b(h, cool, 0.2 * s, 0.053, 0.531, 0.116, 0.25, 0.04, 0.02, true),
      );
      const arm = attach(f, new T.Group(), s * 0.405, 0.19, 0);
      const leg = attach(f, new T.Group(), s * 0.177, -0.22, 0);
      this.limbs.push(arm, leg);
      for (const limb of [arm, leg])
        attach(limb, new T.Mesh(joint, paint(steel)));
      b(arm, ink, 0, -0.18, 0, 0.154, 0.34, 0.16, 0.05);
      b(arm, color, 0, -0.245, 0, 0.23, 0.26, 0.245, 0.06);
      b(leg, ink, 0, -0.102, 0, 0.161, 0.207, 0.165, 0.038);
      const knee = attach(leg, new T.Group(), 0, -0.197, 0);
      this.knees.push(knee);
      attach(knee, new T.Mesh(joint, paint(steel)));
      b(knee, white, 0, -0.065, 0.009, 0.226, 0.21, 0.233, 0.056);
      b(arm, ink, 0, -0.458, 0, 0.228, 0.222, 0.233, 0.063);
      b(arm, steel, -0.093 * s, -0.44, 0.106, 0.084, 0.1, 0.105, 0.03);
      const boot = attach(knee, new T.Group(), 0, -0.2, 0.02);
      this.boots.push(boot);
      b(boot, color, 0, 0, 0.028, 0.283, 0.216, 0.419, 0.073);
      b(boot, ink, 0, -0.086, 0.03, 0.288, 0.07, 0.43, 0.032);
      b(boot, cool, 0, 0.019, -0.183, 0.143, 0.058, 0.02, 0.008, true);
    }
    if (ghost) {
      const mat = new T.MeshBasicMaterial({
        color: pink,
        transparent: true,
        opacity: 0.52,
      });
      this.root.traverse((o) => {
        if (o instanceof T.Mesh && o.material !== paint(cool, true))
          o.material = mat;
      });
    }
  }
  animate(g: Game, t: number, dt: number, menu = false, ghost = false) {
    const pose = ghost ? g.shadow! : g;
    const snap =
      menu ||
      this.lastLevel !== g.level ||
      Math.abs(pose.z - this.previousZ) > 4;
    const smooth = (rate: number) => (snap ? 1 : 1 - Math.exp(-rate * dt));
    const mix = T.MathUtils.lerp;
    const vx = ghost ? (pose.x - this.lastX) / Math.max(0.001, dt) : g.vx;
    const vz = ghost ? (pose.z - this.previousZ) / Math.max(0.001, dt) : g.vz;
    const vy = ghost
      ? (pose.y - this.lastY) / Math.max(0.001, dt)
      : g.vy * g.sign;
    const lift = !menu && g.lift >= 0;
    const jump = !menu && (ghost ? Math.abs(vy) > 0.15 : g.ground < 0);
    const speed = menu ? 0 : Math.min(1, Math.hypot(vx, vz) / 7.65);
    const ouch = !menu && g.respawn > 0,
      shock = !menu && g.shock > 0;
    if (snap) {
      this.stride = this.facing = this.drift = this.flight = this.impact = 0;
      this.onAir = false;
    }
    // Use the takeoff heading for the full arc. Input still steers the physics and dash.
    if (!jump && !ouch && speed > 0.1) {
      this.drift = mix(this.drift, vx, smooth(8));
      const target = Math.atan2(this.drift * (vz > 2 ? 0.38 : 1), vz);
      const delta = target - this.facing;
      const shortest = Math.atan2(Math.sin(delta), Math.cos(delta));
      this.facing += clamp(shortest * smooth(11), -dt * 6, dt * 6);
    }
    if (jump && !this.onAir) this.lead = Math.sin(this.stride) > 0 ? 1 : -1;
    if (!jump && this.onAir) {
      this.impact = 0.21;
      this.stride = this.lead > 0 ? Math.PI * 0.45 : Math.PI * 1.45;
    }
    this.onAir = jump;
    this.lastLevel = menu ? -1 : g.level;
    this.previousZ = pose.z;
    this.lastX = pose.x;
    this.lastY = pose.y;
    this.pace = mix(this.pace, speed, smooth(14));
    this.lean = mix(this.lean, !menu && g.dash > 0 ? 1 : 0, smooth(16));
    this.flight = clamp(this.flight + dt * (jump ? 6.9 : -7.2), 0, 1);
    const air = T.MathUtils.smoothstep(this.flight, 0, 1);
    this.impact = Math.max(0, this.impact - dt);
    const squash = Math.sin((Math.PI * this.impact) / 0.21) ** 2 * (1 - air);
    const ascent = jump ? T.MathUtils.smoothstep(vy, -9, 9) : 0;
    const tuck = jump ? 1 - T.MathUtils.smoothstep(Math.abs(vy), 0, 11) : 0;
    if (!jump) this.stride += dt * this.pace * 14;
    const swing = Math.sin(this.stride) * this.pace;
    const run = swing * (1 - air);
    // Roll about the torso only while travelling to a mirrored gravity pad.
    let roll = g.flip ? Math.PI : 0;
    if (lift) {
      const y = g.pads[g.lift].y;
      roll =
        Math.PI *
        T.MathUtils.smoothstep((pose.y - y) / (10 - 2 * y), 0.06, 0.94);
    }
    this.root.position.set(pose.x, pose.y, -pose.z);
    this.root.rotation.set(
      0,
      menu ? -0.37 : Math.PI - this.facing,
      menu ? 0 : roll,
      "YXZ",
    );
    this.root.scale.setScalar(menu ? 1 : g.scale);
    this.hip.position.y =
      0.74 +
      0.049 * run * run +
      0.012 * Math.sin(t * 3.5) * (1 - this.pace) -
      0.072 * squash;
    const forward =
      mix(0.124 * this.pace, 0.055 + 0.106 * ascent, air) +
      0.18 * squash +
      0.33 * this.lean;
    this.hip.rotation.set(forward, 0, ouch ? 0.38 : run * 0.035);
    this.head.rotation.set(
      menu
        ? 0.103 + 0.057 * Math.sin(t * 3)
        : -0.72 * forward + (shock ? -0.095 : 0),
      menu ? 0.19 * Math.sin(t * 1.56) : 0.034 * run,
      menu ? 0.104 * Math.cos(t * 2) : shock ? 0.084 : 0,
    );
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      const arm = this.limbs[i * 2],
        leg = this.limbs[i * 2 + 1];
      const front = side === this.lead;
      const wave = swing * side;
      const strideKnee =
        0.64 * Math.max(0, -Math.cos(this.stride) * side) * this.pace;
      const bend =
        mix(
          strideKnee,
          front ? 0.42 + 0.72 * tuck + 0.26 * ascent : 0.52 + 0.62 * ascent,
          air,
        ) +
        1.18 * squash;
      const thigh =
        mix(
          -0.72 * wave,
          front ? -0.14 - 0.48 * ascent - 0.36 * tuck : 0.12 + 0.49 * ascent,
          air,
        ) -
        0.47 * bend;
      leg.rotation.set(thigh - forward, 0, side * (0.05 + 0.066 * air));
      this.knees[i].rotation.x = bend;
      this.boots[i].rotation.x =
        -(thigh + bend) +
        air * (front ? 0.04 : 0.29) +
        0.095 * wave * (1 - air);
      const reach = (front ? 0.57 : -0.68) * (0.46 + ascent * 0.54);
      arm.rotation.x = mix(0.65 * wave, reach, air) + this.lean * 0.55;
      arm.rotation.z =
        side *
        (0.155 +
          0.036 * Math.sin(t * 3.5) +
          air * (0.24 + 0.34 * (1 - ascent)) +
          0.21 * squash);
      if (menu && i === 1) arm.rotation.z = 2.46 + 0.33 * Math.sin(t * 6);
    }
    this.eyes.forEach((e, i) => {
      e.scale.y = ouch ? 0.11 : shock ? 1.32 : t % 3.4 < 0.117 ? 0.06 : 1;
      e.rotation.z = ouch ? (i ? -0.66 : 0.66) : 0;
    });
  }
}
