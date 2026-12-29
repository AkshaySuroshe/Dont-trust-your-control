import * as T from "three";
import { Forge } from "./forge";
import { attach, ink, steel, gold, aqua, white, pink } from "./robot";
import { random } from "./rules";
export function board(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return { ctx: c.getContext("2d")!, tex };
}
export function floor(check: boolean) {
  const { ctx: c, tex } = board(768, 768);
  const roll = random(981);
  const edge = check ? "#61ffbd" : "#77dffc";
  c.fillStyle = "#101622";
  c.fillRect(0, 0, 768, 768);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++) {
      const x = 6 + i * 190,
        y = 6 + j * 253;
      c.fillStyle = roll() < 0.5 ? "#536681" : "#586c87";
      c.fillRect(x, y, 187, 250);
      c.fillStyle = "#9ab0bf";
      c.fillRect(x, y, 187, 2);
      c.fillStyle = "#1b273a";
      for (let a of [9, 177])
        for (let b of [9, 239]) c.fillRect(x + a, y + b, 5, 5);
      for (let a = 0; a < 9; a++) c.fillRect(x + 56 + a * 8, y + 227, 4, 11);
    }
  for (let i = 0; i < 58000; i++) {
    c.fillStyle = roll() > 0.5 ? "#daeaff1a" : "#02081229";
    c.fillRect(768 * roll(), 768 * roll(), 1 + roll() * 3, 1);
  }
  for (let x of [10, 696]) {
    c.fillStyle = "#1b2639";
    c.fillRect(x, 0, 62, 768);
    c.fillStyle = edge;
    c.fillRect(x + 26, 60, 8, 649);
    for (let y of [9, 620])
      for (let i = 0; i < 4; i++) {
        c.fillStyle = check ? "#32c996" : "#ffae28";
        c.beginPath();
        c.moveTo(x, y + i * 34);
        c.lineTo(x + 62, y + i * 34 + 19);
        c.lineTo(x + 62, y + i * 34 + 37);
        c.lineTo(x, y + i * 34 + 18);
        c.fill();
      }
  }
  for (let y of [0, 744]) {
    c.fillStyle = "#131f31";
    c.fillRect(75, y, 620, 24);
    c.fillStyle = edge;
    for (let x of [78, 563]) c.fillRect(x, y + 7, 124, 10);
  }
  c.translate(384, 384);
  if (check) {
    c.strokeStyle = edge;
    c.lineWidth = 6;
    for (let r of [147, 162]) {
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.stroke();
    }
  }
  c.strokeStyle = "#e1f7ff";
  c.lineWidth = 25;
  for (let i of [-1, 1]) {
    c.beginPath();
    c.moveTo(-85, i * 34 + 24);
    c.lineTo(0, i * 34 - 22);
    c.lineTo(85, i * 34 + 24);
    c.stroke();
  }
  c.fillStyle = "#d8eeff";
  c.textAlign = "center";
  c.font = "bold 23px monospace";
  c.fillText(check ? "// CHECKPOINT //" : "//  T–07  //", 0, 253);
  return new T.MeshStandardMaterial({
    map: tex,
    roughness: 0.57,
    metalness: 0.17,
  });
}
export const metal = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.51,
  metalness: 0.39,
});
export function forged(f: Forge) {
  return new T.Mesh(f.finish(), metal);
}
export function chassis() {
  const f = new Forge();
  f.box(ink, 0, -0.49, 0, 7.95, 0.91, 7.95);
  f.box(steel, 0, -1, 0, 7.38, 0.26, 7.38);
  f.drum(ink, 0, -1.32, 0, 2.31, 0.59, 3.42, 12);
  f.drum(aqua, 0, -1.62, 0, 2.05, 0.09, 2.05, 12);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2,
      x = Math.sin(a),
      z = Math.cos(a);
    f.box(steel, x * 4, -0.42, z * 4, 6, 0.51, 0.14, 0, a);
    f.box(aqua, x * 4.09, -0.41, z * 4.09, 4.9, 0.12, 0.06, 0, a);
    for (let k of [-1, 1]) {
      f.box(
        0x304462,
        x * 3.88 + z * k * 3.37,
        -0.58,
        z * 3.88 - x * k * 3.37,
        0.8,
        1.07,
        0.42,
        0,
        a,
      );
      f.box(
        gold,
        x * 4.11 + z * k * 3.37,
        -0.47,
        z * 4.11 - x * k * 3.37,
        0.46,
        0.39,
        0.09,
        0,
        a,
      );
    }
  }
  return forged(f);
}
export function rotor() {
  const f = new Forge();
  for (let i = 0; i < 25; i++) {
    let a = (i * Math.PI * 2) / 25,
      x = Math.cos(a),
      y = Math.sin(a);
    f.box(steel, x * 5.56, y * 5.56, 0, 1.13, 0.98, 1, 0, 0, a);
    f.box(
      i % 5 ? ink : gold,
      x * 5.61,
      y * 5.61,
      0.51,
      0.78,
      0.79,
      0.09,
      0,
      0,
      a,
    );
    f.box(0x32405a, x * 3, y * 3, 0, 3.92, 0.45, 0.3, 0, 0, a + 0.38);
    f.box(
      i % 5 ? 0x6594bd : aqua,
      x * 4.93,
      y * 4.93,
      0.53,
      0.19,
      1.09,
      0.09,
      0,
      0,
      a,
    );
  }
  f.drum(ink, 0, 0, 0, 1.99, 2, 1.34, 24, 1.57);
  f.drum(steel, 0, 0, 1, 1.25, 0.3, 0.95, 20, 1.57);
  f.ring(aqua, 0, 0, 1.16, 0.76, 0);
  return forged(f);
}
export const accents = [aqua, 0xa483ff, gold, pink, 0x76ffbb, 0xff3222];
export function section(l: number) {
  const f = new Forge(),
    c = accents[l];
  for (const s of [-1, 1]) {
    f.box(0x16213a, 20 * s, 6, 0, 1, 53, 24);
    for (let y of [-9, 11, 18]) {
      f.box(0x354962, 18 * s, y, 0, 4, 1, 24);
      f.box(c, 15.96 * s, y, 0, 0.12, 0.113, 23);
      for (let n = 0; n < 3; n++)
        f.strut(
          n ? 0x435b77 : gold,
          [s * 17, y - 1.1 - n * 0.92, -12],
          [s * 17, y - 1.1 - n * 0.92, 12],
          0.385,
        );
    }
    for (let j of [-10, -5, 0, 5, 10]) {
      f.box(0x263957, s * 19.3, 2, j, 0.45, 15, 4.85);
      for (let n = 0; n < 7; n++)
        f.box(0x101a2a, s * 18.99, 4 + n * 0.53, j, 0.31, 0.26, 3.8);
      f.box(0x92cfee, s * 18.98, -3, j, 0.31, 4, 0.18);
    }
    f.box(ink, 16 * s, 4, -10, 3.6, 43, 3.11);
    f.box(steel, 14.28 * s, 4, -10, 0.54, 39, 2.9);
    f.box(c, 13.96 * s, 4, -10, 0.16, 14, 0.29);
    for (let y of [-7, 7, 15]) {
      f.box(0x2f435c, s * 16, y, -10, 4.6, 1.58, 4.18);
      f.strut(steel, [s * 14, y, -10], [s * 17, y + 4, -6], 0.51);
      f.box(gold, s * 13.62, y, -10, 0.27, 0.59, 3.82);
    }
    f.strut(steel, [s * 14, 11, 10], [s * 7, 21, 10], 0.69);
    f.box(0x24344a, 0, 21, 10, 38, 2, 2);
    f.box(white, s * 7, 19.95, 10, 7, 0.16, 0.56);
  }
  f.box(0x192336, 0, 25, 0, 42, 1, 24);
  return forged(f);
}
export function reactor(l: number) {
  const o = new T.Group(),
    c = accents[l],
    f = new Forge();
  f.drum(c, 0, 0, 0, 0.73, 27, 0.73, 12);
  for (let i = 0; i < 9; i++) {
    let a = (i * 6.283) / 9;
    f.drum(steel, Math.sin(a) * 2.13, 0, Math.cos(a) * 2.13, 0.11, 27);
  }
  for (let y of [-11, -7, 7, 11]) {
    f.drum(ink, 0, y, 0, 2.75, 1.14, 2.75, 16);
    f.drum(c, 0, y, 0, 2.78, 0.16, 2.78, 16);
  }
  o.add(forged(f));
  attach(
    o,
    new T.Mesh(
      new T.CylinderGeometry(2, 2, 26, 24),
      new T.MeshPhongMaterial({
        color: c,
        shininess: 44,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      }),
    ),
  );
  return o;
}
export class Glitch {
  face = board(512, 272);
  material = new T.MeshBasicMaterial({ map: this.face.tex });
  tick = -1;
  draw(t: number, speak: boolean, mad: boolean) {
    if (this.tick === Math.floor(t * 15)) return;
    this.tick = Math.floor(t * 15);
    const c = this.face.ctx;
    c.fillStyle = "#0c0922";
    c.fillRect(0, 0, 512, 272);
    c.strokeStyle = c.fillStyle = mad ? "#ff553e" : "#d899ff";
    c.lineWidth = 6;
    c.strokeRect(6, 6, 500, 260);
    c.font = "bold 22px monospace";
    c.fillText("G.L.I.T.C.H", 16, 32);
    c.fillText("●", 473, 32);
    c.lineWidth = 21;
    c.lineCap = "round";
    for (let i of [-1, 1]) {
      const x = 256 + i * 98 + Math.sin(t) * 14;
      c.beginPath();
      c.moveTo(x - 30, 108 - i * 19);
      c.lineTo(x + 30, 108 + i * 19);
      c.stroke();
    }
    c.beginPath();
    c.moveTo(187, 171);
    c.quadraticCurveTo(256, 209 + Math.sin(t * 4) * 16, 325, 171);
    if (speak) c.quadraticCurveTo(256, 273 + Math.sin(t * 24) * 42, 187, 171);
    c.stroke();
    for (let i = 0; i < 272; i += 6) {
      c.fillStyle = "#35125438";
      c.fillRect(0, i, 512, 2);
    }
    this.face.tex.needsUpdate = true;
  }
}
export function sign(words: string, color: string, w: number, h: number) {
  const { ctx: c, tex } = board(512, 128);
  c.fillStyle = "#061322";
  c.fillRect(0, 0, 512, 128);
  c.fillStyle = c.strokeStyle = color;
  c.lineWidth = 8;
  c.strokeRect(4, 4, 504, 120);
  c.textAlign = "center";
  c.font = "900 76px monospace";
  c.fillText(words, 256, 92, 466);
  return new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: tex }),
  );
}
export function molten() {
  return new T.Mesh(
    new T.PlaneGeometry(82, 200),
    new T.ShaderMaterial({
      uniforms: { t: { value: 0 }, tone: { value: new T.Color(0xff460e) } },
      vertexShader:
        "varying vec2 v;void main(){v=uv*vec2(41.,100.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 v;uniform float t;uniform vec3 tone;
 float hash(vec2 p){return fract(sin(dot(p,vec2(74.31,89.2)))*4567.4);}
 float noise(vec2 p){vec2 a=floor(p),b=smoothstep(0.,1.,fract(p));return mix(mix(hash(a),hash(a+vec2(1.,0.)),b.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),b.x),b.y);}
 void main(){vec2 p=v+vec2(.2*t,0.);float n=noise(p+noise(p*2.-t*.25))+.35*noise(p*4.);float r=abs(n-.65);
 gl_FragColor=vec4(mix(vec3(.032,.015,.037),tone,.12+.74*exp(-8.*r))+vec3(1.,.38,.03)*exp(-57.*r),1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
}
