import "@fontsource/barlow-condensed/latin-800.css";
import "@fontsource/barlow-condensed/latin-800-italic.css";
import "@fontsource/rajdhani/latin-600.css";
import "./style.css";
import { Game, idle } from "./game";
import { levels, names, rules, mapping, clamp } from "./rules";
import { View } from "./view";
import { Sound } from "./audio";
const find = (s: string) => document.querySelector(s) as HTMLElement;
const main = find("main"),
  hud = find("aside"),
  audio = new Sound();
const read = (k: string, d = 0) => {
  try {
    return Number(localStorage.getItem("dtc-" + k) ?? d);
  } catch {
    return d;
  }
};
const save = (k: string, n: number) => {
  try {
    localStorage.setItem("dtc-" + k, String(n));
  } catch {}
};
const view = new View();
let g = new Game(7031),
  screen = "menu",
  difficulty = read("difficulty"),
  vol = read("volume", 0.65),
  time = 0,
  stamp = 0,
  caption = "",
  announcement = "",
  flash = 0;
let last = performance.now(),
  acc = 0,
  perfTime = 0,
  frames = 0;
view.quality = read("quality", 2);
view.shake = !!read("shake", 1);
view.resize();
const keys = new Set<string>();
let input = idle();
const num = (n: number) => String(Math.floor(n)).padStart(2, "0");
const clock = (t: number) => num(t / 60) + ":" + num(t % 60);
const best = () => read("best" + difficulty);
const header =
  '<div class="brand"><i></i> AXIOM <span>/</span> BEHAVIORAL LABS</div>';
const options = () =>
  `<button id="difficulty">Difficulty <b>‹　${levels[difficulty]}　›</b></button><div class="pair"><button id="guide">How to play</button><button id="settings">Settings</button></div>`;
const controls =
  '<p>Reach the green exit in all six chambers. Jump near the edge. Green pads save your progress. Gold chips boost your score.</p><div class="help"><b>W A S D</b>Move along track<b>Mouse</b>Look around<b>Space</b>Jump<b>Shift</b>Dash in facing direction<b>R</b>Return to checkpoint<b>Esc</b>Pause or resume</div><p>Watch the key guide when the rules change. Arrows point along the track, even when the camera swings.</p>';
function show(page: string) {
  screen = page;
  keys.clear();
  input = idle();
  acc = 0;
  if (page !== "play" && document.pointerLockElement)
    document.exitPointerLock();
  main.className = page;
  hud.hidden = !["play", "pause"].includes(page);
  if (page === "play") {
    main.innerHTML = "";
    main.hidden = true;
    return;
  }
  main.hidden = false;
  if (page === "menu") {
    main.innerHTML = `${header}<section class="hero"><div class="mark">●　EXPERIMENT 07　 /　 LIVE</div><h1>DON’T TRUST<br>YOUR<br><em>CONTROLS</em></h1><h3>THE GAME IS NOT ON YOUR SIDE.</h3><div class="stack"><button class="primary" id="play">Play <b>▶</b></button>${options()}</div></section><footer><span>SUBJECT　/　07</span>　 ${best() ? "BEST　" + best() : "6 CHAMBERS　 •　 12 MUTATIONS"}</footer>`;
    return;
  }
  let title = "",
    inside = "";
  if (page === "pause") {
    title = "Paused";
    inside =
      '<button class="primary" id="resume">Resume</button><button id="settings">Settings</button><button id="restart">Restart run</button><button id="menu">Main menu</button>';
  }
  if (page === "guide") {
    title = "How to play";
    inside =
      controls +
      '<button class="primary" id="play">Play</button><button id="back">Back</button>';
  }
  if (page === "settings") {
    title = "Settings";
    inside = `<label>Volume <input type="range" id="volume" min="0" max="100" value="${Math.round(vol * 100)}"></label><button id="quality">Graphics <b>${["Low", "Medium", "High"][view.quality]}</b></button><button id="shake">Camera shake <b>${view.shake ? "On" : "Reduced"}</b></button><button class="primary" id="back">Back</button>`;
  }
  if (page === "results") {
    const record = best();
    if (g.score > record) save("best" + difficulty, g.score);
    title = g.rank;
    inside = `<div class="score">${g.score.toLocaleString()} <small>${g.score > record ? "NEW PERSONAL BEST" : "BEST " + record}</small></div><div class="help"><b>${levels[difficulty]}</b>${clock(g.time)}.${num((g.time * 100) % 100)}<b>${g.completed} / 6</b>Chambers cleared<b>${g.deaths}</b>Deaths<b>${g.survived}</b>Mutations survived<b>${g.coins}</b>Chips recovered</div><button class="primary" id="play">Play again</button><button id="menu">Main menu</button><small>RUN　${g.seed}</small>`;
  }
  main.innerHTML = `<section class="dialog">${header}<h2>${title}</h2>${inside}</section>`;
}
let inRun = false;
function speak(s: string, duration = 3.15) {
  caption = s;
  stamp = time + duration;
  audio.play("talk");
}
function event(k: string, words = "", n = 0) {
  audio.play(k, n);
  view.effect(g, k);
  if (k === "rule" || k === "chamber") {
    const code = g.rules.code;
    announcement = (code === 12 ? "Double trouble • " : "") + g.rules.label;
    flash = time + 1.53;
    const el = find(".pulse");
    el.className = "pulse fx" + code;
    el.style.setProperty("--hue", String((code * 47 + 144) % 360));
    el.getAnimations().forEach((a) => {
      a.currentTime = 0;
    });
    if (k === "chamber")
      words =
        g.level === 5
          ? "Run! I forgot to turn off the compactor."
          : rules[code][2];
  }
  if (k === "rule" && g.rules.code === 12)
    words = g.rules.label + ". This is very scientific.";
  if (k === "finish" && g.mode === "fake")
    words = "You win. No further testing required.";
  if (words) speak(words, k === "finish" ? 2.27 : 3.23);
}
function start() {
  inRun = true;
  g = new Game(Date.now() >>> 0, difficulty);
  g.event = event;
  hud.innerHTML = `<div class="pulse"></div><div class="stats"><div class="room"></div><div class="mutation"></div><div class="numbers"></div><button id="pause" aria-label="Pause">Ⅱ</button></div><div class="alert"></div><div class="rear"></div><div class="announce"></div><div class="keys"></div><div class="sub"></div><div class="coach"></div><div class="interlude"></div>`;
  show("play");
  event("chamber", names[0], 0);
  flash = 0;
}
function pause() {
  if (screen === "play" && g.mode === "play") {
    show("pause");
    audio.volume(0);
  } else if (screen === "pause") {
    show("play");
    audio.volume(vol);
  }
}
function menu() {
  inRun = false;
  g = new Game(7031);
  show("menu");
}
document.addEventListener("click", (e) => {
  const id = (e.target as HTMLElement).closest("button")?.id;
  if (!id) return;
  audio.start(vol);
  if (id === "difficulty") {
    difficulty = (difficulty + 1) % 3;
    save("difficulty", difficulty);
    show("menu");
    audio.play("coin");
  }
  if (id === "play" || id === "restart") start();
  if (id === "resume" || id === "pause") pause();
  if (id === "settings" || id === "guide") show(id);
  if (id === "back") show(inRun ? "pause" : "menu");
  if (id === "quality") {
    view.quality = (view.quality + 1) % 3;
    save("quality", view.quality);
    view.adaptive = 1;
    view.resize();
    show("settings");
  }
  if (id === "shake") {
    view.shake = !view.shake;
    save("shake", +view.shake);
    show("settings");
  }
  if (id === "menu") menu();
});
document.addEventListener("input", (e) => {
  const target = e.target as HTMLInputElement;
  if (target.id === "volume") {
    vol = +target.value / 100;
    save("volume", vol);
    audio.volume(vol);
    audio.play("foot");
  }
});
addEventListener("keydown", (e) => {
  if (e.repeat) return;
  if (e.code === "Escape") {
    if (["guide", "settings"].includes(screen)) show(inRun ? "pause" : "menu");
    else pause();
  }
  if (screen !== "play" || e.ctrlKey || e.metaKey || e.altKey) return;
  e.preventDefault();
  keys.add(e.code);
  if (e.code === "KeyR") g.fail(true);
  if (e.code === "Space") input.jump = true;
  if (e.code.startsWith("Shift")) input.dash = true;
});
addEventListener("keyup", (e) => keys.delete(e.code));
addEventListener("blur", () => {
  if (screen === "play") pause();
  keys.clear();
});
addEventListener("resize", () => view.resize());
addEventListener("mousemove", (e) => {
  if (screen !== "play") return;
  view.orbit = clamp(view.orbit - e.movementX * 0.003, -1, 1);
  view.pitch = clamp(view.pitch + e.movementY * 0.006, -1.96, 2.01);
});
find("canvas").onclick = () => {
  if (screen === "play")
    document
      .querySelector("canvas")!
      .requestPointerLock?.()
      ?.catch(() => {});
};
const html = (id: string, v: string) => {
  const o = find("." + id);
  if (o.innerHTML !== v) o.innerHTML = v;
};
function status() {
  const r = g.rules,
    active = r.active,
    l = g.level,
    remaining = Math.max(0, r.until);
  html(
    "room",
    `<small>CHAMBER 0${l + 1} / 06</small>${names[l]}<i style="width:${clamp((g.z / g.end.z) * 100, 0, 100).toFixed(1)}%"></i>`,
  );
  html(
    "mutation",
    `<small>${r.code === 12 ? "DOUBLE TROUBLE" : "RULE"}　 /　 NEXT IN ${remaining.toFixed(1)}s</small>${r.label}`,
  );
  html(
    "numbers",
    `<small>TIME　　 DEATHS　 CHIPS</small>${clock(g.time)}　 ×${num(g.deaths)}　 <b>◆${num(g.coins)}</b>`,
  );
  find(".mutation").classList.toggle("danger", remaining < 2.5);
  let row = "";
  for (const [i, k] of ["W", "A", "S", "D"].entries()) {
    const dir = mapping(active, [0, -1, 0, 1][i], [1, 0, -1, 0][i]);
    row +=
      '<span class="' +
      (keys.has("Key" + k) ? "on" : "") +
      '">' +
      k +
      " " +
      (dir.x ? (dir.x > 0 ? "→" : "←") : dir.z > 0 ? "↑" : "↓") +
      "</span>";
  }
  html(
    "keys",
    row +
      "<small>SPACE　JUMP　　 SHIFT　" +
      (g.ready > 0 ? g.ready.toFixed(1) + "s" : "DASH") +
      "</small>",
  );
  html("sub", time < stamp ? "<strong>▰ GLITCH</strong> " + caption : "");
  html(
    "alert",
    g.chase
      ? (l === 5 ? "ESCAPE　" + Math.ceil(g.remaining) + "s　 /　 " : "") +
          "WALL　" +
          Math.max(0, g.z - g.wall).toFixed(0) +
          " m"
      : r.has(9)
        ? "SHADOW　 /　 2.5s DELAY"
        : "",
  );
  html("rear", g.chase || r.has(9) ? "REAR VIEW　 /　 LIVE" : "");
  html(
    "announce",
    g.respawn ? "REASSEMBLING…" : time < flash ? announcement : "",
  );
  html(
    "coach",
    l === 0 && g.clock < 8
      ? "WASD to move　 •　 Jump near the edge　 •　 Dash in midair"
      : l === 0 && g.z < 28
        ? "Reach the green exit　 /　 R resets to checkpoint"
        : active.map((i) => rules[i][1]).join("　•　"),
  );
  html(
    "interlude",
    g.mode === "play"
      ? ""
      : g.mode === "fake"
        ? '<h2 class="fake">YOU WIN!</h2>'
        : g.mode === "ending"
          ? "<h2>ESCAPED</h2>"
          : "<h2>" + names[l + 1] + "</h2>",
  );
}
function loop(now: number) {
  const elapsed = (now - last) / 1000,
    dt = Math.min(0.09, elapsed);
  last = now;
  if (screen === "play" || !inRun) time += dt;
  if (screen === "play") {
    input.x = +keys.has("KeyD") - +keys.has("KeyA");
    input.z = +keys.has("KeyW") - +keys.has("KeyS");
    acc += dt;
    while (acc >= 1 / 120) {
      g.tick(1 / 120, input);
      input.jump = input.dash = false;
      acc -= 1 / 120;
    }
    status();
    audio.update(g.level, g.ground >= 0 && Math.hypot(g.vx, g.vz) > 2);
    if (g.mode === "results") show("results");
  }
  if (screen === "play" || !inRun || screen === "settings") {
    view.draw(g, time, dt, !inRun, stamp > time);
    if (elapsed < 0.2) {
      perfTime += elapsed;
      frames++;
    }
    if (perfTime > 2) {
      const fps = frames / perfTime;
      const next = clamp(
        view.adaptive + (fps < 46 ? -0.1 : fps > 58 ? 0.04 : 0),
        0.65,
        1,
      );
      if (next !== view.adaptive) {
        view.adaptive = next;
        view.resize();
      }
      frames = perfTime = 0;
    }
  }
  requestAnimationFrame(loop);
}
show("menu");
requestAnimationFrame(loop);
