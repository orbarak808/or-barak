// Interaction checks on a running build (production: pnpm build && pnpm start):
// security headers, keyboard paths, dialogs, the film player loading only on
// click, the hero video, reflow at 320px and 200% zoom, the contact form UI,
// and CSP/console errors with motion on.
//
//   BASE_URL=http://localhost:3000 node tests/interactions.mjs
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const PAGES = ["/", "/videography", "/photography", "/contact", "/privacy", "/accessibility"];
let failed = 0;
const check = (ok, label, detail = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${label}${detail ? ` — ${detail}` : ""}`);
};
const localOnly = (text) => !BASE.includes("orbarak.net") && text.includes("/_vercel/insights/");

// --- 1. Security headers -------------------------------------------------
const REQUIRED = {
  "strict-transport-security": /max-age=63072000; includeSubDomains; preload/,
  "x-content-type-options": /^nosniff$/,
  "referrer-policy": /^strict-origin-when-cross-origin$/,
  "x-frame-options": /^DENY$/,
  "permissions-policy": /camera=\(\).*microphone=\(\).*geolocation=\(\)/,
  "content-security-policy": /frame-ancestors 'none'.*base-uri 'self'.*form-action 'self'.*object-src 'none'/
};
for (const path of [...PAGES, "/robots.txt", "/sitemap.xml", "/this-page-does-not-exist"]) {
  const res = await fetch(BASE + path, { redirect: "manual" });
  const missing = Object.entries(REQUIRED).filter(([h, re]) => !re.test(res.headers.get(h) ?? "")).map(([h]) => h);
  check(missing.length === 0, `headers ${path} (${res.status})`, missing.join(", "));
}

// Dev-only routes must not exist in this build
for (const path of ["/library/road-trip/echo-park/record", "/api/library/road-trip/echo-park/record", "/api/stories/milim/scenes"]) {
  const res = await fetch(BASE + path, { method: "GET" });
  check(res.status === 404, `dev-only route ${path} is 404`, String(res.status));
}

const browser = await chromium.launch({ channel: "chrome", headless: true });

async function open(path, { width = 1440, height = 900, reducedMotion = "no-preference", locale = "en" } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion });
  await context.addCookies([{ name: "app.locale", value: locale, url: BASE }]);
  const page = await context.newPage();
  const errors = [];
  const requests = [];
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const text = `${m.text()} ${m.location()?.url ?? ""}`;
    if (!localOnly(text) && !text.startsWith("Failed to load resource")) errors.push(text.slice(0, 250));
  });
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message.slice(0, 250)));
  page.on("request", (r) => requests.push(r.url()));
  page.on("response", (r) => {
    if (r.status() >= 400 && !localOnly(r.url()) && !r.url().endsWith("/this-page-does-not-exist")) errors.push(`HTTP ${r.status()} ${r.url()}`);
  });
  await page.goto(BASE + path, { waitUntil: "load" });
  await page.waitForTimeout(800);
  return { page, context, errors, requests };
}

const focused = (page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return null;
    const style = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    return {
      tag: el.tagName.toLowerCase(),
      name: (el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 50),
      visible: rect.width > 0 && rect.height > 0,
      ring:
        (style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0) ||
        style.boxShadow !== "none" ||
        // underline / border indicators used by text links
        style.textDecorationLine.includes("underline") ||
        parseFloat(style.borderBottomWidth) > 0
    };
  });

// --- 2. Keyboard: skip link, then a full Tab pass on each page -------------
for (const locale of ["en", "he"]) {
  for (const path of PAGES) {
    const { page, context, errors } = await open(path, { locale, reducedMotion: "reduce" });
    await page.keyboard.press("Tab");
    const first = await focused(page);
    check(first?.name === "Skip to content" && first.visible, `${locale} ${path}: first Tab is a visible "Skip to content"`, JSON.stringify(first));
    await page.keyboard.press("Enter");
    const afterSkip = await page.evaluate(() => document.activeElement?.id);
    check(afterSkip === "main", `${locale} ${path}: skip link moves focus to main`, afterSkip);

    const seen = [];
    const noRing = [];
    let stuck = 0;
    let last = "";
    for (let i = 0; i < 120; i++) {
      await page.keyboard.press("Tab");
      const f = await focused(page);
      if (!f) break;
      const key = `${f.tag}:${f.name}`;
      if (key === last) stuck++;
      last = key;
      seen.push(key);
      if (!f.ring) noRing.push(key);
    }
    check(stuck < 3, `${locale} ${path}: no keyboard trap`, `${seen.length} stops`);
    check(noRing.length === 0, `${locale} ${path}: every focus stop shows an indicator`, [...new Set(noRing)].slice(0, 6).join(" | "));
    check(errors.length === 0, `${locale} ${path}: no console errors`, errors.slice(0, 3).join(" | "));
    await context.close();
  }
}

// --- 3. Film player: nothing from YouTube's player until a click ----------
{
  const { page, context, errors, requests } = await open("/videography", { reducedMotion: "reduce" });
  const playerRequests = () => requests.filter((u) => /youtube(-nocookie)?\.com\/(embed|s\/player|iframe_api)|googlevideo/.test(u));
  check(playerRequests().length === 0, "no YouTube player requests before a click", playerRequests().slice(0, 2).join(" "));
  check((await page.locator("iframe").count()) === 0, "no iframe before a click");
  const card = page.locator("[role=button][tabindex='0']").first();
  const cardName = await card.textContent();
  await card.focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(1500);
  const src = await page.locator("[role=dialog] iframe").getAttribute("src");
  check(/^https:\/\/www\.youtube-nocookie\.com\/embed\//.test(src ?? ""), "player uses youtube-nocookie.com", src ?? "no iframe");
  const inDialog = await page.evaluate(() => !!document.activeElement?.closest("[role=dialog]"));
  check(inDialog, "focus moves into the video dialog");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
  check((await page.locator("[role=dialog]").count()) === 0, "Escape closes the video dialog");
  const back = await page.evaluate(() => document.activeElement?.textContent);
  check(back === cardName, "focus returns to the card");
  check(errors.length === 0, "no CSP/console errors while playing", errors.slice(0, 3).join(" | "));
  await context.close();
}

// --- 4. Photography lightbox ------------------------------------------------
{
  const { page, context, errors } = await open("/photography", { reducedMotion: "reduce" });
  await page.waitForTimeout(1500);
  const loaded = await page.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth > 0).length);
  check(loaded > 5, "photographs load under the CSP", `${loaded} images`);
  const trigger = page.locator("main button, main [role=button]").first();
  await trigger.focus();
  const triggerLabel = await trigger.getAttribute("aria-label");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(800);
  const dialog = page.locator("[role=dialog]");
  check((await dialog.count()) === 1, "Enter opens the lightbox");
  const first = await dialog.locator("img").getAttribute("src");
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(600);
  const second = await dialog.locator("img").getAttribute("src");
  check(first !== second, "ArrowRight shows the next photograph");
  const unnamed = await dialog.locator("button").evaluateAll((bs) => bs.filter((b) => !(b.getAttribute("aria-label") || b.textContent.trim())).length);
  check(unnamed === 0, "lightbox buttons have names");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
  check((await page.locator("[role=dialog]").count()) === 0, "Escape closes the lightbox");
  const back = await page.evaluate(() => document.activeElement?.getAttribute("aria-label"));
  check(back === triggerLabel, "focus returns to the photograph", `${back}`);
  const lightboxLoaded = errors.length === 0;
  check(lightboxLoaded, "no console errors in the gallery", errors.slice(0, 3).join(" | "));
  await context.close();
}

// --- 5. Phone menu ------------------------------------------------------------
{
  const { page, context } = await open("/videography", { width: 390, height: 844, reducedMotion: "reduce" });
  const button = page.locator("button[aria-expanded]").first();
  const name = await button.getAttribute("aria-label");
  check(!!name, "menu button has a name", name ?? "");
  const box = await button.boundingBox();
  check(box && box.width >= 44 && box.height >= 44, "menu button is at least 44px", box ? `${box.width}x${box.height}` : "");
  await button.focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(500);
  check((await button.getAttribute("aria-expanded")) === "true", "Enter opens the menu");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
  check((await button.getAttribute("aria-expanded")) === "false", "Escape closes the menu");
  await context.close();
}

// --- 6. Hero video and motion ---------------------------------------------------
{
  const { page, context, errors } = await open("/", { reducedMotion: "no-preference" });
  await page.waitForTimeout(1500);
  const state = await page.evaluate(() => {
    const v = [...document.querySelectorAll("video")].find((x) => x.offsetParent);
    return v ? { paused: v.paused, poster: !!v.poster } : null;
  });
  check(state && !state.paused, "hero video plays when motion is allowed", JSON.stringify(state));
  const pause = page.locator("button", { hasText: "" }).filter({ has: page.locator("svg") });
  const pauseButton = page.locator("button[aria-label*='ause' i], button[aria-label*='lay' i]").first();
  check((await pauseButton.count()) === 1, "hero video has a pause control", await pauseButton.getAttribute("aria-label"));
  await pauseButton.click();
  await page.waitForTimeout(300);
  const pausedNow = await page.evaluate(() => [...document.querySelectorAll("video")].find((x) => x.offsetParent)?.paused);
  check(pausedNow === true, "pause control pauses the video");
  check(errors.length === 0, "no CSP/console errors with motion on (home)", errors.slice(0, 3).join(" | "));
  void pause;
  await context.close();

  const reduced = await open("/", { reducedMotion: "reduce" });
  await reduced.page.waitForTimeout(1500);
  const rPaused = await reduced.page.evaluate(() => [...document.querySelectorAll("video")].find((x) => x.offsetParent)?.paused);
  check(rPaused === true, "hero video stays paused with reduced motion");
  const programme = await reduced.page.evaluate(() => document.querySelectorAll(".series-progress").length);
  check(programme === 0, "series programme does not auto-advance with reduced motion");
  await reduced.context.close();
}

// --- 7. Reflow: 320px wide, and 200% zoom (1280px at 2x = 640 CSS px) --------
for (const [label, width] of [["320px", 320], ["200% zoom", 640]]) {
  for (const path of PAGES) {
    const { page, context } = await open(path, { width, height: 800, reducedMotion: "reduce" });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    const clipped = await page.evaluate(() =>
      [...document.querySelectorAll("main h1, main h2, main p, main a, main button, main label")]
        .filter((el) => el.offsetParent && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== "visible" && !el.closest("[aria-hidden=true]"))
        .map((el) => el.textContent.trim().slice(0, 30))
    );
    check(overflow <= 0, `${label} ${path}: no horizontal scroll`, `${overflow}px`);
    check(clipped.length === 0, `${label} ${path}: no clipped text`, clipped.slice(0, 4).join(" | "));
    await context.close();
  }
}

// --- 8. Contact form UI ------------------------------------------------------------
{
  const { page, context } = await open("/contact", { reducedMotion: "reduce" });
  const fields = await page.evaluate(() =>
    [...document.querySelectorAll("main form input:not([tabindex='-1']), main form textarea")].map((el) => ({
      name: el.name,
      label: el.labels?.[0]?.textContent?.trim() ?? null,
      autocomplete: el.getAttribute("autocomplete")
    }))
  );
  check(fields.every((f) => f.label), "every field has a label", JSON.stringify(fields));
  check(fields.find((f) => f.name === "email")?.autocomplete === "email" && fields.find((f) => f.name === "name")?.autocomplete === "name", "name and email have autocomplete");
  await page.locator("button[type=submit]").click();
  await page.waitForTimeout(400);
  const invalid = await page.evaluate(() =>
    [...document.querySelectorAll("[aria-invalid=true]")].map((el) => {
      const ids = (el.getAttribute("aria-describedby") || "").split(" ");
      return { name: el.name, described: ids.some((id) => document.getElementById(id)?.textContent.trim()) };
    })
  );
  check(invalid.length >= 2 && invalid.every((f) => f.described), "empty submit: errors linked with aria-describedby", JSON.stringify(invalid));
  const focusAfter = await page.evaluate(() => document.activeElement?.getAttribute("name"));
  check(focusAfter === "name", "empty submit: focus moves to the first invalid field", String(focusAfter));
  await context.close();
}

// Through the real server action. Bots (too fast, or the hidden field
// filled) get a quiet "success". A real-looking message needs the database:
// with SUPABASE_* unset (a local build) it must fail with the generic message
// only; with them set, it is stored for real, so this is skipped.
async function submit({ wait, honeypot = "" }) {
  const { page, context } = await open("/contact", { reducedMotion: "reduce" });
  await page.waitForTimeout(wait);
  await page.fill("input[name=name]", "Axe Test");
  await page.fill("input[name=email]", `test+${Date.now()}@example.com`);
  await page.fill("textarea[name=description]", "Automated check, please ignore.");
  if (honeypot) await page.evaluate((v) => (document.querySelector("input[name=leave_this_empty]").value = v), honeypot);
  const button = page.locator("button[type=submit]");
  // The reply can come back in milliseconds: record whether the button was
  // ever disabled rather than polling for it
  await page.evaluate(() => {
    const b = document.querySelector("button[type=submit]");
    window.__wasDisabled = false;
    new MutationObserver(() => b.disabled && (window.__wasDisabled = true)).observe(b, { attributes: true });
  });
  await button.click();
  await page.waitForTimeout(2500);
  const disabledWhileSending = await page.evaluate(() => window.__wasDisabled);
  const alert = await page.locator("main form [role=alert]").textContent().catch(() => null);
  const text = await page.locator("main").textContent();
  await context.close();
  return { disabledWhileSending, alert, success: text.includes("We are happy you are here") };
}
{
  const fast = await submit({ wait: 300 });
  check(fast.success && !fast.alert, "too fast: quiet success shown", JSON.stringify(fast));
  const bot = await submit({ wait: 3500, honeypot: "http://spam.example" });
  check(bot.success && !bot.alert, "honeypot filled: quiet success shown", JSON.stringify(bot));
  if (process.env.CONTACT_LIVE !== "1") {
    const real = await submit({ wait: 3500 });
    check(real.disabledWhileSending, "submit button is disabled while sending");
    check(
      !real.success && /couldn.t be sent/.test(real.alert ?? "") && !/supabase|database|error:|SUPABASE/i.test(real.alert ?? ""),
      "no database: generic error only, no detail reaches the browser",
      real.alert ?? ""
    );
  }
}

await browser.close();
console.log(failed ? `\n${failed} checks failed` : "\nAll checks passed");
process.exit(failed ? 1 : 0);
