const {
  chromium,
  expect,
} = require("../../mamihub_front-end/node_modules/@playwright/test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const output = path.resolve(__dirname, "../../.tmp/motion-polish");
const base = process.env.LANDING_TEST_URL || "http://127.0.0.1:5176/";
fs.mkdirSync(output, { recursive: true });
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const percentile = (values, p) =>
  values.length
    ? +values[
        Math.min(values.length - 1, Math.floor(values.length * p))
      ].toFixed(2)
    : null;

async function saveTrace(cdp, name) {
  const complete = new Promise((resolve) =>
    cdp.once("Tracing.tracingComplete", resolve),
  );
  await cdp.send("Tracing.end");
  const { stream } = await complete;
  const chunks = [];
  for (;;) {
    const chunk = await cdp.send("IO.read", { handle: stream });
    chunks.push(
      chunk.base64Encoded
        ? Buffer.from(chunk.data, "base64")
        : Buffer.from(chunk.data),
    );
    if (chunk.eof) break;
  }
  await cdp.send("IO.close", { handle: stream });
  const trace = Buffer.concat(chunks);
  fs.writeFileSync(path.join(output, `${name}-trace.json`), trace);
  const events = JSON.parse(trace.toString()).traceEvents;
  const timestamps = [
    ...new Set(events.filter((e) => e.name === "DrawFrame").map((e) => e.ts)),
  ].sort((a, b) => a - b);
  const allIntervals = timestamps
    .slice(1)
    .map((value, i) => (value - timestamps[i]) / 1000);
  const intervals = allIntervals
    .filter((ms) => ms > 0 && ms < 250)
    .sort((a, b) => a - b);
  return {
    source: "Chrome DevTools Protocol DrawFrame events during recording",
    frames: timestamps.length,
    medianMs: percentile(intervals, 0.5),
    p95Ms: percentile(intervals, 0.95),
    maxMs: intervals.at(-1) ?? null,
    idleGapsExcluded: allIntervals.filter((ms) => ms >= 250).length,
  };
}

async function regression(browser) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  try {
    await page.goto(base);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator("html")).toHaveClass(/lenis/);
    // Main content must be readable even before its one-shot reveal runs.
    const readingSelectors =
      "#story h2, #story p, .category-card h3, .step-card h3, .why-list h3, .download-copy h2, .download-copy p, .download-copy button";
    const opacity = () =>
      page.locator(readingSelectors).evaluateAll((nodes) =>
        nodes.map((node) => {
          let value = 1;
          for (let el = node; el; el = el.parentElement)
            value *= Number(getComputedStyle(el).opacity);
          return value;
        }),
      );
    assert(
      (await opacity()).every((value) => value >= 0.99),
      "Reading content must not start faded",
    );
    const heading = page.locator("#story h2");
    await heading.evaluate((el) =>
      window.scrollTo({
        top: scrollY + el.getBoundingClientRect().top - innerHeight - 12,
        behavior: "instant",
      }),
    );
    await wait(650);
    assert(
      await heading.evaluate(
        (el) => el.getBoundingClientRect().top > innerHeight,
      ),
      "Heading is still below the viewport",
    );
    // The first line enters 24px before the viewport; the next line has its own trigger.
    await expect.poll(() => page.locator("#story h2 .reveal-line").first().evaluate(
      node => Math.abs(new DOMMatrix(getComputedStyle(node).transform).m41) < 0.1,
    )).toBe(true);
    const card = page.locator(".download-card");
    await card.evaluate((el) =>
      window.scrollTo({
        top: scrollY + el.getBoundingClientRect().top - innerHeight + 80,
        behavior: "instant",
      }),
    );
    for (const delay of [0, 35, 100, 180]) {
      if (delay) await wait(delay);
      await expect(card).toHaveCSS("opacity", "1");
      await expect(card).toHaveCSS("background-color", "rgb(25, 42, 53)");
      await expect(card).toHaveCSS("transform", "none");
      assert((await opacity()).every((value) => value >= 0.99));
    }
    await page.screenshot({ path: path.join(output, "apk-first-entry.png") });
    await card.scrollIntoViewIfNeeded();
    await wait(650);
    await expect(page.locator(".phone-entrance")).toHaveCSS("opacity", "1");
    await expect(page.locator(".phone-preview")).toHaveCSS("filter", "none");
    await page.screenshot({ path: path.join(output, "apk-settled.png") });
    await page.locator("#showroom").scrollIntoViewIfNeeded();
    await wait(650);
    const product = page.locator(".category-card").first();
    const before = await product.evaluate((el) => ({
      top: el.offsetTop,
      width: el.offsetWidth,
      height: el.offsetHeight,
    }));
    await product.hover();
    await wait(300);
    assert.deepEqual(
      await product.evaluate((el) => ({
        top: el.offsetTop,
        width: el.offsetWidth,
        height: el.offsetHeight,
      })),
      before,
      "Hover must not change card layout",
    );
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.locator("html")).not.toHaveClass(/lenis/);
    await expect(page.locator(".phone-entrance")).toHaveCSS(
      "transform",
      "none",
    );
    assert((await opacity()).every((value) => value >= 0.99));
    assert.deepEqual(errors, []);
    return {
      readableBeforeReveal: true,
      triggerBeforeViewport: true,
      navyStableOnEntry: true,
      hoverLayoutStable: true,
      reducedMotion: true,
    };
  } finally {
    await context.close();
  }
}

async function profileWithoutVideo(browser) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  try {
    const page = await context.newPage();
    await page.goto(base);
    await page.evaluate(() => document.fonts.ready);
    await wait(1000);
    const cdp = await context.newCDPSession(page);
    await cdp.send("Tracing.start", {
      categories:
        "devtools.timeline,disabled-by-default-devtools.timeline.frame,blink.user_timing",
      transferMode: "ReturnAsStream",
    });
    const limit = await page.evaluate(
      () => document.documentElement.scrollHeight - innerHeight,
    );
    await page.mouse.move(700, 550);
    for (const direction of [1, -1]) {
      for (let i = 0; i < Math.ceil(limit / 260) + 2; i++) {
        await page.mouse.wheel(0, direction * 260);
        await wait(110);
      }
      await wait(600);
    }
    const timing = await saveTrace(cdp, "desktop-no-video");
    timing.source =
      "Chrome DevTools Protocol DrawFrame events; no recording or readability polling";
    console.log(JSON.stringify({ name: "desktop-no-video", timing }));
    return timing;
  } finally {
    await context.close();
  }
}

async function record(browser, name, { mobile = false, fast = false } = {}) {
  const viewport = mobile
    ? { width: 390, height: 844 }
    : { width: 1440, height: 900 };
  const context = await browser.newContext({
    viewport,
    isMobile: mobile,
    hasTouch: mobile,
    recordVideo: { dir: path.join(output, "raw-video"), size: viewport },
  });
  const page = await context.newPage();
  const video = page.video();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  let result;
  try {
    await page.goto(base);
    await page.evaluate(() => document.fonts.ready);
    await wait(1000);
    const cdp = await context.newCDPSession(page);
    await cdp.send("Performance.enable");
    const startMetrics = (await cdp.send("Performance.getMetrics")).metrics;
    await page.evaluate(() => {
      const nodes = [
        ...document.querySelectorAll(
          "#story h2, #story p, .category-card h3, .step-card h3, .why-list h3, .download-copy h2, .download-copy p, .download-copy button, #faq h2",
        ),
      ];
      window.__polishQA = {
        samples: 0,
        faded: [],
        navyFailures: [],
        maxOverflow: 0,
        layoutShift: 0,
      };
      const qa = window.__polishQA;
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries())
          if (!entry.hadRecentInput) qa.layoutShift += entry.value;
      });
      observer.observe({ type: "layout-shift", buffered: false });
      window.__polishTimer = setInterval(() => {
        qa.samples++;
        qa.maxOverflow = Math.max(
          qa.maxOverflow,
          document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        );
        for (const node of nodes) {
          const rect = node.getBoundingClientRect();
          if (rect.height === 0 || rect.bottom < 100 || rect.top >= innerHeight)
            continue;
          let opacity = 1;
          for (let el = node; el; el = el.parentElement)
            opacity *= Number(getComputedStyle(el).opacity);
          if (opacity < 0.99)
            qa.faded.push({
              text: node.textContent.slice(0, 45),
              opacity,
              y: scrollY,
            });
        }
        const card = document.querySelector(".download-card");
        const rect = card.getBoundingClientRect();
        if (rect.bottom > 100 && rect.top < innerHeight) {
          const style = getComputedStyle(card);
          if (
            style.opacity !== "1" ||
            style.backgroundColor !== "rgb(25, 42, 53)"
          )
            qa.navyFailures.push({
              opacity: style.opacity,
              color: style.backgroundColor,
              y: scrollY,
            });
        }
      }, 80);
    });
    await cdp.send("Tracing.start", {
      categories:
        "devtools.timeline,disabled-by-default-devtools.timeline.frame,blink.user_timing",
      transferMode: "ReturnAsStream",
    });
    const startTime = Date.now();
    const maxScroll = await page.evaluate(
      () => document.documentElement.scrollHeight - innerHeight,
    );
    await page.mouse.move(viewport.width / 2, viewport.height / 2);
    const swipe = async (direction) => {
      const x = 195,
        y1 = direction > 0 ? 700 : 240,
        y2 = direction > 0 ? 240 : 700;
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x, y: y1 }],
      });
      for (let i = 1; i <= 6; i++) {
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x, y: y1 + ((y2 - y1) * i) / 6 }],
        });
        await wait(20);
      }
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await wait(160);
    };
    if (mobile) {
      for (let i = 0; i < Math.ceil(maxScroll / 400) + 3; i++) await swipe(1);
    } else {
      const delta = fast ? 650 : 65;
      for (let i = 0; i < Math.ceil(maxScroll / delta) + 2; i++) {
        await page.mouse.wheel(0, delta);
        await wait(fast ? 160 : 130);
      }
    }
    await wait(650);
    assert(
      await page.evaluate(
        () =>
          scrollY >= document.documentElement.scrollHeight - innerHeight - 2,
      ),
      "Recorded scroll must reach the footer",
    );
    if (fast && !mobile) {
      for (let i = 0; i < Math.ceil(maxScroll / 650) + 2; i++) {
        await page.mouse.wheel(0, -650);
        await wait(160);
      }
      await wait(650);
    }
    const endMetrics = (await cdp.send("Performance.getMetrics")).metrics;
    const frameTiming = await saveTrace(cdp, name);
    const qa = await page.evaluate(() => {
      clearInterval(window.__polishTimer);
      return window.__polishQA;
    });
    assert.equal(qa.faded.length, 0, JSON.stringify(qa.faded.slice(0, 3)));
    assert.equal(qa.navyFailures.length, 0);
    assert.equal(qa.maxOverflow, 0);
    assert.deepEqual(errors, []);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollHeight > innerHeight,
      ),
    );
    const deltaMetric = (key) =>
      +(
        endMetrics.find((m) => m.name === key).value -
        startMetrics.find((m) => m.name === key).value
      ).toFixed(4);
    result = {
      video: `${name}.webm`,
      durationMs: Date.now() - startTime,
      viewport,
      input: mobile ? "CDP native touch gestures" : "Playwright mouse wheel",
      ...qa,
      frameTiming,
      chromeMetrics: {
        taskSeconds: deltaMetric("TaskDuration"),
        scriptSeconds: deltaMetric("ScriptDuration"),
        layoutSeconds: deltaMetric("LayoutDuration"),
        styleSeconds: deltaMetric("RecalcStyleDuration"),
      },
    };
  } finally {
    await context.close();
    await video.saveAs(path.join(output, `${name}.webm`));
  }
  console.log(
    JSON.stringify({
      name,
      samples: result.samples,
      faded: result.faded.length,
      navyFailures: result.navyFailures.length,
      frameTiming: result.frameTiming,
    }),
  );
  return result;
}

(async () => {
  const browser = await chromium.launch();
  try {
    const report = {
      browser: browser.version(),
      note: "CDP frame diagnostics include recording/tracing overhead; not a physical-device FPS guarantee.",
      regression: await regression(browser),
      runs: [],
    };
    for (const [name, options] of [
      ["desktop-slow", {}],
      ["desktop-fast", { fast: true }],
      ["mobile-touch", { mobile: true, fast: true }],
    ])
      report.runs.push(await record(browser, name, options));
    report.withoutVideo = await profileWithoutVideo(browser);
    fs.writeFileSync(
      path.join(output, "report.json"),
      JSON.stringify(report, null, 2),
    );
    console.log(
      "PASS polish regression, recorded slow/fast desktop and native mobile scroll; report:",
      path.join(output, "report.json"),
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
