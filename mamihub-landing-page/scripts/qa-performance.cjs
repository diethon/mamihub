const {
  chromium,
} = require("../../mamihub_front-end/node_modules/@playwright/test");
const fs = require("node:fs");
const path = require("node:path");
const label = process.argv[2] || "optimized";
const base = process.env.LANDING_TEST_URL || "http://127.0.0.1:5176/";
const out = path.resolve(__dirname, "../../.tmp/production-performance");
fs.mkdirSync(out, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const percentile = (xs, p) =>
  xs.length
    ? [...xs].sort((a, b) => a - b)[
        Math.min(xs.length - 1, Math.floor(xs.length * p))
      ]
    : null;
function observe() {
  const state = (window.__perf = {
    paints: [],
    lcp: [],
    shifts: [],
    longTasks: [],
    longFrames: [],
    marks: {},
    supported: PerformanceObserver.supportedEntryTypes,
  });
  for (const [type, key] of [
    ["paint", "paints"],
    ["largest-contentful-paint", "lcp"],
    ["layout-shift", "shifts"],
    ["longtask", "longTasks"],
    ["long-animation-frame", "longFrames"],
  ]) {
    if (!state.supported.includes(type)) continue;
    new PerformanceObserver((list) =>
      list
        .getEntries()
        .forEach((e) =>
          state[key].push({
            ...e.toJSON(),
            element: e.element?.className || e.element?.tagName,
          }),
        ),
    ).observe({ type, buffered: true });
  }
  const born = new MutationObserver(() => {
    if (!state.marks.reactCommit && document.querySelector("h1"))
      state.marks.reactCommit = performance.now();
  });
  born.observe(document, { subtree: true, childList: true });
  const timer = setInterval(() => {
    const heading = document.querySelector("h1 .reveal-line");
    const mascot = document.querySelector(".mascot-entrance");
    const cta = document.querySelector(".action-row");
    for (const [key, el] of [
      ["headingReadable", heading],
      ["mascotVisible", mascot],
      ["ctaVisible", cta],
    ])
      if (
        el &&
        !state.marks[key] &&
        Number(getComputedStyle(el).opacity) >= 0.9
      )
        state.marks[key] = performance.now();
    const image = document.querySelector(".mascot-float");
    if (image?.complete && image.naturalWidth && !state.marks.imageComplete) {
      state.marks.imageComplete = performance.now();
      const start = performance.now();
      image.decode().then(() => {
        state.marks.decodeWait = performance.now() - start;
      });
    }
    if (
      state.marks.headingReadable &&
      state.marks.mascotVisible &&
      state.marks.imageComplete
    ) {
      clearInterval(timer);
      born.disconnect();
    }
  }, 16);
  setTimeout(() => {
    clearInterval(timer);
    born.disconnect();
  }, 20000);
}
async function load(browser, mode, run) {
  const context = await browser.newContext(
    mode === "mobile"
      ? {
          viewport: { width: 390, height: 844 },
          isMobile: true,
          hasTouch: true,
          deviceScaleFactor: 1,
        }
      : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  );
  await context.addInitScript(observe);
  const page = await context.newPage();
  await page.bringToFront();
  const failures = [];
  page.on("requestfailed", (r) =>
    failures.push({ url: r.url(), error: r.failure()?.errorText }),
  );
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 40,
    downloadThroughput: 1024 * 1024,
    uploadThroughput: 512 * 1024,
  });
  await cdp.send("Emulation.setCPUThrottlingRate", {
    rate: mode === "mobile" ? 4 : 1,
  });
  await cdp.send("Performance.enable");
  await page.goto(base, { waitUntil: "load", timeout: 60000 });
  await page.waitForFunction(
    () =>
      performance
        .getEntriesByType("paint")
        .some((e) => e.name === "first-contentful-paint"),
    {},
    { timeout: 20000 },
  );
  await wait(3000);
  const data = await page.evaluate(() => ({
    ...window.__perf,
    navigation: performance.getEntriesByType("navigation")[0].toJSON(),
    resources: performance.getEntriesByType("resource").map((e) => e.toJSON()),
    images: [...document.images].map((e) => ({
      src: e.currentSrc,
      width: e.width,
      height: e.height,
      naturalWidth: e.naturalWidth,
      naturalHeight: e.naturalHeight,
      loading: e.loading,
      complete: e.complete,
    })),
    fonts: document.fonts.status,
  }));
  const metrics = await cdp.send("Performance.getMetrics");
  await page.screenshot({
    path: path.join(out, `${label}-${mode}-${run}.png`),
  });
  await context.close();
  const lcp = data.lcp.at(-1);
  const first = data.paints.find((e) => e.name === "first-contentful-paint");
  const result = {
    mode,
    run,
    fcp: first?.startTime ?? null,
    lcp: lcp?.startTime ?? null,
    lcpElement: lcp?.element,
    cls: data.shifts
      .filter((e) => !e.hadRecentInput)
      .reduce((s, e) => s + e.value, 0),
    longTaskCount: data.longTasks.length,
    blockingMs: data.longTasks.reduce(
      (s, e) => s + Math.max(0, e.duration - 50),
      0,
    ),
    marks: data.marks,
    cdp: Object.fromEntries(
      metrics.metrics
        .filter((e) =>
          [
            "ScriptDuration",
            "TaskDuration",
            "LayoutDuration",
            "RecalcStyleDuration",
          ].includes(e.name),
        )
        .map((e) => [e.name, e.value]),
    ),
    failures,
    data,
  };
  process.stdout.write(
    JSON.stringify({
      label,
      mode,
      run,
      fcp: result.fcp,
      lcp: result.lcp,
      cls: result.cls,
      marks: result.marks,
      failed: failures.length,
    }) + "\n",
  );
  return result;
}
async function traceEnd(cdp, name) {
  const complete = new Promise((r) => cdp.once("Tracing.tracingComplete", r));
  await cdp.send("Tracing.end");
  const { stream } = await complete;
  let raw = "";
  for (;;) {
    const c = await cdp.send("IO.read", { handle: stream });
    raw += c.base64Encoded ? Buffer.from(c.data, "base64").toString() : c.data;
    if (c.eof) break;
  }
  await cdp.send("IO.close", { handle: stream });
  fs.writeFileSync(path.join(out, `${label}-${name}-trace.json`), raw);
  const ev = JSON.parse(raw).traceEvents;
  const frames = [
    ...new Set(ev.filter((e) => e.name === "DrawFrame").map((e) => e.ts)),
  ].sort((a, b) => a - b);
  const intervals = frames
    .slice(1)
    .map((n, i) => (n - frames[i]) / 1000)
    .filter((n) => n > 0);
  return {
    drawFrames: frames.length,
    frameMedianMs: percentile(intervals, 0.5),
    frameP95Ms: percentile(intervals, 0.95),
    traceLongRunTasks: ev.filter((e) => e.name === "RunTask" && e.dur > 50000)
      .length,
    trace: path.basename(`${label}-${name}-trace.json`),
  };
}
async function motion(browser, run) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Performance.enable");
  await context.addInitScript(observe);
  await page.goto(base);
  await page.evaluate(() => document.fonts.ready);
  await wait(1500);
  const result = [];
  for (const scenario of [
    "idle",
    "hero",
    "normal-scroll",
    "fast-scroll",
    "gallery",
    "download",
  ]) {
    if (scenario === "hero") {
      await page.reload();
      await page.waitForSelector("h1");
    }
    if (scenario === "normal-scroll" || scenario === "fast-scroll")
      await page.evaluate(() =>
        window.scrollTo({ top: 0, behavior: "instant" }),
      );
    if (scenario === "gallery")
      await page.locator("#showroom").scrollIntoViewIfNeeded();
    if (scenario === "download")
      await page.evaluate(() => {
        const el = document.querySelector("#download");
        window.scrollTo({
          top: scrollY + el.getBoundingClientRect().top - innerHeight - 50,
          behavior: "instant",
        });
      });
    const before = (await cdp.send("Performance.getMetrics")).metrics;
    const start = await page.evaluate(() => performance.now());
    await cdp.send("Tracing.start", {
      categories:
        "devtools.timeline,disabled-by-default-devtools.timeline.frame,blink.user_timing",
      transferMode: "ReturnAsStream",
    });
    if (scenario === "idle" || scenario === "hero") await wait(1400);
    if (scenario === "normal-scroll")
      for (let i = 0; i < 14; i++) {
        await page.mouse.wheel(0, 180);
        await wait(100);
      }
    if (scenario === "fast-scroll")
      for (let i = 0; i < 12; i++) {
        await page.mouse.wheel(0, i < 7 ? 1100 : -1100);
        await wait(100);
      }
    if (scenario === "gallery") {
      await page
        .locator(".category-track")
        .evaluate((el) =>
          el.scrollTo({ left: el.scrollWidth, behavior: "smooth" }),
        );
      await wait(700);
      await page
        .locator(".category-track")
        .evaluate((el) => el.scrollTo({ left: 0, behavior: "smooth" }));
      await wait(700);
    }
    if (scenario === "download") {
      for (let i = 0; i < 7; i++) {
        await page.mouse.wheel(0, 100);
        await wait(200);
      }
    }
    const trace = await traceEnd(cdp, `${run}-${scenario}`);
    const after = (await cdp.send("Performance.getMetrics")).metrics;
    const delta = {};
    for (const key of [
      "ScriptDuration",
      "TaskDuration",
      "LayoutDuration",
      "RecalcStyleDuration",
    ])
      delta[key] =
        (after.find((e) => e.name === key)?.value ?? 0) -
        (before.find((e) => e.name === key)?.value ?? 0);
    const observed = await page.evaluate(
      (start) => ({
        longTasks: window.__perf.longTasks.filter((e) => e.startTime >= start),
        longFrames: window.__perf.longFrames.filter(
          (e) => e.startTime >= start,
        ),
        shifts: window.__perf.shifts.filter(
          (e) => e.startTime >= start && !e.hadRecentInput,
        ),
      }),
      start,
    );
    result.push({ run, scenario, ...trace, cdp: delta, observed });
  }
  await context.close();
  return result;
}
(async () => {
  const browser = await chromium.launch({ headless: true });
  const report = {
    label,
    base,
    baselineCommit: "25345e2",
    timestamp: new Date().toISOString(),
    browser: browser.version(),
    conditions: {
      coldContext: true,
      cacheDisabled: true,
      network: "40ms latency, 1MiB/s down, 512KiB/s up",
      desktopCPU: 1,
      mobileCPU: 4,
      mobile: "Chromium touch emulation, not physical device",
      blockingMs: "Sum of max(longtask.duration - 50, 0) until load + 3s; diagnostic, not Lighthouse TBT",
      server: "Both variants use the same no-store static HTTP server, without compression",
      resourceCaveat: "Cold browser contexts/cache disabled; external Google Fonts network and OS DNS cannot be made identical",
      heroTrace: "Starts after h1 exists; cold-load CPU work is measured separately",
      motion:
        "unthrottled desktop, no recording, all positive CDP DrawFrame intervals (no long-gap exclusion); not a device FPS guarantee",
    },
    loads: [],
    motion: [],
  };
  try {
    for (let i = 1; i <= 3; i++)
      for (const mode of ["desktop", "mobile"])
        report.loads.push(await load(browser, mode, i));
    for (let i = 1; i <= 3; i++)
      report.motion.push(...(await motion(browser, i)));
    report.summary = {};
    for (const mode of ["desktop", "mobile"]) {
      const runs = report.loads.filter((e) => e.mode === mode);
      report.summary[mode] = Object.fromEntries(
        ["fcp", "lcp", "cls", "blockingMs"].map((k) => [
          k,
          median(runs.map((e) => e[k])),
        ]),
      );
    }
  } finally {
    fs.writeFileSync(
      path.join(out, `${label}.json`),
      JSON.stringify(report, null, 2),
    );
    await browser.close();
  }
  process.stdout.write(JSON.stringify(report.summary) + "\n");
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
