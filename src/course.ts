import * as T from "three";
import { Game, Pad, ceiling } from "./game";
import { clamp } from "./rules";
import {
  box,
  attach,
  ink,
  gold,
  steel,
  aqua,
  white,
  paint,
  pink,
} from "./robot";
import { sign, floor, chassis, forged, rotor } from "./art";
import { Forge } from "./forge";
const red = 0xff3022,
  green = 0x48ffba;
const plane = new T.PlaneGeometry(8, 8),
  deck = chassis(),
  skins = [floor(false), floor(true)];
const portalSign = sign("EXIT  ›", "#6cffe8", 4.8, 1.14);
const token = new T.Mesh(new T.OctahedronGeometry(0.42), paint(0xffcc34, true));
const wheel = rotor();
const portal = new T.Group();
for (let s of [-1, 1]) {
  box(portal, ink, s * 3.58, 2.74, 0, 0.92, 5.5, 1.19, 0.108);
  box(portal, green, s * 3.12, 2.7, 0.56, 0.18, 5.4, 0.17, 0, true);
  for (let i = 0; i < 4; i++)
    box(portal, steel, s * 3.68, i * 1.32 + 0.54, 0.62, 0.86, 1, 0.15);
}
box(portal, steel, 0, 5.6, 0, 8.2, 0.93, 1.28, 0.13);
attach(portal, portalSign, 0, 5.72, 0.73);
const film = new T.Mesh(
  new T.PlaneGeometry(6.23, 5.43),
  new T.MeshBasicMaterial({ color: green, transparent: true, opacity: 0.44 }),
);
attach(portal, film, 0, 2.71, 0);
for (let s of [-1, 1]) {
  const panel = box(portal, ink, 1.54 * s, 2.67, 0.18, 3.11, 5.35, 0.44);
  panel.name = "panel" + s;
  for (let i = 0; i < 5; i++)
    box(panel, steel, 0, i - 2, 0.26, 2.92, 0.9, 0.14);
  box(panel, green, -s * 1.4, 0, 0.37, 0.1, 5, 0.14, 0, true);
}
const legs = new T.Group();
for (let s of [-1, 1]) {
  const leg = box(legs, steel, 2.65 * s, -0.88, 0, 0.45, 1.74, 0.42);
  box(leg, gold, 0, -0.7, 0.2, 1.25, 0.46, 1.3, 0.16);
}
function mechanism(p: Pad) {
  const o = new T.Group(),
    b = box,
    k = p.kind,
    side = Math.sin(p.phase) > 0 ? 1 : -1;
  if (k === "electric") {
    const v = b(o, red, side * 2, 0.047, 0, 3.48, 0.09, 1.7, 0, true);
    for (let s of [-1, 1]) b(v, ink, s * 1.7, 0.35, 0, 0.18, 0.7, 1.7);
    for (let i = 0; i < 8; i++)
      b(
        v,
        white,
        (i - 3.5) * 0.41,
        0.43,
        0,
        0.5,
        0.06,
        0.08,
        0,
        true,
      ).rotation.z = i % 2 ? 0.45 : -0.45;
  } else if (k === "pendulum") {
    const arm = attach(o, new T.Group(), 0, 4.6, 0);
    b(arm, steel, 0, -1.89, 0, 0.24, 3.85, 0.22);
    b(arm, gold, 0, -3.85, 0, 2.08, 1.86, 1.68, 0.21);
    for (let i of [-1, 0, 1])
      b(
        arm,
        ink,
        i * 0.55,
        -3.85,
        0.85,
        0.25,
        1.72,
        0.06,
        0,
        false,
      ).rotation.z = 0.24;
    b(o, ink, 0, 5.11, 0, 1.13, 1.12, 1.25);
    b(o, steel, 0, 8.6, 0, 0.51, 6, 0.41);
  } else if (k === "crusher") {
    const block = b(o, gold, side * 2, 3, 0, 3.38, 2.52, 1.73, 0.13);
    for (let i = -2; i < 3; i++)
      b(block, ink, i * 0.58, 0, 0.88, 0.25, 2.23, 0.08).rotation.z = -0.27;
    b(block, red, 0, -1.24, 0, 3.38, 0.12, 1.76, 0, true);
    b(block, steel, 0, 4, 0, 1.23, 6, 1.22);
    b(o, ink, side * 2, 7, 0, 2.77, 3, 2.31);
    b(o, gold, side * 2, 0.018, 0, 3.38, 0.03, 1.73);
  } else if (k === "belt") {
    for (let i = 0; i < 11; i++)
      b(o, i % 3 ? ink : gold, 0, 0.04, 0, 0.55, 0.08, 5.85);
  } else if (k === "button") b(o, red, 0, 0.1, 0, 2, 0.2, 1.93, 0.1, true);
  else if (k === "tunnel") {
    b(o, steel, 0, 2.26, 0, 3.46, 2.42, 1.32, 0.13);
    for (let s of [-1, 1]) {
      b(o, ink, s * 1.46, 2.32, 0.64, 0.34, 1.96, 0.18);
      b(o, aqua, s * 1.46, 2.32, 0.744, 0.063, 1.48, 0.035, 0, true);
    }
    for (let i = 0; i < 3; i++)
      for (let s of [-1, 1])
        b(
          o,
          white,
          s * 0.4,
          2.91 - i * 0.52,
          0.69,
          0.98,
          0.132,
          0.1,
          0,
          true,
        ).rotation.z = s * 0.47;
    b(o, gold, 0, 1.09, 0.7, 3.46, 0.16, 0.11, 0, true);
  } else if (k === "door") {
    o.add(portal.clone(), legs.clone());
  }
  return o;
}
const f = new Forge();
for (let i = 0; i < 13; i++) {
  f.box(ink, (i - 6) * 1.96, 0, 0, 1.92, 24, 3);
  for (let j of [-1, 1])
    f.box(red, (i - 6) * 1.96, j * 2, -1.55, 1.76, 0.29, 0.1);
}
export const wall = forged(f);
for (let i = -1; i <= 1; i++)
  attach(wall, wheel.clone(), i * 10, 0, -2).rotation.y = Math.PI;
const crack = new T.Group();
for (let i = -2; i <= 2; i++) {
  box(crack, red, i * 1.46, 0.058, 0, 0.11, 0.014, 7.38, 0, true).rotation.y =
    i % 2 ? 0.16 : -0.16;
}
export class Tile {
  root = new T.Group();
  base = attach(this.root, new T.Group());
  top = attach(this.base, new T.Mesh(plane, skins[0]));
  lines = attach(this.base, crack.clone());
  item = attach(this.root, token.clone());
  stuff = new T.Group();
  constructor() {
    this.top.rotation.x = -Math.PI / 2;
    this.top.position.y = 0.012;
    this.base.add(deck.clone());
  }
  setup(p: Pad, last: boolean) {
    this.base.scale.set(p.width / 8, 1, p.len / 8);
    this.top.material = skins[+p.checkpoint];
    this.root.remove(this.stuff);
    this.stuff = last ? portal.clone() : mechanism(p);
    this.root.add(this.stuff);
  }
  draw(p: Pad, g: Game, mirror: boolean, t: number) {
    const o = this.root,
      crushed =
        g.level === 5 ? clamp((g.wall - p.len / 2 - p.z) * 1.21, 0, 13) : 0,
      drop = crushed + (p.gone ? Math.max(0, p.crack - 1.45) * 10 : 0);
    o.visible =
      p.z > g.z - (g.chase ? 35 : 14) &&
      p.z < g.z + 85 &&
      drop < 11 &&
      (!p.gone || p.crack > 0) &&
      (!mirror || g.level === 1);
    if (!o.visible) return;
    const v = this.stuff.children,
      h = g.hazard(p);
    const sign = mirror ? -1 : 1;
    const warn = p.crack >= 0 && p.crack < 1.45;
    o.position.set(
      p.x + (warn ? 0.042 * Math.sin(t * 51) : 0),
      mirror ? ceiling - p.y + drop : p.y - drop,
      -p.z,
    );
    o.scale.y = sign;
    o.rotation.z = crushed * 0.133 * (p.id % 2 ? 1 : -1);
    this.lines.visible = warn;
    this.lines.scale.x = Math.min(1, Math.max(0.1, p.crack / 0.95));
    this.item.visible = p.coin && g.flip === mirror;
    this.item.position.set(2.35, 1 + 0.2 * Math.sin(t * 4), 0);
    this.item.rotation.y = t * 3;
    const k = p.kind;
    if (k === "electric") {
      const pad = v[0] as T.Mesh;
      pad.material = paint(h.hot ? red : ink, true);
      pad.children.forEach((m, i) => {
        if (i > 1) m.visible = h.hot;
      });
    }
    if (k === "crusher") v[0].position.y = h.crusher + 1.26;
    if (k === "pendulum")
      v[0].rotation.z = g.level === 0 && !g.button ? 1.53 : h.swing;
    if (k === "belt")
      v.forEach(
        (m, i) =>
          (m.position.x = (((((i + t * h.belt) % 11) + 11) % 11) - 5) * 0.68),
      );
    if (k === "button") v[0].scale.y = g.button ? 0.17 : 1;
    if (k === "door") {
      const a = clamp((g.z - p.z + 10) / 10, 0, 1);
      this.stuff.position.set(
        a * (g.end.x - p.x),
        a * (1.9 + 0.17 * Math.sin(t * 24)),
        -a * (g.end.z - p.z),
      );
      this.stuff.visible = a < 1;
      v[1].children.forEach(
        (leg, i) => (leg.rotation.x = (i ? 1 : -1) * Math.sin(t * 18) * a),
      );
    }
    if (p === g.end)
      for (let s of [-1, 1]) {
        const panel = this.stuff.getObjectByName("panel" + s)!;
        panel.visible = mirror === g.flip;
        panel.position.x =
          s * (1.54 + clamp((g.z - p.z + 13) / 9, 0, 1) * 3.16);
      }
  }
}
