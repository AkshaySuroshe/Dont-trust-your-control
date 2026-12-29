import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  p.setDefaultTimeout(6500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 320));
  });
  const snap = async (n) => {
    await p.waitForTimeout(480);
    await p.screenshot({ path: "check" + n + ".jpg", quality: 88 });
    console.log(n, errors);
  };
  await p.goto(pathToFileURL(process.argv[2] || "PLAY.html").href);
  await snap("Menu");
  await p.click("#guide");
  await p.click("#back");
  await p.click("#settings");
  await p.click("#shake");
  await p.click("#quality");
  await p.click("#quality");
  await p.click("#quality");
  await p.click("#back");
  await p.click("#play");
  await snap("Run");
  await p.keyboard.down("w");
  await p.waitForTimeout(420);
  await p.keyboard.press("Space");
  await p.waitForTimeout(290);
  await p.keyboard.press("Shift");
  await p.waitForTimeout(310);
  await p.keyboard.up("w");
  await p.mouse.move(333, 400);
  await p.mouse.move(490, 350);
  await p.keyboard.press("Escape");
  await p.click("#resume");
  await p.keyboard.press("r");
  await p.waitForTimeout(1300);
  console.log(
    await p.evaluate(async () => {
      const gl = document.querySelector("canvas").getContext("webgl2"),
        f = [],
        start = performance.now();
      while (performance.now() - start < 4450)
        f.push(await new Promise(requestAnimationFrame));
      const times = f
        .slice(1)
        .map((v, i) => v - f[i])
        .sort((a, b) => a - b);
      return {
        gpu: gl.getParameter(
          gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL,
        ),
        fps: (1000 * (f.length - 1)) / (f.at(-1) - f[0]),
        p95: times[Math.floor(times.length * 0.95)],
        pixels: [gl.canvas.width, gl.canvas.height],
      };
    }),
  );
  await p.waitForFunction(() =>
    document.querySelector(".mutation").textContent.includes("Reverse"),
  );
  await snap("Reverse");
  assert.match(await p.locator(".keys").innerText(), /W ↓/);
  await p.click("#pause");
  await p.click("#restart");
  assert.match(await p.locator(".numbers").innerText(), /×00/);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
