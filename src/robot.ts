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
  stride = 0;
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
      for (let child of [arm, leg]) {
        attach(child, new T.Mesh(joint, paint(steel)));
        b(child, ink, 0, -0.18, 0, 0.154, 0.34, 0.16, 0.05);
        b(
          child,
          child === arm ? color : white,
          0,
          -0.245,
          0,
          0.23,
          0.26,
          0.245,
          0.06,
        );
      }
      b(arm, ink, 0, -0.458, 0, 0.228, 0.222, 0.233, 0.063);
      b(arm, steel, -0.093 * s, -0.44, 0.106, 0.084, 0.1, 0.105, 0.03);
      const boot = attach(leg, new T.Group(), 0, -0.397, 0.02);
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
    const speed = menu ? 0 : Math.min(1, Math.hypot(g.vx, g.vz) / 7);
    const jump = !menu && g.ground === -1,
      fall = jump && g.vy * g.sign < -10,
      dash = !menu && g.dash > 0;
    const ouch = !menu && g.respawn > 0,
      shock = !menu && g.shock > 0;
    this.stride += dt * speed * 15;
    const walk = Math.sin(this.stride) * speed;
    const bounce = menu ? 0 : g.land * 0.9;
    this.root.position.set(pose.x, pose.y, -pose.z);
    this.root.rotation.set(
      0,
      menu ? -0.37 : Math.PI - pose.yaw,
      menu ? 0 : g.flip ? Math.PI : 0,
      "YXZ",
    );
    this.root.scale.setScalar(menu ? 1 : g.scale);
    this.hip.position.y =
      0.74 + Math.abs(walk) * 0.071 + Math.sin(t * 3.5) * 0.019 - bounce;
    this.hip.rotation.set(
      ouch ? g.respawn * 14 : dash ? 1.05 : speed * 0.17,
      0,
      ouch ? 0.6 : walk * 0.082,
    );
    this.head.rotation.set(
      menu ? 0.103 + 0.057 * Math.sin(t * 3) : shock ? -0.37 : -0.1,
      menu ? 0.19 * Math.sin(t * 1.56) : 0.07 * walk,
      menu ? 0.104 * Math.cos(t * 2) : shock ? 0.27 : 0,
    );
    this.limbs.forEach((m, i) => {
      const s = i < 2 ? -1 : 1,
        arm = i % 2 === 0;
      m.rotation.x = jump
        ? (arm ? -0.8 : 1) * s
        : dash
          ? 0.99
          : walk * s * (arm ? -0.91 : 1.03);
      m.rotation.z = arm
        ? s *
          (fall || shock
            ? 2.55 + Math.sin(t * 27) * 0.41
            : jump
              ? 1.4
              : 0.15 + Math.sin(t * 3.5) * 0.07)
        : s * 0.055;
      if (menu && i === 2) m.rotation.z = 2.46 + 0.33 * Math.sin(t * 6);
    });
    this.eyes.forEach((e, i) => {
      e.scale.y = ouch ? 0.11 : shock ? 1.32 : t % 3.4 < 0.117 ? 0.06 : 1;
      e.rotation.z = ouch ? (i ? -0.66 : 0.66) : 0;
    });
  }
}
