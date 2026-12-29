import { chromium } from "playwright";
import { createServer } from "vite";
import assert from "node:assert/strict";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5299 },
});
await server.listen();
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 810 } });
  p.setDefaultTimeout(18000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 420));
  });
  await p.route("**/src/main.ts", async (route) => {
    const r = await route.fetch();
    const body = (await r.text()).replace(
      /g\.tick\(1 \/ 120, input\)/g,
      "g.tick(1 / 120, window.auto ? window.auto(g) : input)",
    );
    await route.fulfill({
      response: r,
      body:
        body +
        "\nwindow.driver={get game(){return g},view,start,show,status,loop};",
    });
  });
  await p.goto(server.resolvedUrls.local[0]);
  await p.click("#play");
  await p.evaluate(async () => {
    const { pilot } = await import("/pilot.ts");
    window.auto = pilot;
    window.walk = (goal, sec) => {
      const g = driver.game;
      let step = 0;
      while (
        (g.level < goal || g.clock < sec || g.mode !== "play") &&
        g.mode !== "results"
      ) {
        g.tick(1 / 120, pilot(g));
        if (++step > 80000) throw Error("Campaign stalled");
      }
      return [g.level, g.mode, g.deaths, g.time];
    };
  });
  for (const [l, t] of [
    [0, 15],
    [1, 4],
    [2, 8],
    [3, 5],
    [4, 4],
    [5, 3],
    [5, 15],
  ]) {
    console.log(await p.evaluate(([l, t]) => walk(l, t), [l, t]));
    await p.waitForTimeout(655);
    await p.screenshot({
      path: "checkStage" + l + "-" + t + ".jpg",
      quality: 88,
    });
  }
  console.log(await p.evaluate(() => walk(6, 0)));
  await p.waitForSelector(".results");
  await p.screenshot({ path: "checkScore.jpg" });
  assert.match(await p.locator(".results").innerText(), /6 \/ 6/);
  await p.click("#play");
  assert(
    await p.evaluate(
      () =>
        driver.game.level === 0 &&
        driver.game.deaths === 0 &&
        driver.game.cp === 0 &&
        driver.game.time < 2,
    ),
  );
  assert.deepEqual(errors, []);
  console.log("Passed browser campaign and replay");
} finally {
  await browser.close();
  await server.close();
}
