export const names = [
  "Tutorial Trap",
  "Gravity Laboratory",
  "Mechanical Madness",
  "Your Worst Enemy",
  "Reality Breakdown",
  "The Great Escape",
];
export const levels = ["Normal", "Chaos", "Nightmare"];
export const rules = [
  [
    "Factory settings",
    "WASD to move. Space to jump. Shift to dash.",
    "Your controls passed inspection. I did the inspection.",
  ],
  [
    "Reverse",
    "W and S swap directions",
    "Your keyboard is facing the wrong way.",
  ],
  [
    "Sideways",
    "Movement rotated clockwise",
    "I moved forward to the right. It fits better.",
  ],
  [
    "Gravity failure",
    "Run along the ceiling",
    "The floor requested some personal space.",
  ],
  [
    "Giant",
    "Larger body and heavier steering",
    "I found the zoom button on your skeleton.",
  ],
  [
    "Tiny",
    "Slip through the low tunnel",
    "Travel size. No batteries included.",
  ],
  [
    "Ice",
    "Brake early on slippery surfaces",
    "Friction has a subscription fee.",
  ],
  ["Jump overload", "Supercharged jumps", "Please wave to the satellites."],
  [
    "Living platforms",
    "Watch the drifting pads",
    "I gave the floor free will.",
  ],
  [
    "Evil shadow",
    "Keep away from your violet replay",
    "Meet the previous you. Still making mistakes.",
  ],
  [
    "Floor collapse",
    "Leave cracked pads before they fall",
    "I rented these platforms by the second.",
  ],
  [
    "Camera betrayal",
    "Camera swings. Follow the key guide.",
    "A fresh perspective on failure.",
  ],
  ["Double trouble", "Two active rules", "One disaster felt a little lonely."],
];
export const pairs = [
  [1, 7],
  [2, 8],
  [4, 7],
  [5, 6],
  [6, 10],
  [7, 9],
  [8, 10],
  [1, 11],
  [2, 9],
  [4, 8],
  [5, 10],
];
export function mapping(active: number[], x: number, z: number) {
  if (active.includes(1)) z = -z;
  if (active.includes(2)) return { x: z, z: -x };
  return { x, z };
}
export const clamp = (x: number, a: number, b: number) =>
  Math.max(a, Math.min(b, x));
export function random(seed: number) {
  let n = seed >>> 0;
  return () => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
export class Mutator {
  active = [0];
  until = 8;
  index = 0;
  constructor(
    public level: number,
    public difficulty: number,
    public roll: () => number,
  ) {}
  has(k: number) {
    return this.active.includes(k);
  }
  get code() {
    return this.active.length === 2 ? 12 : this.active[0];
  }
  get label() {
    return this.active.map((i) => rules[i][0]).join(" + ");
  }
  next(initial = false) {
    const { level: l, difficulty: d, roll } = this;
    let forced = [
      [0, 1, 7, 2],
      [3, 11, 3],
      [8, 2, 6],
      [9, 11, 9],
      [5, 4, 6, 10, 12],
      [10, 12, 8, 12],
    ][l][this.index++];
    const pool = [
      [1, 2, 7],
      [3, 7, 11],
      [8, 6, 2],
      [9, 2, 11],
      [4, 5, 6, 10, 12],
      [1, 2, 6, 7, 8, 9, 10, 11, 12],
    ][l];
    if (
      !initial &&
      ((l === 0 && this.index > 2) ||
        (l === 1 && this.index === 2) ||
        (l === 2 && this.index >= 2) ||
        (l === 3 && this.index === 2) ||
        (l === 5 && this.index === 3)) &&
      roll() < 0.56
    )
      forced = pool[Math.floor(roll() * pool.length)];
    let key = forced ?? pool[Math.floor(roll() * pool.length)];
    if (!initial && d === 2 && l >= 2 && this.index % 2 === 0) key = 12;
    if (key === this.code) key = pool.find((n) => n !== key) ?? 7;
    if (initial && l === 0) key = 0;
    let combos = pairs.filter((pair) => !pair.some((k) => this.has(k)));
    this.active =
      key === 12 ? combos[Math.floor(roll() * combos.length)] : [key];
    this.until =
      key === 0
        ? 8
        : l === 5
          ? 8 - d
          : l === 4
            ? 10
            : Math.max(10, 13 + roll() * 4 - 2 * d);
  }
}
