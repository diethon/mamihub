const { chromium, expect } = require("../../mamihub_front-end/node_modules/@playwright/test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const output = path.resolve(__dirname, "../../.tmp/wow-motion-qa");
const base = process.env.LANDING_TEST_URL || "http://127.0.0.1:5176/";
const baseline = process.env.LANDING_BASELINE_URL || "https://mamihub.shop/";
fs.mkdirSync(output, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  const report = [];
  try {
    for (const width of [320, 390, 768, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, hasTouch: width < 1080 });
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      const headings = () => page.locator("h1,h2").evaluateAll(nodes => nodes.map(node => ({
        text: node.textContent.replace(/\s+/g, " ").trim(),
        height: node.getBoundingClientRect().height,
        width: node.getBoundingClientRect().width,
      })));
      await page.goto(baseline);
      await page.evaluate(() => document.fonts.ready);
      const before = await headings();
      await page.addInitScript(() => {
        window.__directionQA = { left: 0, right: 0, maxOverflow: 0, faded: 0, samples: 0 };
        function sample() {
          const qa = window.__directionQA;
          qa.samples++;
          qa.maxOverflow = Math.max(qa.maxOverflow, document.documentElement.scrollWidth - innerWidth);
          for (const node of document.querySelectorAll(".reveal-line")) {
            const rect = node.getBoundingClientRect();
            if (rect.bottom < 0 || rect.top > innerHeight) continue;
            const style = getComputedStyle(node);
            const x = new DOMMatrix(style.transform).m41;
            if (node.dataset.from === "left") qa.left = Math.min(qa.left, x);
            if (node.dataset.from === "right") qa.right = Math.max(qa.right, x);
            if (+style.opacity < 0.99) qa.faded++;
          }
          window.__directionFrame = requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
      });
      await page.goto(base);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(1100);
      const after = await headings();
      assert.equal(after.length, before.length);
      after.forEach((entry, i) => {
        assert.equal(entry.text, before[i].text);
        assert(Math.abs(entry.height - before[i].height) <= 1, `Heading height changed at ${width}: ${entry.text}`);
        assert(Math.abs(entry.width - before[i].width) <= 1, `Heading width changed at ${width}`);
      });
      await page.screenshot({ path: path.join(output, `hero-${width}.png`) });
      for (const id of ["story", "showroom", "how-it-works", "why", "download", "faq"]) {
        const section = page.locator(`#${id}`);
        if (!await section.count()) continue;
        await section.evaluate(node => node.scrollIntoView({ behavior: "instant", block: "center" }));
        await page.waitForTimeout(750);
      }
      const observed = await page.evaluate(() => window.__directionQA);
      assert(observed.left < -10 && observed.right > 10, `Opposing entrances not observed: ${JSON.stringify(observed)}`);
      assert.equal(observed.maxOverflow, 0, "Horizontal overflow during motion");
      assert.equal(observed.faded, 0, "Heading opacity must stay readable");
      await page.getByRole("button", { name: "Tạm dừng chuyển động" }).click();
      const settled = () => page.locator(".reveal-line,.motion-word").evaluateAll(nodes => nodes.every(node => {
        const matrix = new DOMMatrix(getComputedStyle(node).transform);
        return Math.abs(matrix.m41) < 0.1 && Math.abs(matrix.m42) < 0.1;
      }));
      await expect.poll(settled).toBe(true);
      await page.screenshot({ path: path.join(output, `full-${width}.png`), fullPage: true });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.reload();
      await expect.poll(settled).toBe(true);
      assert.equal(await page.locator("html").getAttribute("data-motion"), "off");
      assert.deepEqual(errors, []);
      report.push({ width, ...observed, unchangedHeadingLayout: true, pauseSettles: true, reducedMotionSettles: true, errors });
      await context.close();
    }
    console.log("PASS opposing entrances, live overflow sampling, unchanged text/layout, pause and reduced motion at 320/390/768/1440");
  } finally {
    fs.writeFileSync(path.join(output, "directional-motion.json"), JSON.stringify(report, null, 2));
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
