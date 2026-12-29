import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
export class Forge {
  parts: T.BufferGeometry[] = [];
  add(
    g: T.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
    a = 0,
    b = 0,
    d = 0,
  ) {
    if (g.index) g = g.toNonIndexed();
    g.deleteAttribute("uv");
    g.computeVertexNormals();
    g.rotateX(a).rotateZ(d).rotateY(b).translate(x, y, z);
    const rgb = new T.Color(c),
      colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    this.parts.push(g);
  }
  strut(c: number, start: number[], end: number[], r: number, tip = r, n = 6) {
    const a = new T.Vector3(...start),
      b = new T.Vector3(...end),
      dir = b.clone().sub(a),
      center = a.clone().lerp(b, 0.5);
    this.add(
      new T.CylinderGeometry(tip, r, dir.length(), n).applyQuaternion(
        new T.Quaternion().setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          dir.normalize(),
        ),
      ),
      c,
      center.x,
      center.y,
      center.z,
    );
  }
  box(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    a = 0,
    b = 0,
    d = 0,
  ) {
    this.add(new T.BoxGeometry(w, h, l), c, x, y, z, a, b, d);
  }
  drum(
    c: number,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    top = r,
    n = 8,
    a = 0,
    b = 0,
    d = 0,
  ) {
    this.add(new T.CylinderGeometry(top, r, h, n), c, x, y, z, a, b, d);
  }
  rock(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    d = 0,
  ) {
    this.add(new T.DodecahedronGeometry().scale(w, h, l), c, x, y, z, 0, 0, d);
  }
  ring(c: number, x: number, y: number, z: number, r: number, a = 1.57, d = 0) {
    this.add(new T.TorusGeometry(r, 0.045, 4, 32), c, x, y, z, a, 0, d);
  }
  finish() {
    let g = mergeGeometries(this.parts);
    this.parts = [];
    return g;
  }
}
export const dark = 0x182334,
  steel = 0x536980,
  white = 0xbac9cd,
  cyan = 0x65ffff,
  orange = 0xff6328;
