// Image checks on a running production build: nothing goes through Vercel's
// image optimizer or to Google Drive, every image loads and has dimensions,
// images below the fold are lazy, pages don't shift, and every photograph
// opens in the lightbox.
//
//   BASE_URL=http://localhost:3000 node tests/images.mjs [screenshot folder]
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const shots = process.argv[2];
let failed = 0;
const check = (ok, label, detail = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${label}${detail ? ` — ${detail}` : ""}`);
};

const browser = await chromium.launch({ channel: "chrome", headless: true });

async function run(path, name, viewport) {
  const label = `${path} ${name}`;
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  const requests = [];
  const errors = [];
  page.on("request", (r) => requests.push(r.url()));
  page.on("console", (m) => {
    // Vercel Analytics' script exists only on Vercel; locally it 404s
    if (m.type() !== "error" || `${m.text()} ${m.location()?.url}`.includes("/_vercel/")) return;
    errors.push(m.text().slice(0, 200));
  });
  await page.addInitScript(() => {
    window.__shifts = [];
    new PerformanceObserver((list) => {
      for (const e of list.getEntries())
        window.__shifts.push({
          value: e.value,
          input: e.hadRecentInput,
          nodes: e.sources.map((s) => s.node?.className?.toString().slice(0, 60))
        });
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto(BASE + path, { waitUntil: "load" });
  await page.waitForTimeout(1500);

  const eager = await page.evaluate(() =>
    [...document.images]
      .filter((i) => i.loading !== "lazy" && i.getBoundingClientRect().top > innerHeight * 1.5)
      .map((i) => i.src)
  );
  check(eager.length === 0, `${label}: images below the fold are lazy`, eager.slice(0, 3).join(" "));

  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += viewport.height * 0.6) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
    await page.waitForTimeout(250);
  }
  // Cards off to the side of the carousel load as the row moves
  const carousel = page.locator("[aria-roledescription=carousel]");
  const next = carousel.getByRole("button", { name: "Next slide", exact: true });
  let steps = 0;
  if ((await next.count()) && (await next.first().isVisible())) {
    await next.first().scrollIntoViewIfNeeded();
    for (let i = 0; i < 30 && (await next.first().isEnabled()); i++) {
      await next.first().click();
      await page.waitForTimeout(150);
      steps++;
    }
    check(steps > 0, `${label}: the carousel moves`, `${steps} steps`);
  }
  await page.waitForTimeout(1500);

  const images = await page.evaluate(() =>
    [...document.images].map((i) => {
      const box = i.getBoundingClientRect();
      return {
        src: i.currentSrc || i.src,
        loaded: i.complete && i.naturalWidth > 0,
        sized: i.hasAttribute("width") && i.hasAttribute("height"),
        visible: i.checkVisibility() && box.left < innerWidth && box.right > 0
      };
    })
  );
  // The film strips repeat ten frames, most of them clipped out of view and
  // not loaded yet: a file counts as loaded once any copy of it is
  const loaded = new Set(images.filter((i) => i.loaded).map((i) => i.src));
  const broken = images.filter((i) => i.visible && !loaded.has(i.src));
  check(
    images.length > 0 && broken.length === 0,
    `${label}: visible images load`,
    `${loaded.size} of ${new Set(images.map((i) => i.src)).size} files loaded ${broken.slice(0, 3).map((i) => i.src).join(" ")}`
  );
  const unsized = images.filter((i) => !i.sized);
  check(unsized.length === 0, `${label}: images have width and height`, unsized.slice(0, 3).map((i) => i.src).join(" "));
  const shifts = await page.evaluate(() => window.__shifts.filter((s) => !s.input));
  const cls = shifts.reduce((sum, s) => sum + s.value, 0);
  check(cls < 0.001, `${label}: no layout shift`, `${cls.toFixed(4)} ${JSON.stringify(shifts.slice(0, 3))}`);

  if (path === "/photography") {
    const tiles = page.locator(".justified-tile");
    const count = await tiles.count();
    await tiles.first().click();
    const photo = page.locator("[role=dialog] img");
    const bad = [];
    for (let i = 0; i < count; i++) {
      const before = await photo.boundingBox();
      const ok = await photo.evaluate(async (img) => {
        await img.decode().catch(() => {});
        const box = img.getBoundingClientRect();
        return (
          img.naturalWidth > 2000 &&
          box.width <= innerWidth * 0.93 &&
          box.height <= innerHeight * 0.87 &&
          Math.abs(box.width / box.height - img.naturalWidth / img.naturalHeight) < 0.01
        );
      });
      const after = await photo.boundingBox();
      if (!ok || Math.abs(before.width - after.width) > 1) bad.push(await photo.getAttribute("src"));
      if (shots && i === 0) {
        await page.waitForTimeout(400);
        await page.screenshot({ path: `${shots}/lightbox-${name}.png` });
      }
      await page.keyboard.press("ArrowRight");
    }
    check(
      count > 0 && bad.length === 0,
      `${label}: every photograph opens in the lightbox, its space held`,
      `${count} photographs ${bad.slice(0, 3).join(" ")}`
    );
    await page.keyboard.press("Escape");
  }

  const wrong = requests.filter((u) => /\/_next\/image|drive\.google|lh3\.google|drive\.usercontent|googleusercontent/.test(u));
  check(wrong.length === 0, `${label}: no optimizer or Drive requests`, `${requests.length} requests ${wrong.slice(0, 2).join(" ")}`);
  check(errors.length === 0, `${label}: no console or CSP errors`, errors.slice(0, 3).join(" | "));

  if (shots) {
    const targets = {
      "/": ["#videography", "#photography", "#about", "#contact"],
      "/photography": [".justified-gallery"],
      "/videography": ["main"]
    }[path];
    for (const target of targets) {
      await page
        .locator(target)
        .first()
        .evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 60, behavior: "instant" }));
      await page.waitForTimeout(1200);
      await page.screenshot({ path: `${shots}/${path.slice(1) || "home"}-${target.replace(/\W/g, "")}-${name}.png` });
    }
    if (await carousel.count()) {
      await carousel.first().scrollIntoViewIfNeeded();
      await page.waitForTimeout(1000);
      await page.screenshot({ path: `${shots}/carousel-${name}.png` });
    }
  }
  await context.close();
}

// Local runs only: on Vercel, a request that got through would use up quota
if (["localhost", "127.0.0.1", "[::1]"].includes(new URL(BASE).hostname)) {
  const optimizer = await fetch(`${BASE}/_next/image?url=%2Fimages%2Fherophoto.webp&w=640&q=75`);
  check(!optimizer.ok, "the optimizer endpoint is off", String(optimizer.status));
} else {
  console.log("SKIP the optimizer endpoint is off — checked in local runs only");
}
const csp = (await fetch(BASE)).headers.get("content-security-policy") ?? "";
check(
  csp !== "" && !/drive\.google|lh3\.google|googleusercontent|drive\.usercontent/.test(csp),
  "the CSP no longer names Google Drive hosts"
);

const sizes = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } };
await Promise.all(
  ["/", "/photography", "/videography"].map(async (path) => {
    for (const [name, viewport] of Object.entries(sizes)) await run(path, name, viewport);
  })
);
await browser.close();
console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
