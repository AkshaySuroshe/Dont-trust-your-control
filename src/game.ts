import { Mutator, random, clamp, mapping, rules, names } from "./rules";
export type Input = { x: number; z: number; jump: boolean; dash: boolean };
export const idle = (): Input => ({ x: 0, z: 0, jump: false, dash: false });
export type Pad = {
  id: number;
  x: number;
  home: number;
  z: number;
  y: number;
  width: number;
  len: number;
  kind: string;
  phase: number;
  checkpoint: boolean;
  crack: number;
  coin: boolean;
  gone: boolean;
};
export const deaths = [
  "Excellent dive. Wrong sport.",
  "Gravity sends its regards.",
  "That counted as a landing. Legally.",
  "I saved the replay for training purposes.",
  "A brave choice of altitude.",
  "You're getting very good at restarting.",
];
export const success = [
  "Stop making my job difficult.",
  "That checkpoint was decorative!",
  "You must be reading the instructions.",
  "Fine. Keep your progress.",
];
export const ceiling = 10;
const lengths = [21, 23, 24, 24, 30, 26];
function generate(seed: number, l: number, d: number) {
  const roll = random(seed + 599 * l),
    pads: Pad[] = [];
  const prank = 6 + Math.floor(roll() * 3),
    switchPad = 11 + Math.floor(roll() * 2);
  let x = 0,
    z = 0,
    y = 0,
    last = lengths[l],
    side = roll() < 0.5 ? -1 : 1;
  for (let i = 0; i <= last; i++) {
    const checkpoint = i % 5 === 0 || i === last,
      prev = pads[i - 1];
    const len =
      i === 0 || i === last ? 10 : checkpoint ? 8.5 : 6.8 + roll() * 0.85;
    let type = "plain";
    if (!checkpoint) {
      if (l === 1 && i % 4 === 2) type = "electric";
      if (l === 2)
        type = ["plain", "crusher", "belt", "pendulum", "moving"][i % 5];
      if (l === 3 && i % 3 === 0) type = "electric";
      if (l === 4) type = i === 3 ? "tunnel" : i % 4 === 0 ? "moving" : "plain";
      if (l === 5)
        type = ["plain", "belt", "moving", "electric", "crusher"][i % 5];
      if (l === 0 && i === prank) type = "runaway";
      if (l === 0 && i === switchPad) type = "button";
      if (l === 0 && i === switchPad + 1) type = "pendulum";
      if (i === last - 2 && (l === 0 || l === 3)) type = "door";
    }
    if (i) {
      if (i % 3 === 0 || roll() < 0.32) side *= -1;
      x = clamp(x + side * (0.7 + roll() * 1.5), -6, 6);
      z = prev.z + (prev.len + len) / 2 + 1.85 + roll() * 0.8 + 0.17 * d;
      y = clamp(y + (roll() - 0.5) * (l === 1 ? 1.45 : 0.86), -0.5, 1.45);
    }
    pads.push({
      id: i,
      x,
      home: x,
      z,
      y,
      width: checkpoint ? 10.5 : 8.25 - 0.37 * d + roll(),
      len,
      kind: type,
      phase: roll() * Math.PI * 2,
      checkpoint,
      crack: -1,
      coin: i % 3 === 2 && !checkpoint,
      gone: false,
    });
  }
  return pads;
}
type Past = { x: number; z: number; y: number; yaw: number };
export class Game {
  seed: number;
  difficulty: number;
  level = 0;
  pads: Pad[] = [];
  rules!: Mutator;
  time = 0;
  clock = 0;
  respawn = 0;
  cp = 0;
  ground = 0;
  deaths = 0;
  coins = 0;
  survived = 0;
  completed = 0;
  x = 0;
  y = 0;
  z = 0;
  vx = 0;
  vy = 0;
  vz = 0;
  yaw = 0;
  scale = 1;
  coyote = 0;
  buffer = 0;
  dash = 0;
  ready = 0;
  land = 0;
  shock = 0;
  wall = -16;
  remaining = 0;
  protected = 0;
  history: Past[] = [];
  shadow?: Past;
  idx = 0;
  event = (type: string, words = "", n = 0) => {};
  mode: "play" | "fake" | "transition" | "ending" | "results" = "play";
  clean = true;
  lift = -1;
  wait = 0;
  flip = false;
  button = false;
  trick = false;
  roll: () => number;
  constructor(seed = Date.now() >>> 0, difficulty = 0) {
    this.seed = seed;
    this.difficulty = difficulty;
    this.roll = random(seed + 7);
    this.load(0);
  }
  get end() {
    return this.pads[this.pads.length - 1];
  }
  get sign() {
    return this.flip ? -1 : 1;
  }
  get chase() {
    return this.level === 5 || (this.level === 2 && this.cp >= 15);
  }
  get score() {
    return Math.max(
      0,
      Math.round(
        30000 -
          this.time * 46 -
          this.deaths * 230 +
          this.coins * 220 +
          this.survived * 140 +
          this.difficulty * 3000,
      ),
    );
  }
  get rank() {
    return this.score > 24700
      ? "System Breaker"
      : this.score > 19100
        ? "Glitch Master"
        : this.score > 11000
          ? "Reality Survivor"
          : "Lab Rat";
  }
  surface(p: Pad) {
    return this.flip ? ceiling - p.y : p.y;
  }
  load(l: number) {
    this.level = l;
    this.pads = generate(this.seed, l, this.difficulty);
    this.cp = 0;
    this.clock = 0;
    this.mode = "play";
    this.button = this.trick = false;
    this.seen = -1;
    this.rules = new Mutator(l, this.difficulty, random(this.seed + l * 111));
    this.rules.next(true);
    this.flip = false;
    this.apply();
    this.reset();
    if (this.rules.has(3)) {
      this.flip = true;
      this.lift = 0;
      this.ground = -1;
    }
    this.event("chamber", names[l], l);
  }
  reset() {
    let p = this.pads[this.cp];
    this.lift = -1;
    this.x = p.home;
    this.z = p.z;
    this.y = this.surface(p);
    this.ground = p.id;
    this.vx =
      this.vy =
      this.vz =
      this.buffer =
      this.dash =
      this.ready =
      this.coyote =
      this.idx =
      this.yaw =
        0;
    this.shadow = undefined;
    this.history.length = 0;
    this.respawn = 0;
    this.protected = 1.2;
    this.wall = this.z - 16;
    this.remaining =
      Math.ceil((this.end.z - this.z) / (4.1 + this.difficulty * 0.35)) + 7;
    for (let a of this.pads) {
      a.gone = false;
      a.crack = -1;
    }
  }
  fail(manual = false) {
    if (this.respawn || this.mode !== "play") return;
    if (!manual) this.deaths++;
    this.clean = false;
    this.respawn = 0.42;
    this.shock = 0.35;
    this.event(
      "fail",
      manual
        ? "Rewinding your bad decisions."
        : deaths[Math.floor(this.roll() * deaths.length)],
    );
  }
  apply() {
    const r = this.rules;
    this.clean = true;
    this.scale = r.has(4) ? 1.54 : r.has(5) ? 0.5 : 1;
    this.history.length = 0;
    this.idx = 0;
    this.shadow = undefined;
    for (let p of this.pads) {
      p.crack = -1;
      p.gone = false;
    }
    this.shock = 0.28;
  }
  mutate() {
    if (this.clean && this.rules.code) this.survived++;
    this.rules.next();
    this.apply();
    if (this.flip !== this.rules.has(3)) {
      this.lift = this.ground;
      this.vx = this.vz = this.dash = 0;
      this.flip = !this.flip;
      this.ground = -1;
      this.vy = 0;
      this.protected = 1.05;
    }
    this.event("rule", rules[this.rules.code][2], this.rules.code);
  }
  hazard(p: Pad) {
    const t = this.clock * (1 + this.difficulty * 0.13) + p.phase;
    const side = Math.sin(p.phase) > 0 ? 1 : -1;
    return {
      side,
      x: p.x + side * 2,
      crusher: clamp(1.35 + Math.sin(t * 2.38) * 2.2, 0, 3.4),
      swing: Math.sin(t * 2.4) * 0.99,
      belt: side * 2.2,
      hot: Math.sin(t * 2.8) > 0.12,
    };
  }
  tick(dt: number, input: Input) {
    if (this.mode === "results") return;
    if (this.mode !== "play") {
      this.wait -= dt;
      if (this.mode === "ending" && this.wait < 2.7 && !this.trick) {
        this.trick = true;
        this.event("speak", "Unfortunately, that was only the tutorial.");
      }
      if (this.wait <= 0) {
        if (this.mode === "ending") this.mode = "results";
        else this.load(this.level + 1);
      }
      return;
    }
    this.time += dt;
    this.clock += dt;
    this.shock = Math.max(0, this.shock - dt);
    this.land = Math.max(0, this.land - dt);
    if (this.respawn > 0) {
      this.respawn -= dt;
      if (this.respawn <= 0) this.reset();
      return;
    }
    const r = this.rules;
    r.until -= dt;
    if (r.until <= 0 && this.ground >= 0) this.mutate();
    this.protected = Math.max(0, this.protected - dt);
    if (this.chase) {
      this.wall +=
        dt * (this.level === 5 ? 4.35 : 3.25) * (1 + 0.095 * this.difficulty);
      this.wall = Math.max(this.wall, this.z - 22);
      if (this.level === 5) this.remaining -= dt;
      if (this.z < this.wall || this.remaining <= 0) return this.fail();
    }
    if (this.lift >= 0) {
      const pad = this.pads[this.lift];
      this.vy -= dt * this.sign * 30;
      this.y += dt * this.vy;
      if ((this.y - this.surface(pad)) * this.sign <= 0) {
        this.y = this.surface(pad);
        this.vy = 0;
        this.ground = this.lift;
        this.lift = -1;
        this.land = 0.16;
        this.event("land");
      }
      return;
    }
    for (let a of this.pads) {
      if (a.kind === "door" && !this.trick && this.z > a.z - 10) {
        this.trick = true;
        this.event("trick", "The exit has other plans.");
      }
      if (a.kind === "runaway" && this.z > a.z - 12)
        this.eventOnce(a, "Catch the floor!");
      const prev = a.x;
      const moving = !a.checkpoint && (a.kind === "moving" || r.has(8));
      let offset = moving ? 1.52 * Math.sin(this.clock * 1.36 + a.phase) : 0;
      if (a.kind === "runaway" && this.z > a.z - 12)
        offset = Math.sign(Math.cos(a.phase)) * 1.85;
      a.x += clamp(a.home + offset - a.x, -dt * 3, dt * 3);
      if (this.ground === a.id) this.x += a.x - prev;
      if (a.crack >= 0) {
        a.crack += dt;
        if (a.crack > 1.45) a.gone = true;
      }
      if (this.level === 5 && a.z + a.len / 2 < this.wall) {
        a.gone = true;
        if (a.crack < 0) a.crack = 1.45;
      }
    }
    const oldGround = this.ground,
      p = this.pads[oldGround];
    if (p) this.coyote = 0.126;
    else this.coyote -= dt;
    this.buffer = input.jump ? 0.158 : this.buffer - dt;
    if (this.coyote > 0 && this.buffer > 0) {
      this.vy = (r.has(7) ? 14.7 : 10.6) * this.sign;
      this.coyote = this.buffer = 0;
      this.ground = -1;
      this.event("jump");
    }
    let { x, z } = mapping(r.active, input.x, input.z),
      mag = Math.hypot(x, z);
    if (mag > 1) {
      x /= mag;
      z /= mag;
    }
    if (mag > 0.01) this.yaw = Math.atan2(x, z);
    this.dash -= dt;
    this.ready = Math.max(0, this.ready - dt);
    if (input.dash && !this.ready) {
      this.ready = 1.16;
      this.dash = 0.16;
      this.vx = Math.sin(this.yaw) * 17;
      this.vz = Math.cos(this.yaw) * 17;
      this.event("dash");
    }
    if (this.dash <= 0) {
      const a = p ? (r.has(6) ? (mag ? 16 : 6) : r.has(4) ? 42 : 69) : 39;
      this.vx += clamp(x * 7.65 - this.vx, -a * dt, a * dt);
      this.vz += clamp(z * 7.65 - this.vz, -a * dt, a * dt);
    }
    let oldY = this.y,
      oldZ = this.z;
    this.x = clamp(
      this.x + dt * (this.vx + (p?.kind === "belt" ? this.hazard(p).belt : 0)),
      -14,
      14,
    );
    this.z = clamp(this.z + dt * this.vz, -4.7, this.end.z + 2.7);
    this.vy -= this.sign * dt * 25.2;
    this.y += this.vy * dt;
    this.ground = -1;
    for (let a of this.pads) {
      if (
        a.gone ||
        Math.abs(this.z - a.z) > a.len / 2 + 0.12 * this.scale ||
        Math.abs(this.x - a.x) > a.width / 2 + 0.12 * this.scale
      )
        continue;
      let surf = this.surface(a);
      if (
        this.sign * this.vy <= 0 &&
        (oldY - surf) * this.sign >= -0.04 &&
        (this.y - surf) * this.sign <= 0
      ) {
        this.ground = a.id;
        this.y = surf;
        this.vy = 0;
        if (oldGround < 0) {
          this.land = 0.16;
          this.event("land");
        }
        if (a.checkpoint && a.id > this.cp && a !== this.end) {
          this.cp = a.id;
          this.event(
            "check",
            success[Math.floor(this.roll() * success.length)],
          );
        }
        if (!a.checkpoint && r.has(10) && a.crack < 0) a.crack = 0;
      }
      const dy = (this.y - surf) * this.sign,
        dz = this.z - a.z,
        dx = this.x - a.x;
      if (dy < -0.2 || dy > 4.7) continue;
      if (
        a.coin &&
        Math.abs(dx - 2.35) < 1.04 &&
        Math.abs(dz) < 1.1 &&
        dy < 2.2
      ) {
        this.coins++;
        a.coin = false;
        this.event("coin", "That chip was my lunch.");
      }

      if (a.kind === "button" && Math.abs(dz) < 1.3 && !this.button) {
        this.button = true;
        this.event("trick", "You pressed the very optional hammer button.");
      }
      if (
        a.kind === "tunnel" &&
        Math.abs(dx) < 1.7 &&
        Math.abs(dz) < 0.65 &&
        this.scale > 0.65 &&
        dy < 3.5
      ) {
        this.z = a.z + (oldZ < a.z ? -0.66 : 0.66);
        this.vz = 0;
      }
      if (this.protected <= 0 && Math.abs(dz) < 0.86) {
        const h = this.hazard(a);
        if (
          a.kind === "crusher" &&
          Math.abs(this.x - h.x) < 1.68 &&
          dy + 1.64 * this.scale > h.crusher
        )
          return this.fail();
        if (
          a.kind === "electric" &&
          h.hot &&
          Math.abs(this.x - h.x) < 1.73 &&
          dy < 0.75
        )
          return this.fail();
        if (
          a.kind === "pendulum" &&
          (this.level !== 0 || this.button) &&
          Math.abs(dx - Math.sin(h.swing) * 3.85) < 1.18 &&
          Math.abs(dy + 0.86 - (4.6 - Math.cos(h.swing) * 3.85)) < 1.42
        )
          return this.fail();
      }
    }
    if (this.y < -3.8 || this.y > 13.8) return this.fail();
    if (r.has(9)) {
      const lag = 300;
      let old = this.history[this.idx];
      if (old) {
        this.shadow = { ...old };
        if (
          this.protected <= 0 &&
          Math.hypot(this.x - old.x, this.y - old.y, this.z - old.z) < 0.91
        )
          return this.fail();
      } else old = this.history[this.idx] = { x: 0, z: 0, y: 0, yaw: 0 };
      Object.assign(old, { x: this.x, y: this.y, z: this.z, yaw: this.yaw });
      this.idx = (this.idx + 1) % lag;
    }
    if (
      this.ground === this.end.id &&
      this.z >= this.end.z - 0.32 &&
      Math.abs(this.x - this.end.x) < 3.1
    ) {
      this.completed = this.level + 1;
      if (this.clean && r.code) this.survived++;
      this.trick = false;
      this.mode =
        this.level === 5 ? "ending" : this.level === 3 ? "fake" : "transition";
      this.wait = this.level === 5 ? 5.1 : this.level === 3 ? 2.4 : 1.36;
      this.event(
        "finish",
        this.level === 5
          ? "Congratulations! You have successfully escaped."
          : this.level === 3
            ? "Freedom! Just kidding."
            : "One more room. Probably.",
      );
    }
  }
  seen = -1;
  eventOnce(a: Pad, text: string) {
    if (this.seen !== a.id) {
      this.seen = a.id;
      this.event("trick", text);
    }
  }
}
