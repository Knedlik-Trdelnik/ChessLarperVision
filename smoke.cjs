const { chromium } = require("playwright-core");
(async () => {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 820 } });
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e));
    await p.goto("http://127.0.0.1:8080");
    await p.waitForTimeout(1100);
    console.log((await p.innerText("body")).slice(0, 500));
    await p.screenshot({ path: "desktop.png" });
    await p.keyboard.press("ArrowRight");
    await p.locator(".chosen").filter({ hasText: "Nxb8" }).waitFor();
    await p.setViewportSize({ width: 390, height: 844 });
    await p.screenshot({ path: "mobile.png", fullPage: true });
    console.log(await p.evaluate(() => document.body.scrollWidth));
    await p.getByTitle("Импорт PGN").click();
    await p
      .locator("textarea")
      .fill(
        '[White "Blanc"]\n[Black "Noir"]\n[Result "0-1"]\n\n1. f3 e5 2. g4 Qh4# 0-1',
      );
    await p.getByText("Импортировать", { exact: true }).click();
    await p.getByText("Noir", { exact: true }).waitFor();
    if (await p.getByText("Начать анализ").count())
      await p.getByText("Начать анализ").click();
    await p.locator(".best").waitFor({ timeout: 20000 });
    console.log("PGN OK");
    await p.setViewportSize({ width: 1366, height: 820 });
    for (const label of ["Отчёт", "Анализ", "Ходы"]) {
      await p.getByText(label, { exact: true }).click();
    }
    for (const label of ["Обзор", "Статистика", "История партий", "Дебюты", "Настройки", "Тренировки"]) {
      await p.locator("nav").getByText(label).click();
      await p.locator("h1").filter({hasText: label}).waitFor();
    }
    await p.locator(".game button").first().click();
    await p.getByText("Подсказка", {exact:true}).click();
    await p.getByText("Ответ", {exact:true}).click();
    if (errors.length) throw errors[0];
    console.log("Sections and puzzle OK");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
