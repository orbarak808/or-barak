# Launch readiness: orbarak.net

Date: 2026-12-21. Prepared locally for review. **Nothing has been committed, pushed or deployed.**

Levels: CRITICAL · HIGH · MEDIUM · LOW · PASS · NOT VERIFIED. "Fixed" means the change is made locally and checked as described; it reaches the live site only when you deploy it.

How things were checked:
- **Production build:** a copy of the working tree, built with `pnpm build` and served with `pnpm start`. Your dev server kept running, so the build ran in a copy.
- **Hebrew:** Hebrew isn't enabled on the site (`src/i18n/config.ts`). To test right-to-left, that copy had Hebrew switched on; the repository is unchanged.
- **Test scripts**, now in the repo:
  - `tests/a11y.mjs`: axe-core through Playwright
  - `tests/interactions.mjs`: headers, keyboard, dialogs, reflow and form UI
  - `tests/contact-submit.test.ts`: the contact form's server checks, run with `pnpm test:contact`
- **Lighthouse 12:** run against the production copy.

---

## 1. Summary of findings

| # | Finding | Level | Status |
|---|---|---|---|
| 1 | Next.js 16.3.3 had 2 critical advisories (unauthenticated remote code execution in the image optimizer and in `use cache`), plus a high and 6 moderate ones. **The live site still runs 16.3.3.** | CRITICAL | Fixed locally (16.4.6). Deploy soon. |
| 2 | The six locked films' YouTube ids are in **public git history** (5 commits). | CRITICAL | Removed from the working tree. History not rewritten. **You must set the six videos to Private on YouTube.** |
| 3 | Contact form: the server action accepted anything (no validation, no spam or rate limit, database errors thrown to the browser, raw name in the email subject). | HIGH | Fixed |
| 4 | Icons were fetched at runtime from `api.iconify.design`: an undisclosed third party receiving every visitor's IP address. | HIGH | Fixed (icons bundled) |
| 5 | No security headers and no Content-Security-Policy. | HIGH | Fixed (enforced, not report-only) |
| 6 | Photographs have generic alt text ("Selected work 10", "Catalog image 2"). | HIGH (a11y) | **Open: needs you** (listed in the accessibility statement) |
| 7 | axe-core issues: contrast (4 places), heading order, missing h1 on /contact, footer landmark inside main, card names not matching visible text, redundant alt, a scrollable row that can't be reached by keyboard. | MEDIUM | Fixed (0 violations) |
| 8 | The phone menu didn't close with Escape. | MEDIUM | Fixed |
| 9 | Hebrew lightbox: the counter read "51 / 1", and the arrows and swipe didn't mirror. | MEDIUM | Fixed |
| 10 | The rate limit relies on a `created_at` column in `leads`. | MEDIUM | **NOT VERIFIED** (no database access). If the column is missing, the limit is skipped (with a server warning) and the form still works. |
| 11 | HSTS `preload`: the apex `orbarak.net` redirect is served by Vercel with its own `max-age=63072000` (no `includeSubDomains; preload`). | MEDIUM | Don't submit to hstspreload.org until the apex response carries `preload` (check after deploy). |
| 12 | Mobile LCP on the homepage is about 6.2s (lab, throttled). 93% of it is render delay: the hero text's entrance animation. | MEDIUM | Left as is (fixing it changes the look). See §8. |
| 13 | `script-src` and `style-src` need `'unsafe-inline'` (Next's inline bootstrap without nonces). | LOW | Accepted. A nonce would make every page dynamic. |
| 14 | `public/images/hero-bg.jpg` (19.5 MB, 6668×4445), `or-1.png` (2.2 MB) and `img-5737.jpg` are referenced nowhere. | LOW | Deleted 2026-12-23 |
| 15 | Five default Next files in `public/` (next.svg, vercel.svg, file.svg, globe.svg, window.svg) were unused. | LOW | Removed |
| 16 | 68 Hebrew strings are still English (3 were missing). | LOW | Placeholders added. Table in §9. |

---

## 2. Changes by file

**Locked films**
- `src/lib/types/videography.ts`: a film is either released (has `url`) or locked (`comingSoon: true`, `poster`, no `url` possible). The types enforce it.
- `src/lib/content/videography.ts`: the six `url` lines are deleted. A comment explains the release step: replace `comingSoon: true` with `url: "https://youtu.be/<id>"`.

**Contact form**
- `src/lib/contact/schema.ts` (new): one zod schema for browser and server. Trim; name required ≤100; email required, valid, ≤200; message ≤5000. Also the honeypot name and the 3-second minimum. zod's eval probe is off, since the CSP forbids eval.
- `src/lib/contact/submit.ts` (new): the server logic, separated from the database so it can be tested:
  - honeypot and too fast → quiet success, nothing stored
  - validation → `invalid`
  - same email in the last 10 minutes, or 20+ leads in the last hour → `busy`
  - insert, then notify
  - errors are logged without the message body
  - the email subject goes through `subjectSafe()`, which strips line breaks
- `src/lib/db/actions.ts`: the server action now validates everything again. It returns only `{ok}` or `{ok:false, error:"invalid"|"busy"|"failed"}`, never database text. Counts use `leads.created_at`, email matching ignores case, no IP is stored, and the Supabase client loads lazily.
- `src/components/contact/index.tsx`:
  - uses the shared schema and translated field errors
  - hidden honeypot and a fill timer
  - one submission at a time (button disabled, re-entry guard)
  - a generic error with an email link (`role=alert`)
  - `autocomplete` on name and email, `maxLength` caps
  - privacy notice under the button
  - `headingAs` prop: h1 on /contact
- `src/lib/db/new-lead.utils.ts` and `src/lib/types/new-lead.ts`: deleted (unused).
- `tests/contact-submit.test.ts` (new), plus the `test:contact` script in `package.json`.

**Headers**
- `next.config.ts`: HSTS, nosniff, Referrer-Policy, X-Frame-Options and Permissions-Policy on all routes, and a CSP. In development only, the CSP adds `unsafe-eval` and `ws:`, and the recording room gets `microphone=(self)`.
- `src/lib/utils/youtube.utils.ts`: embeds use `www.youtube-nocookie.com`.

**Dependencies**
- `package.json` and `pnpm-lock.yaml`: next 16.4.6, eslint-config-next 16.4.6, react/react-dom 19.2.9, and in-range updates for the rest.
- New dev dependencies: `playwright` and `@axe-core/playwright` (the audit uses the installed Chrome; no browser download).
- `AGENTS.md` was rewritten by `next dev` 16.4.
- The newer React lint rules flagged code, fixed in:
  - `src/components/ui/carousel.tsx` (one rule disabled on one line, with a reason)
  - `src/components/library/record/recording-room.tsx` (dev-only)

**Accessibility**
- `src/app/layout.tsx`: "Skip to content" is the first focusable element. `<main id=main>` comes from `MainOutsideLanding`.
- `src/components/outside-landing.tsx`: `MainOutsideLanding`.
- `src/app/page.tsx`: the landing page draws its own `<main>` inside the sky, with the footer after it. Canonical `/`.
- `src/components/footer.tsx`: Privacy and Accessibility links; copyright and tagline colours changed (contrast).
- `src/components/navbar.tsx`: Escape closes the phone menu and returns focus; `aria-controls`.
- `src/components/ui/icon.tsx` and `src/components/ui/icon-data.ts` (new): icons bundled locally and `aria-hidden`.
- `src/components/videography/video-card.tsx`:
  - the card's name is its visible text, with "Play" for screen readers
  - empty alt, since the name carries the title
  - the title is a `<p>`, not an `h5`
  - the play icon mirrors in Hebrew
  - thumbnails go through Next's image optimizer instead of loading the 1280px original from YouTube
- `src/components/videography/index.tsx`, `video-grid.tsx` and `video-carousel.tsx`: the row titles are `h2`.
- `src/components/films/coming-soon-films.tsx`: the phone swipe row is focusable and labelled.
- `src/components/films/series-programme.tsx`: dimmed rows changed (contrast).
- `src/components/photography/image-lightbox.tsx`: in Hebrew, the arrows, keys and swipe mirror and the counter reads LTR. It uses logical positions.
- `src/components/photography/justified-gallery.tsx`: the first 6 photographs load eagerly (they were the lazy-loaded LCP image).
- `tests/a11y.mjs` and `tests/interactions.mjs` (new).

**Pages, search and sharing**
- `src/app/privacy/page.tsx`, `src/app/accessibility/page.tsx`, `src/components/legal/legal-page.tsx` and `src/lib/content/legal.ts` (new). **DRAFTS**, see §6.
- `src/app/not-found.tsx`, `src/app/robots.ts` and `src/app/sitemap.ts` (new).
- `src/lib/metadata.ts`: a `path` option, giving a canonical URL and og:url.
- Its own description and canonical for /videography, /photography, /contact and the library pages.
- `src/messages/en.json` and `he.json`: new keys (form errors and notice, skip link, footer, legal, 404, meta descriptions), and the 3 missing Hebrew keys.
- `public/`: removed next.svg, vercel.svg, file.svg, globe.svg and window.svg.

---

## 3. Security

### Locked films: PASS for the files, CRITICAL for history
- **Evidence:**
  - `grep` for the six ids finds 0 matches in the working tree (outside .git) and 0 in the production build output (`.next/`).
  - The ids are in git history (5 earlier commits). The repository is public, so anyone can read them there.
- **The only real lock is YouTube:** set each to **Private** (Unlisted is not enough; anyone with the link can watch):
  - [ ] The Booklady
  - [ ] Magic
  - [ ] Save Cinema
  - [ ] Joe McGovern
  - [ ] Nia Therapeutics
  - [ ] Academic Bridge Fellowship

### Contact form: PASS (logic); NOT VERIFIED (live database)
- **Unit tests:** `pnpm test:contact` passes 23 of 23, run 2026-12-21:
  - valid and trimmed
  - empty message stored as null
  - 7 invalid cases
  - honeypot
  - 5 too-fast cases
  - repeated email (case ignored)
  - same email after 10 minutes
  - two in a row
  - 20/hour refused and 19 accepted
  - a database failure gives a generic error with no message body in the logs
  - a notification failure still succeeds
  - line breaks stripped from the subject
- **Through the real server action** (`tests/interactions.mjs`, production build, no database keys):
  - too fast → success shown, server log "submitted too fast, dropped"
  - honeypot → success shown, server log "honeypot filled, dropped"
  - valid → the button was disabled while sending, and the visitor saw only "Your message couldn't be sent…"; the server log had the details
- **Not run:** a real submission that stores a lead in Supabase and sends through Resend. After deploying, send yourself one message, then a second from the same address within 10 minutes; the second should be refused.

### Headers: PASS
- **Evidence:** `tests/interactions.mjs` checks every header on 9 addresses (6 pages, robots, sitemap, 404): all pass. The CSP is **enforced**, not report-only.
- **No CSP errors in the console:**
  - every page, in English and Hebrew, at desktop and phone, with reduced motion on and off
  - while playing a film in the video dialog
  - in the photography gallery and lightbox
  - with the hero video playing
  - on contact form submissions
- **Lighthouse:** "Issues" panel empty after the zod fix.
- **YouTube player:** no requests to the player before a click; the iframe appears only after a click and uses `youtube-nocookie.com` (tested).
- **What the CSP allows:**
  - images: self, data:, blob:, img.youtube.com, i.ytimg.com
  - frames: youtube-nocookie.com, youtube.com
  - everything else: self only
  - `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`, `object-src 'none'`, `upgrade-insecure-requests`
- **Development:** the dev server still serves the recording room with `microphone=(self)`; every other route gets `microphone=()` (checked with curl).

### Dependencies: PASS
- **Before:** `pnpm audit` found 76 advisories (4 critical, 39 high, 31 moderate, 2 low). After updates: "No known vulnerabilities found".
- **Updates made:** next 16.3.3→16.4.6 (minor; the critical fixes exist only from 16.4.1), react 19.2.0→19.2.9, and in-range updates to everything else.
- **Major updates available, not done:** next 16.5 (minor, optional), react 19.3 (minor, optional), @hookform/resolvers 7, eslint 10, typescript 7, framer-motion 15, lucide-react 1.x, @types/node 26. None is needed for a known vulnerability today.

### Secrets: PASS
- **Scope:** the working tree and all 108 commits, scanned for:
  - Resend keys (`re_…`), Supabase keys (`sb_secret_`, `sb_publishable_`), JWTs (`eyJ…`)
  - Stripe, AWS, GitHub and Google API keys, private keys
  - `SUPABASE_*` / `RESEND_*` assignments
  - generic `api_key`/`secret`/`token`/`password = "…"`
  - any `.env`, `.pem`, `.key` or credentials file ever committed
- **Result:** no findings. No `.env` file exists locally either.

### Dev-only routes: PASS
- **Evidence:** the production route list has no `record` page or API routes. In the running build, these all return **404**:
  - `/library/road-trip/echo-park/record`
  - `/api/library/road-trip/echo-park/record`
  - `/api/stories/milim/scenes`
- The build output has no files from the recording room.

---

## 4. Accessibility (target WCAG 2.2 AA)

- **axe-core: PASS.** `tests/a11y.mjs` ran the WCAG 2.0/2.1/2.2 A and AA rules plus best practices:
  - 7 addresses (/, /videography, /photography, /contact, /privacy, /accessibility, a 404)
  - English and Hebrew, at 1440 and 390 wide
  - result: **0 violations and 0 console errors in all 28 runs**
  - first run, before fixes: 7 rule types failing across 28 runs (see finding 7)
- **Keyboard and interactions: PASS.** `tests/interactions.mjs` passed 128 checks. On every page, in both languages:
  - the first Tab lands on a visible "Skip to content", and Enter moves focus to `main`
  - a 120-stop Tab pass with no trap
  - every focus stop shows an indicator
  - video dialog: Enter opens, focus moves in, Escape closes, focus returns to the card
  - lightbox: Enter opens, ArrowRight moves to the next photo, all buttons named, Escape closes, focus returns
  - phone menu: named, 44×44, Enter opens, Escape closes
  - series programme: the arrow keys were checked in the last round
- **Motion: PASS.**
  - The hero video plays with motion allowed and stays paused with reduced motion.
  - Its pause button works.
  - The series programme doesn't auto-advance with reduced motion.
  - Reveals, curtains, film strips and the sky already had reduced-motion rules.
- **Reflow: PASS.** At 320px, and at 640px (200% zoom of 1280): no horizontal scroll and no clipped text on the 6 pages.
- **Forms: PASS.**
  - Every field is labelled, with autocomplete on name and email.
  - An empty submit marks fields `aria-invalid` with errors linked by `aria-describedby`, and focus moves to the first invalid field.
  - The server error is announced (`role=alert`).
- **Hebrew: PASS.**
  - `lang="he" dir="rtl"` on the page.
  - English words that stay English (Road Trip Vol. 1) carry `lang="en"`.
  - The carousel arrows, "לכל הסרטים ←" and the lightbox mirror correctly; checked in screenshots.

### Contrast, before → after

| Where | Before | After |
|---|---|---|
| Footer copyright (pages other than home) | zinc-500 `#71717b` on black: **4.35:1** | `#787882`: **4.81:1** |
| Footer tagline (pages other than home) | zinc-600 `#52525c`: **2.72:1** | `#787882`: **4.81:1** |
| Series programme, dimmed episode number (gold) | 45% opacity → `#63521c`: **2.66:1** | 66%: **4.58:1** |
| Series programme, dimmed title (17px on phones) | 45%: **3.79:1** | 52%: **4.77:1** |

The other text colours already passed on #060506: `#B5AD9F` 9.15, `#A39B8D` 7.39, `#8F887C` 5.79, `#7E7668` 4.53, gold `#D4AF37` 9.68. The contact field underline `#6B6255` is 3.39:1, which passes the 3:1 threshold for non-text UI.

### Not verified, or left open
- **Photo alt text** (finding 6): the gallery images are described generically. You know what each photo shows; give each a short description in `src/lib/content/photography.ts`.
- **Screen readers:** no manual test with VoiceOver or NVDA. axe and the scripted checks don't replace one.
- **Focus indicators:** the "indicator" check is a heuristic (outline, box-shadow, underline or border). I looked at the skip link and the series rows; I didn't look at every stop.
- **Text over the video or photos:** axe can't measure contrast for text over moving or photographic backgrounds (hero text, card titles). They have scrims, but they weren't measured.
- **YouTube's player:** its own accessibility is outside the site's control (stated in the accessibility statement).

---

## 5. Cookies and third parties: no banner needed

Measured on the production build, scrolling each page, before any click:
- **Third-party requests:** none, on /, /videography, /photography, /contact or /privacy. Thumbnails and gallery photos are served through the site's image optimizer.
- **Cookies:** only `app.locale`, the language preference. The site sets it on the first visit; it lasts 1 year and holds `en` or `he`.
- **Storage:** nothing in localStorage or sessionStorage.
- **Vercel Analytics:** per its documentation (vercel.com/docs/analytics/privacy-policy, updated 2026-10-29), it uses no third-party cookies and identifies a visitor by a hash of the request, discarded after 24 hours. Reading the live script: it writes to localStorage only if a site sets a user identity, which this site never does.
- **Google is contacted only after a click:** playing a film (YouTube) or opening a photo full size (Google Drive).

**Conclusion:** nothing non-essential is set before consent, so I did not add a banner. This is my reading, not legal advice. The language cookie is functional, and that's worth confirming in your legal review.

---

## 6. Privacy and accessibility pages: DRAFTS FOR YOUR APPROVAL

`/privacy` and `/accessibility`, linked from every footer. The text, English and Hebrew, is in `src/lib/content/legal.ts` (dated 21 December 2026).

**Written from what the site does:**
- the form's fields, Supabase storage and Resend notification
- no IP address stored with messages
- Vercel Analytics' data points, as documented
- youtube-nocookie and cookies after play
- Google Drive on opening a photo
- the one language cookie
- hosting on Vercel
- deletion requests by email

**Left out**, because I couldn't verify it:
- how long messages are kept
- where Supabase stores data (region)
- any legal basis, compliance claim, registration details or coordinator

The Hebrew is a plain draft for you to rewrite.

---

## 7. Search and sharing

- **robots.txt: PASS.** Allows all and points to `https://www.orbarak.net/sitemap.xml`.
- **sitemap.xml: PASS.** Lists /, /videography, /photography, /contact, /privacy and /accessibility. No library, drafts or dev routes while the switch is off.
- **404: PASS.** In the site's style, with a link home. Tested at both widths and in both languages.
- **One host: PASS.**
  - `https://orbarak.net` → 308 → `https://www.orbarak.net`
  - `http://orbarak.net` → 308 → `https://orbarak.net` → 308 → www
  - This matches `SITE_URL`.
  - Every page has its own canonical (the landing page `/`); the 404 has none.
- **Titles and descriptions:** each page has its own. The share card (`/opengraph-image`) wasn't changed. **NOT VERIFIED:** I didn't render a share preview in a social network's debugger.

---

## 8. Performance (Lighthouse 12, production copy, local)

| Page | Before: perf / LCP / CLS | After: perf / LCP / CLS |
|---|---|---|
| Home, mobile | 77 / 6.3 s / 0 | 77 / 6.2 s / 0 |
| Home, desktop | 97 / 1.3 s / 0 | 97 / 1.3 s / 0 |
| /videography, mobile | 87 / 4.1 s / 0 | 86 / 4.1 s / 0 |
| /videography, desktop | 100 / 0.8 s / 0 | 100 / 0.7 s / 0 |
| /photography, mobile | 86 / 4.2 s / 0 | 85 / 4.3 s / 0 |
| /photography, desktop | 99 / 1.0 s / 0 | 99 / 1.0 s / 0 |

- **Other scores:** Accessibility 100 and SEO 100 on all six. Best Practices is 93–96; the remaining deduction is the Vercel Analytics script, which only exists on Vercel and 404s locally.
- **INP:** Lighthouse's lab run can't measure it. Total Blocking Time, its lab stand-in, is 0–10 ms everywhere. Real INP will show in Vercel Speed Insights or field data.

**Wins applied:**
- **Video thumbnails:** they now go through the image optimizer, sized and in WebP/AVIF instead of the 1280px JPEG. "Properly size images" savings fell from 1,693 KiB to 126 KiB on /videography (desktop) and from 208 KiB to 13 KiB on home (mobile).
- **Photography:** the LCP image is no longer lazy-loaded.

**Left alone:** mobile LCP on home and photography is mostly render delay (93% and 89%). The text and photos fade in with the entrance animation, so changing it would change how the site looks.

**Images:**
- The unused `hero-bg.jpg` (19.5 MB), `or-1.png` (2.2 MB) and `img-5737.jpg` were deleted on 2026-12-23.
- Since 2026-12-23 images are served without Vercel's optimizer (`images.unoptimized`): local files are pre-sized WebP, and video thumbnails load straight from YouTube. The optimizer's address (`/_next/image`) allows no images, so direct requests to it are refused.
- **The hero video** already loads poster-first (CSS poster per screen size, `preload="auto"`): mobile 6.3 MB, desktop 8.5 MB. No change.

---

## 9. Hebrew strings

The 3 missing keys now exist in `he.json` with the English value. These keys show English in Hebrew:

| Key | English text | Note |
|---|---|---|
| `site_title` | Or Barak \| Storyteller & Producer |  |
| `site_description` | Storyteller and producer. Short films, documentaries and photography, from concept to final cut. |  |
| `nav_library` | Library | was missing; English placeholder added |
| `home_films_heading` | Selected <em>films</em> |  |
| `home_about_title` | About |  |
| `home_about_content` | I'm most useful where creative work and execution meet. I've learned that a good idea is only half the work, so I've built the skills for the other half: leading teams, managing budgets, shaping strategy, and developing the systems and websites that turn plans into something real. |  |
| `home_about_skill_create` | Create |  |
| `home_about_skill_create_detail` | writing, directing, cinematography, editing |  |
| `home_about_skill_lead` | Lead |  |
| `home_about_skill_lead_detail` | teams, budgets, strategy |  |
| `home_about_skill_build` | Build |  |
| `home_about_skill_build_detail` | web, systems, AI workflows |  |
| `library_eyebrow` | Words & Stories |  |
| `library_title` | The Library |  |
| `library_description` | Journals, short stories and essays. |  |
| `library_enter` | Enter the library |  |
| `library_back` | The Library |  |
| `library_piece_count` | {count, plural, =0 {Nothing published yet} one {# piece} other {# pieces}} |  |
| `library_draft_count` | {count, plural, one {# draft} other {# drafts}} |  |
| `library_draft` | Draft |  |
| `library_empty` | Nothing here yet. |  |
| `library_number` | No. {number} |  |
| `library_listen` | Listen |  |
| `library_new` | New |  |
| `library_next` | Next |  |
| `library_scenes` | Scenes |  |
| `library_return` | Return to the library |  |
| `library_copy_link` | Copy link |  |
| `library_link_copied` | Link copied |  |
| `library_player_play` | Play |  |
| `library_player_pause` | Pause |  |
| `library_player_progress` | Narration progress |  |
| `library_player_speed` | Playback speed {rate}×, change to {next}× |  |
| `library_player_close` | Stop listening |  |
| `library_player_follow` | Back to the narration |  |
| `library_player_preview` | Preview · no recording yet |  |
| `home_hero_name` | Or Barak |  |
| `home_hero_subtitle` | Storyteller & Producer |  |
| `home_hero_subtitle_detail` | Project management · Systems development |  |
| `home_hero_headline` | My passion is <em>storytelling.</em> |  |
| `home_hero_goal` | My goal is to create work that inspires. |  |
| `home_hero_description` | I work end to end, from concept and writing through production, cinematography, and the final edit. |  |
| `language_english` | English |  |
| `videography_head_producer_videos` | Head Producer | was missing; English placeholder added |
| `videography_role_bts_pa` | BTS & PA |  |
| `about_lightvision` | LightVision |  |
| `timeline_2020_title` | LightVision |  |
| `contact_heading` | Let's work together. |  |
| `contact_intro` | Have a project in mind, or just an idea worth exploring? Tell me about it. |  |
| `contact_form_message_label` | MESSAGE |  |
| `contact_social_email` | EMAIL | was missing; English placeholder added |
| `contact_social_imdb` | IMDB |  |
| `contact_form_name_too_long` | Please keep the name under 100 characters | new in this pass |
| `contact_form_message_too_long` | Please keep the message under 5,000 characters | new in this pass |
| `contact_form_error` | Your message couldn’t be sent. Please try again in a few minutes, or <email>email me directly</email>. | new in this pass |
| `contact_form_privacy_notice` | Your details are used only to reply to you. <link>Privacy</link> | new in this pass |
| `skip_to_content` | Skip to content | new in this pass |
| `footer_nav_label` | Site information | new in this pass |
| `footer_privacy` | Privacy | new in this pass |
| `footer_accessibility` | Accessibility | new in this pass |
| `legal_eyebrow` | Or Barak | new in this pass |
| `legal_updated` | Last updated {date} | new in this pass |
| `not_found_title` | This page doesn’t exist | new in this pass |
| `not_found_text` | The address may have changed, or the page was never here. | new in this pass |
| `not_found_home` | Back to the homepage | new in this pass |
| `meta_videography_description` | Films directed, filmed and edited by Or Barak, and productions he led as producer. | new in this pass |
| `meta_photography_description` | Photography by Or Barak: frozen moments from the road and behind the camera. | new in this pass |
| `meta_contact_description` | Get in touch with Or Barak about a film, a production or a collaboration. | new in this pass |

68 keys.


---

## 10. Your to-do list

1. **YouTube:** set the six films to Private (list in §3).
2. **Deploy soon** for the Next.js security fix (finding 1), after you've reviewed.
3. **Supabase** (Dashboard → Table editor → `leads`, and Authentication → Policies):
   - [ ] Row Level Security is **enabled** on `leads`.
   - [ ] There are **no policies** for the `anon` (or `authenticated`) role on `leads`. The site writes with the secret key on the server only.
   - [ ] `leads` has a `created_at` timestamp column with a default of `now()`. The rate limit needs it.
   - [ ] The secret key exists only in Vercel → Settings → Environment Variables (`SUPABASE_SECRET_KEY`, `SUPABASE_URL`, `RESEND_API_KEY`). It's not in any file and not prefixed `NEXT_PUBLIC_`. The repository scan found none.
   - [ ] After deploying: one real test message arrives in your inbox, and a second from the same address within 10 minutes is refused.
4. **Vercel and the domain:** two-factor authentication on your Vercel, GitHub, Google (YouTube, Drive) and domain-registrar accounts; domain auto-renew on, with a valid card; check who has access to the Vercel team.
5. **HSTS preload:** don't submit to hstspreload.org until `https://orbarak.net` returns `includeSubDomains; preload`.
6. **Legal review** of /privacy and /accessibility (English and Hebrew), including the cookie-banner conclusion in §5.
7. **Photo descriptions:** write a short alt text for each gallery photograph.
8. **Hebrew strings:** write the Hebrew for the keys in §9.
9. **Unused images:** done, deleted on 2026-12-23.
