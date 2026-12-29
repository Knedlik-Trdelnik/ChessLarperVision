const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { Chess } = require("./frontend/node_modules/chess.js");
const pgn = fs
  .readFileSync("backend/main.py", "utf8")
  .split('DEMO = """')[1]
  .split('"""')[0];
const game = new Chess();
game.loadPgn(pgn);
const moves = game.history({ verbose: true });
const sample = {
  id: "test",
  pgn,
  white: "A",
  black: "B",
  date: "2026-01-01",
  result: "1-0",
  progress: 100,
  clocks: [],
  metrics: [],
  rows: moves.map((m) => ({
    best: m.san,
    uci: m.from + m.to,
    reply: m.from + m.to,
    acc: 60,
    tag: "mistake",
    score: 30,
  })),
};
(async () => {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  try {
    const p = await browser.newPage();
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e);
      console.log(e.message);
    });
    p.setDefaultTimeout(4000);
    await p.route("**/*", (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path.startsWith("/api/"))
        return route.fulfill({
          json: path.includes("list")
            ? { games: [sample], profile: {} }
            : sample,
        });
      return route.fulfill({
        path: "frontend/dist" + (path === "/" ? "/index.html" : path),
      });
    });
    await p.goto("http://localhost/");
    await p.locator(".chosen").waitFor();
    await p.keyboard.press("ArrowRight");
    await p.locator(".lasers").waitFor();
    await p.keyboard.press("ArrowLeft");
    await p.locator(".lasers").waitFor({ state: "detached" });
    assert.equal(errors.length, 0);
    await p.getByTitle("В начало").click();
    for (const mode of ["key", "button", "list"]) {
      await p.evaluate(async (mode) => {
        const pause = () => new Promise((r) => setTimeout(r, 10));
        for (let i = 0; i < 120 && document.querySelector(".board"); i++) {
          const right = i % 60 < 30;
          if (mode === "key")
            window.dispatchEvent(
              new KeyboardEvent("keydown", {
                key: right ? "ArrowRight" : "ArrowLeft",
              }),
            );
          else if (mode === "button")
            document
              .querySelector(right ? '[title="Вперёд"]' : '[title="Назад"]')
              .click();
          else
            document.querySelectorAll(".moves button")[(i * 17) % 33].click();
          await pause();
        }
      }, mode);
      assert.equal(errors.length, 0);
      if (mode !== "list") assert.equal(await p.locator(".chosen").count(), 0);
      console.log(mode, "OK");
      await p.getByTitle("В начало").click();
    }
    await p.keyboard.press("ArrowRight");
    await p.waitForTimeout(400);
    assert.equal(
      await p.locator("[data-square=e4] [data-piece=wP]").count(),
      1,
    );
    assert.equal(errors.length, 0);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
