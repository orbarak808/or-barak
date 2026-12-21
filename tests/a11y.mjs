// Accessibility audit: axe-core (WCAG 2.0–2.2 A/AA rules) on every public
// page, in English and Hebrew, at desktop and phone widths, plus console
// errors (CSP violations show up there).
//
//   BASE_URL=http://localhost:3000 node tests/a11y.mjs [--json out.json]
//
// Uses the installed Google Chrome (no browser download). Hebrew needs the
// HE locale enabled in src/i18n/config.ts; when it isn't, the site falls
// back to English and the report says so.
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const PAGES = ["/", "/videography", "/photography", "/contact", "/privacy", "/accessibility", "/this-page-does-not-exist"];
const LOCALES = ["en", "he"];
const VIEWPORTS = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } };
const jsonOut = process.argv.includes("--json") ? process.argv[process.argv.indexOf("--json") + 1] : null;

const browser = await chromium.launch({ channel: "chrome", headless: true });
const results = [];
let failures = 0;

for (const locale of LOCALES) {
  for (const [viewportName, viewport] of Object.entries(VIEWPORTS)) {
    const context = await browser.newContext({ viewport, reducedMotion: "reduce" });
    await context.addCookies([{ name: "app.locale", value: locale, url: BASE }]);
    for (const path of PAGES) {
      const page = await context.newPage();
      const consoleErrors = [];
      // Vercel Analytics' script exists only on Vercel; locally it 404s
      const localOnly = (text) => !BASE.includes("orbarak.net") && text.includes("/_vercel/insights/");
      page.on("console", (m) => {
        if (m.type() !== "error") return;
        const text = `${m.text()} ${m.location()?.url ?? ""}`;
        // 404s are reported below with their URL
        if (localOnly(text) || text.startsWith("Failed to load resource")) return;
        consoleErrors.push(text.slice(0, 300));
      });
      page.on("response", (r) => {
        if (r.status() < 400 || localOnly(r.url())) return;
        if (r.url() === BASE + path && path === "/this-page-does-not-exist") return;
        consoleErrors.push(`HTTP ${r.status()} ${r.url()}`);
      });
      page.on("pageerror", (e) => consoleErrors.push("pageerror: " + e.message.slice(0, 300)));
      await page.goto(BASE + path, { waitUntil: "load" });
      // Let lazy content and reveals settle
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 600) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 60));
        }
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(400);
      const htmlLang = await page.evaluate(() => [document.documentElement.lang, document.documentElement.dir]);
      const axe = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
        .analyze();
      const violations = axe.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        help: v.help,
        nodes: v.nodes.slice(0, 6).map((n) => ({ target: n.target.join(" "), summary: n.failureSummary?.split("\n").slice(0, 3).join(" ") }))
      }));
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      failures += violations.length + consoleErrors.length;
      results.push({ locale, viewport: viewportName, path, htmlLang, violations, consoleErrors, horizontalOverflow: overflow });
      const status = violations.length || consoleErrors.length ? "FAIL" : "ok";
      console.log(`${status} ${locale} ${viewportName} ${path} lang=${htmlLang.join("/")} axe=${violations.length} console=${consoleErrors.length} overflow=${overflow}`);
      for (const v of violations) console.log(`   - ${v.impact} ${v.id}: ${v.help} (${v.nodes.length}) ${v.nodes.map((n) => n.target).join(" | ").slice(0, 200)}`);
      for (const e of consoleErrors) console.log(`   ! ${e}`);
      await page.close();
    }
    await context.close();
  }
}
await browser.close();
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(results, null, 2));
console.log(failures ? `\n${failures} problems` : "\nNo problems found");
process.exit(failures ? 1 : 0);
