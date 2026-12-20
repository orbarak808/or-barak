# Folder stories

Each story is a folder here, played at `/library/stories/<slug>` (the segment name lives in
`src/lib/stories/routes.ts`; the folder `src/app/library/` must be renamed with it). For plain
written pieces and the library as a whole, see `content/library/README.md`.
It can be read, listened to (narration) or watched (full-screen media with the
current line on screen). Everything is plain JSON so the same files could later
drive another renderer, such as a linear Remotion export.

```
content/library/stories/<slug>/
  story.he.md          the text (source of truth)
  meta.json            title, subtitle, author, narrator, lang, dir, audio path,
                       and the library fields: number, published (date, place, cover, excerpt optional)
  scenes.json          scene cue sheet, hand-written or saved by the scene editor
  generated/
    sentences.json     built: [{ id, section, paragraph, text, emphasis?, style?, lineBreakAfter? }]
    timings.json       built (estimated) or aligned: { "s001": [startSec, endSec], ... }
public/library/stories/<slug>/
  audio/               the narration (e.g. milim.mp3 or milim.m4a)
  media/               loops and stills used by scenes.json
```

After any change to `story.he.md`, `scenes.json` or `timings.json`:

```
pnpm stories:build              # all stories
pnpm stories:build -- milim     # one story
pnpm stories:build -- --fake-timings   # replace timings with estimates
```

The build splits the text into sentences (`s001`, `s002`, ...), checks that the
sentences rebuild `story.he.md` character for character, writes estimated
timings when there is no real alignment, and resolves every scene anchor. It
fails with the unmatched snippet if one isn't found.

## Text markup (`story.he.md`)

- Blank line: new paragraph.
- Single line break inside a paragraph: a deliberate line break (kept on screen).
- `---` alone on a line: section break (a pause in Read, ~1.5s of near-black in Watch).
- `>` at the start of a line: the letter (paper, David Libre). A bare `>` separates its paragraphs.
- `**word**`: emphasis, shown as slightly brighter text.

## Adding the narration

1. Put the recording in `public/library/stories/<slug>/audio/`, e.g. `public/library/stories/milim/audio/milim.mp3`.
2. Make sure `meta.json` `"audio"` points at it (`"/library/stories/milim/audio/milim.mp3"`; it already does
   for milim). Until the file exists the player runs a simulated clock over estimated timings and
   shows "הדגמה · ללא קריינות"; once the file loads it plays the real audio, with no code change.
3. Align the recording to the sentences (forced alignment, Whisper-based with a Hebrew model such
   as ivrit.ai's). Not built yet. Its output must be written to `generated/timings.json` in the same
   shape, keyed by the ids in `generated/sentences.json`, without `"_estimated"`:

   ```json
   { "s001": [0.42, 2.10], "s002": [2.55, 3.80] }
   ```

4. Run `pnpm stories:build`. An aligned file (no `"_estimated": true`) is never overwritten; the
   build fails if any sentence has no timing. The listening time on the title card follows the
   timings unless `meta.json` sets `"listenMinutes"` (and `"readMinutes"`) explicitly.

If you edit the text after aligning, sentence ids can shift: re-run the alignment.

## Adding media (scenes)

1. Put the files in `public/library/stories/<slug>/media/`.
2. Edit `scenes.json`: set each scene's `media` to a video or an image (examples below).
3. Run `pnpm stories:build` to check the anchors.

Scenes anchor to text, not seconds or ids, so re-recording or editing the text doesn't
break the cue sheet. `from` is the start of the sentence the scene begins on; a scene runs
until the next scene's sentence. Scenes are matched in order, each searched for after the
previous one. If the snippet still matches more than once (a repeated line), `nth` picks
the match (1-based). Before the first scene, and when `scenes.json` is `[]`, the story plays
over the default ambient lamp glow. The letter keeps its paper treatment and section breaks
keep their pause whatever the scenes say.

```jsonc
[
  {
    "id": "room",
    // the sentence beginning with these words starts the scene
    "from": "הוא ישב בדירה קטנה,",
    // prototype placeholder: a slowly shifting gradient in this tone, label in the corner
    "media": { "type": "placeholder", "tone": "#D9963F", "label": "room" },
    "motion": "drift",          // "pushIn" | "drift" | "none": slow move across the scene's real duration
    "layout": "overlay",        // "split" | "overlay" | "intertitle" | "letter" | "breath"
    "dim": 0.35                 // 0..1 darkening over the media for legibility (default 0.35)
  },
  {
    "id": "keyboard",
    "from": "הוא התבונן על מקלדת",
    "media": {
      "type": "video",
      "src": "/library/stories/milim/media/keyboard.mp4",
      "srcVertical": "/library/stories/milim/media/keyboard-vertical.mp4", // optional, used on portrait screens
      "poster": "/library/stories/milim/media/keyboard.jpg"                 // shown until the first frame, and for reduced motion
    },
    "motion": "pushIn",
    "layout": "overlay"
  },
  {
    "id": "wonderful",
    "from": "״מילים זה דבר נפלא״ הוא חשב",
    "nth": 2,                   // the second time this line appears after the previous scene
    "media": { "type": "none" },
    "layout": "intertitle"      // pure black, the line large and centred
  },
  {
    "id": "letter",
    "from": "״אני לא מוצא את הפואנטה",
    "media": { "type": "image", "src": "/library/stories/milim/media/desk.jpg" },
    "motion": "drift",
    "layout": "letter",
    "dim": 0.5
  },
  {
    "id": "drawer",
    "from": "הפעם הוא פתח את המגירה",
    "media": { "type": "image", "src": "/library/stories/milim/media/drawer.jpg", "srcVertical": "/library/stories/milim/media/drawer-v.jpg" },
    "motion": "pushIn",
    "layout": "breath"          // media holds; in Watch the line shows briefly, then fades
  }
]
```

(`scenes.json` itself must be plain JSON, without the comments.)

## Scene editor (development only)

Run `pnpm dev` and open `/library/stories/<slug>?edit=1`. Hover a sentence and use "+ סצנה" in the
margin to start a scene there; set its label, tone, layout, motion and dim in the panel (the
stage previews it live); drag a scene's label to move it; "נגן מכאן" plays Watch from there.
"שמירה" writes `scenes.json` (with 4–6 word `from` snippets) and rebuilds. The editor and its
API route (`src/app/api/stories/[slug]/scenes/route.dev.ts`) exist only under `next dev`.
