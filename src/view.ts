import * as T from "three";
import { Game, Pad } from "./game";
import { clamp, random } from "./rules";
import { Robot, attach, paint } from "./robot";
import { Grade } from "./grade";
import {
  Glitch,
  rotor,
  section,
  reactor,
  molten,
  accents,
  board,
  sign,
} from "./art";
import { Tile, wall } from "./course";
const look = new T.Vector3(),
  obj = new T.Object3D();
function shade() {
  const { ctx, tex } = board(96, 96),
    r = ctx.createRadialGradient(48, 48, 3, 48, 48, 47);
  r.addColorStop(0, "rgba(0,0,12,.86)");
  r.addColorStop(1, "rgba(0,0,12,0)");
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, 96, 96);
  let m = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  return m;
}
const themes = [0x284268, 0x564a89, 0x714438, 0x332357, 0x206071, 0x751827];
const words = ["JUMP", "GRAVITY", "FOUNDRY", "REPLAY", "RESIZE", "RUN!"];
export class View {
  gl = new T.WebGLRenderer({
    canvas: document.querySelector("canvas")!,
    antialias: true,
    powerPreference: "high-performance",
  });
  scene = new T.Scene();
  cam = new T.PerspectiveCamera(60, 1, 0.065, 123);
  grade = new Grade();
  rear = new T.PerspectiveCamera(56, 1.9, 0.09, 52);
  rearTarget = new T.WebGLRenderTarget(408, 216);
  monitor = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({
      map: this.rearTarget.texture,
      depthTest: false,
      depthWrite: false,
    }),
  );
  ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  rearTick = 0;
  bot = new Robot();
  ghost = new Robot(true);
  face = new Glitch();
  ground = molten();
  modules = Array.from({ length: 6 }, (_, i) => [
    section(i),
    reactor(i),
    sign(words[i], "#e3faff", 7, 1.8),
  ]);
  ring = rotor();
  tv = new T.Mesh(new T.PlaneGeometry(8.2, 4.35), this.face.material);
  panels: T.Group[] = [];
  tiles = [[] as Tile[], [] as Tile[]];
  shadow = shade();
  light = new T.DirectionalLight(0xffe0bc, 2.24);
  rim = new T.DirectionalLight(0x76ecff, 2.82);
  amb = new T.HemisphereLight(0xdeefff, 0xb58cdd, 1.65);
  fire = new T.PointLight(0xff2806, 0, 18);
  sparks = new T.InstancedMesh(new T.BoxGeometry(), paint(0xffb942, true), 420);
  seeds = Array.from({ length: 420 }, random(500));
  particles = Array.from({ length: 175 }, () => ({
    x: 0,
    y: 0,
    z: 0,
    a: 0,
    b: 0,
    c: 0,
    life: 0,
  }));
  at = 0;
  last?: Pad;
  quality = 2;
  adaptive = 1;
  shake = true;
  orbit = 0;
  pitch = 0;
  turn = 0;
  tilt = 1;
  follow = 0;
  trackX = 0;
  trackY = 0;
  lastZ = -100;
  lastBlast = -1;
  constructor() {
    const s = this.scene;
    s.add(
      this.ground,
      this.bot.root,
      this.ghost.root,
      this.light,
      this.rim,
      this.amb,
      this.shadow,
      this.sparks,
      this.fire,
      wall,
    );
    this.sparks.frustumCulled = false;
    this.sparks.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.light.position.set(5, 10, 6);
    this.rim.position.set(-5, 3, -8);
    this.ground.rotation.x = -Math.PI / 2;
    this.resize();
  }
  resize() {
    const w = innerWidth,
      h = innerHeight;
    this.gl.setPixelRatio(
      Math.min(devicePixelRatio, 1.35, [1024, 1472, 1920][this.quality] / w) *
        this.adaptive,
    );
    this.gl.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
  }
  build(g: Game) {
    this.last = g.end;
    const l = g.level,
      s = this.scene;
    s.background = new T.Color(themes[l]);
    s.fog = new T.FogExp2(themes[l], 0.028);
    this.rim.color.set(accents[l]);
    this.ground.material.uniforms.tone.value.set(
      [0xff5819, 0x7845ff, 0xff340c, 0xb215ff, 0x159ddd, 0xff2103][l],
    );
    for (let i = 0; i < 2; i++) {
      for (const a of this.tiles[i]) a.root.visible = false;
      if (i && l !== 1) continue;
      for (const p of g.pads) {
        let a = this.tiles[i][p.id];
        if (!a) {
          a = this.tiles[i][p.id] = new Tile();
          s.add(a.root);
        }
        a.setup(p, p === g.end);
      }
    }
    s.remove(...this.panels);
    this.panels = [];
    let roll = random(g.seed + l);
    for (let i = -1; i <= Math.ceil(g.end.z / 24) + 1; i++) {
      const z = -i * 24,
        chunk = attach(s, new T.Group(), 0, 0, z);
      this.panels.push(chunk);
      const [shell, column, label] = this.modules[l];
      chunk.add(shell.clone());
      let side = roll() > 0.5 ? -1 : 1;
      let fan = attach(chunk, this.ring.clone(), side * 14.88, 3, 0);
      fan.rotation.y = -side * 1.47;
      attach(chunk, column.clone(), -side * 15, 3, 1);
      if (i % 2 === 0) {
        const tv = attach(
          chunk,
          this.tv.clone(),
          i ? side * 10 : 8,
          6,
          i ? 0 : -6,
        );
        tv.rotation.y = i ? -side * 0.63 : -0.41;
      } else
        attach(chunk, label.clone(), -side * 11, 6, 0).rotation.y = side * 0.66;
    }
    this.lastZ = -100;
    this.pitch = this.orbit = 0;
  }
  burst(x: number, y: number, z: number, count: number, energy: number) {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.at++ % this.particles.length],
        r = () => Math.random() - 0.5;
      Object.assign(p, {
        x,
        y,
        z,
        a: r() * energy,
        b: Math.random() * energy * 0.69,
        c: r() * energy,
        life: 0.26 + Math.random() * 0.49,
      });
    }
  }
  effect(g: Game, type: string) {
    if (
      ["land", "jump", "dash", "check", "fail", "rule", "coin"].includes(type)
    )
      this.burst(
        g.x,
        g.y + 0.3 * g.sign,
        -g.z,
        type === "fail" ? 52 : 15,
        type === "fail" ? 13 : 4,
      );
  }
  effects(g: Game, t: number, dt: number) {
    if (g.level === 5 && Math.floor(g.clock * 1.75) !== this.lastBlast) {
      this.lastBlast = Math.floor(g.clock * 1.75);
      this.fire.position.set(this.lastBlast % 2 ? -10 : 10, 2, -g.z - 7);
      this.fire.intensity = 415;
      this.burst(this.fire.position.x, 1, -g.z - 8, 51, 14);
    }
    if (g.level === 5 && Math.random() < 0.49)
      this.burst((Math.random() - 0.5) * 16, 1, -g.wall - 3, 4, 10);
    this.fire.intensity *= Math.exp(-dt * 6);
    let n = 0;
    const put = (
      x: number,
      y: number,
      z: number,
      size: number,
      len: number,
    ) => {
      obj.position.set(x, y, z);
      obj.scale.set(size, len, size);
      obj.updateMatrix();
      this.sparks.setMatrixAt(n++, obj.matrix);
    };
    for (let i = 1; i < (this.quality ? 230 : 85); i++) {
      const r = this.seeds[i],
        x = r * 32 - 16,
        z = ((this.seeds[i + 16] * 55 + t * 0.63 + g.z) % 55) + 1 - g.z - 45;
      put(
        x,
        ((this.seeds[i + 25] * 16 + t * (r + 1)) % 16) - 7,
        z,
        0.019,
        0.038 + r * 0.081,
      );
    }
    for (const p of this.particles)
      if (p.life > 0) {
        p.life -= dt;
        p.x += dt * p.a;
        p.y += dt * p.b;
        p.b -= dt * 14;
        p.z += dt * p.c;
        put(p.x, p.y, p.z, 0.083, 0.18);
      }
    this.sparks.count = n;
    this.sparks.instanceMatrix.needsUpdate = true;
  }
  camera(g: Game, t: number, dt: number, menu: boolean) {
    const c = this.cam;
    if (menu) {
      c.fov = 44;
      c.position.set(-0.25, 1.35, 3.34 + 0.08 * Math.cos(t));
      c.lookAt(-0.3 - 0.44 * c.aspect, 1, 0);
      c.updateProjectionMatrix();
      this.lastZ = -100;
      return;
    }
    const snap = Math.abs(this.lastZ - g.z) > 4;
    this.lastZ = g.z;
    const ease = (rate: number) => (snap ? 1 : 1 - Math.exp(-rate * dt));
    this.tilt += (g.sign - this.tilt) * ease(6);
    // A two-stage follow filters small steering taps and eases through touchdown.
    this.trackX += (g.x - this.trackX) * ease(12);
    if (g.lift >= 0) {
      // Keep the camera midway between both floors as the player's up axis changes.
      this.tilt = Math.cos(this.bot.root.rotation.z);
      this.trackY = this.follow = g.y;
    } else {
      this.trackY += (clamp(g.y, -2.8, 12.8) - this.trackY) * ease(9);
      this.follow += (this.trackY - this.follow) * ease(9);
    }
    const centerX = this.trackX * 0.8 + g.x * 0.2;
    this.turn += ((g.rules.has(11) ? 0.73 : 0) - this.turn) * ease(3.2);
    this.orbit *= Math.exp(-dt * 1.81);
    const orbit = clamp(this.turn + this.orbit, -1.04, 1.04);
    const dist = 6.2 + g.scale * 0.79;
    const shake = this.shake ? g.shock * 0.21 + (g.level === 5 ? 0.027 : 0) : 0;
    const focus = this.follow + this.tilt * 1.42;
    const back = dist;
    // Fade occluding machinery after passing its collision plane.
    for (const p of g.pads)
      if (["tunnel", "pendulum", "crusher"].includes(p.kind)) {
        this.tiles[0][p.id].stuff.visible = g.z <= p.z + 0.83 || g.z > p.z + 9;
      }
    const x = clamp(centerX + Math.sin(orbit) * back, -12.5, 12.5);
    let cy = focus + this.tilt * (3.52 + this.pitch);
    if (g.level === 1) cy = clamp(cy, 2.45, 7.55);
    c.position.set(
      x + Math.cos(t * 91) * shake,
      Math.max(1.68, cy) + Math.sin(t * 70) * shake,
      -g.z + Math.cos(orbit) * back,
    );
    look.set(centerX, focus, -g.z - 2.3);
    c.lookAt(look);
    c.rotateZ(this.turn * 0.14 + Math.sin(this.tilt * Math.PI) * 0.18);
    c.fov = 60 + (g.dash > 0 ? g.dash * 38 : 0);
    c.updateProjectionMatrix();
  }
  mirror(g: Game) {
    const gl = this.gl;
    if (++this.rearTick % 2 === 1) {
      const c = this.rear;
      c.position.set(g.x, Math.max(4, g.y + 3.1), -g.z + 0.18);
      const past = g.shadow;
      const x = past?.x ?? 0;
      c.lookAt(
        x,
        (past?.y ?? g.y) + 1,
        -g.z + Math.max(4, g.z - (past?.z ?? g.wall)),
      );
      wall.visible = g.chase;
      this.bot.root.visible = false;
      gl.setRenderTarget(this.rearTarget);
      gl.render(this.scene, c);
      gl.setRenderTarget(null);
      this.bot.root.visible = true;
    }
    const w = gl.domElement.width,
      h = gl.domElement.height;
    gl.autoClear = false;
    gl.setViewport(w * 0.825, h * 0.61, w * 0.154, (w * 0.154) / 1.9);
    gl.render(this.monitor, this.ortho);
    gl.setViewport(0, 0, w, h);
    gl.autoClear = true;
  }
  draw(g: Game, t: number, dt: number, menu: boolean, talk: boolean) {
    if (this.last !== g.end) this.build(g);
    this.face.draw(t, talk, g.level === 5);
    this.ground.position.set(0, -10, -g.z - 19);
    this.ground.material.uniforms.t.value = t;
    this.amb.intensity = g.level === 5 ? 1.4 + 0.42 * Math.sin(t * 10) : 1.65;
    for (const p of this.panels) {
      p.visible = p.position.z + g.z < 25 && p.position.z + g.z > -85;
      if (p.visible)
        p.children[1].rotation.z = t * (g.level === 2 ? 1.65 : 0.55);
    }
    for (const p of g.pads) {
      this.tiles[0][p.id].draw(p, g, false, t);
      if (g.level === 1) this.tiles[1][p.id].draw(p, g, true, t);
    }
    wall.visible = g.chase && g.z - g.wall > 10;
    wall.position.set(0, 2, -g.wall + 2.9);
    wall.children.forEach((m) => (m.rotation.z = t * 2.64));
    this.bot.animate(g, t, dt, menu);
    this.ghost.root.visible = !!g.shadow;
    if (g.shadow) this.ghost.animate(g, t, dt, false, true);
    this.shadow.visible = false;
    for (let p of g.pads)
      if (
        !p.gone &&
        Math.abs(p.x - g.x) < p.width / 2 &&
        Math.abs(p.z - g.z) < p.len / 2
      ) {
        this.shadow.visible = true;
        this.shadow.position.set(g.x, g.surface(p) + g.sign * 0.033, -g.z);
        this.shadow.rotation.x = (-g.sign * Math.PI) / 2;
        this.shadow.scale.setScalar(
          g.scale / (1 + Math.abs(g.y - g.surface(p)) * 0.19),
        );
        break;
      }
    this.camera(g, t, dt, menu);
    this.effects(g, t, dt);
    if (this.quality === 2) this.grade.render(this.gl, this.scene, this.cam, 2);
    else this.gl.render(this.scene, this.cam);
    if (!menu && (g.chase || g.rules.has(9))) this.mirror(g);
  }
}
