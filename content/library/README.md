# The Library

Everything written for the site lives here, as plain files. The pages are built from them;
you never need to touch code to add or change a piece.

```
content/library/
  collections.json               the collections, in the order they appear
  road-trip/                     one folder per collection (named after its slug)
    01-echo-park.he.md           one file per piece
  stories/
    milim/                       a "folder story": text + narration + scenes + Watch mode
  essays/
    the-six-stage-model.en.md
public/library/<collection>/<piece>/   that piece's cover, images and audio
```

Addresses: `/library`, `/library/<collection>`, `/library/<collection>/<piece>`.

## Add a piece

1. Create a file in the collection's folder, named `<slug>.<lang>.md`, for example
   `content/library/road-trip/04-the-desert.he.md`.
   - The slug (`the-desert`) becomes the address: `/library/road-trip/the-desert`.
     Lowercase English letters, digits and dashes only.
   - `he` or `en` is the piece's language.
   - The number in front (`04-`) is optional; it only keeps the folder tidy.
2. Start the file with frontmatter, then the text:

   ```markdown
   ---
   title: המדבר
   number: 4
   date: מרץ 2024
   place: נגב
   cover: cover.jpg
   excerpt: שורה או שתיים שיופיעו ברשימה.
   lang: he
   published: false
   ---

   The text starts here.
   ```

   | field       | needed | what it does                                                         |
   | ----------- | ------ | -------------------------------------------------------------------- |
   | `title`     | yes    | The title.                                                           |
   | `number`    | yes    | Its order inside the collection (1, 2, 3...).                        |
   | `lang`      | yes    | `he` (right to left, Frank Ruhl Libre) or `en`.                      |
   | `published` | yes    | `true` shows it on the site. `false` shows it only in `pnpm dev`.    |
   | `date`      | no     | Free text, shown as written.                                         |
   | `place`     | no     | Free text, shown as written.                                         |
   | `cover`     | no     | An image file name (see "Add a cover").                              |
   | `excerpt`   | no     | One or two lines shown in the lists and in link previews.            |
   | `audio`     | no     | A narration file name (see "Record narration").                         |
   | `paragraphs`| no     | `lines`: every line of the text is its own paragraph (see below).    |
   | `continues` | no     | `true`: the story isn't finished; the page ends with "המשך בקרוב".   |
   | `featured`  | no     | `true`: this is the piece on the homepage (else: the newest one).    |
   | `coverVideo`| no     | A short muted loop shown on the homepage instead of the cover.       |

3. Write the text below the frontmatter:
   - A blank line starts a new paragraph. A single line break stays a line break.
     With `paragraphs: lines` in the frontmatter, every line is its own paragraph, so you can
     paste text where each line is a paragraph without adding blank lines.
   - `## Name` on its own line is a scene heading (see "Scenes" below).
   - `---` on its own line is a section break.
   - `>` at the start of a line makes a quoted block.
   - A paragraph that starts with a quotation mark (`״` or `"`) is dialogue (see below).
   - `**word**` is strong, `*word*` is emphasis. `\*` shows a real asterisk.
   - An image on its own line: `![A caption](photo.jpg)` (the file goes in the piece's folder,
     see below). The text in the brackets is shown as its caption.
4. Run `pnpm stories:build`. It checks every piece and tells you exactly what is wrong if
   something is (a missing title, a bad file name, a cover that isn't there).
5. Look at it with `pnpm dev` (drafts show there with a "Draft" mark). When it's ready, set
   `published: true`.

## Scenes, light and dialogue

**Scenes.** A line starting with `## ` is a scene heading:

```markdown
## הרחוב {tone=night}
```

It is shown like a screenplay slug: the scene's number, its name and a thin line. A piece with
scene headings also gets a list of its scenes beside the text on wide screens (click one to jump
there), and the current scene's name in a slim line under the navbar on phones. To rename a scene,
change the text after `## `; to remove one, delete the line. A piece with no scene headings shows
neither.

**Light.** `{tone=...}` at the end of a scene heading is optional. While that scene is on screen, a
soft glow behind the page takes its colour, and it fades to the next scene's colour as you read
on. The tones:

| tone        | light                      |
| ----------- | -------------------------- |
| `night`     | deep blue-black            |
| `street`    | warm sodium amber          |
| `threshold` | dim red                    |
| `club`      | magenta and violet         |

To add a tone, add an entry to `src/lib/library/tones.ts` (a name and two colours).
`pnpm stories:build` tells you if a scene names a tone that doesn't exist.

**Dialogue.** A paragraph that starts with a quotation mark (`״`, `"` or `“`) is set as dialogue: a
little indented and a little brighter, with back-and-forth lines kept close together. Nothing to
mark by hand. If a speech runs over several paragraphs and only the first opens a quote, the next
ones count as the same speech until the quote closes. A spoken line without a quote mark stays
narration.

**Unfinished pieces.** `continues: true` ends the page with "המשך בקרוב" instead of the link to
the next piece. When you add the rest, paste it at the end of the file and remove the line (or set
it to `false`).

## The homepage

The homepage's library section features one piece: its title and opening lines over its cover.
It is the newest piece (the highest `number`) of the first collection in `collections.json` that
has a published one, unless a piece there has `featured: true`. In `pnpm dev`, drafts count too.
The opening lines are the piece's `excerpt` if it has one, otherwise the first lines of its text
(about 220 characters). Without a cover, the piece uses its collection's cover.

## Add a collection

1. Add an entry to `collections.json`, where you want it in the order:

   ```json
   { "slug": "letters", "title": "Letters", "subtitle": "One line about it.", "kind": "Letters" }
   ```

   `subtitle` is optional. `kind` is the small label beside the title.
   Optional `"cover": "cover.jpg"` (in `public/library/letters/`); without it, the collection
   uses its first piece's cover.
2. Create the folder `content/library/letters/` and add pieces to it.

A collection with no published pieces doesn't appear on the site (it does in `pnpm dev`).
The first collection in the list is the one shown larger on the homepage.

## Add a cover

1. Put the image in the piece's folder: `public/library/<collection>/<piece-slug>/`, e.g.
   `public/library/road-trip/the-desert/cover.jpg`. Create the folder if it isn't there.
2. In the frontmatter: `cover: cover.jpg`.

Covers are shown in a 3:2 frame, cropped to fill it. A landscape image of at least 1600px wide
works best. The cover is also the image when the page is shared.

Images inside the text go in the same folder and are written by file name: `![](road.jpg)`.

## Record narration (the recording room)

The easiest way: record it on the site itself, in development. The room captures the timing of
every sentence while you read, so Listen follows your voice with no alignment step.

1. Run `npm run dev` and open the piece, e.g. http://localhost:3000/library/road-trip/echo-park.
   Click "Record narration" (beside the piece number; development only), or add `/record` to the
   address.
2. **Setup.** Allow the microphone, pick your audio interface from the list (the room remembers
   it), and watch the meter: peaks should land in the gold zone, −12 to −6 dB. A red warning
   means clipping, an amber one means too quiet. Press "Test" to hear 5 seconds back. Record the
   room tone once: 10 seconds of silence, kept with the masters for cleanup later.
3. **The room.** One scene at a time (the `##` headings; a piece without them is one scene).
   - `R` starts the scene after a 3-2-1 countdown.
   - `Space` or `↓` at the end of every sentence. That mark is the timing.
   - `↑` or `Backspace` undoes the last mark if you pressed too early.
   - `P` pauses and resumes. `S` or `Esc` stops.
   - `[` and `]` move between scenes.
4. **Takes.** After a take, "Play" plays it back with the sentences following your marks. "Keep"
   makes it the scene's chosen take, and `R` records another one. Each scene keeps up to 3 takes;
   "Discard" moves one aside to free a slot (nothing is deleted). A take is kept in the browser
   until it is safe on disk, so a reload or a crash doesn't lose it.
5. **Finish**, once every scene has a chosen take with every sentence marked. It:
   - joins the chosen takes, 1.2 s apart, into `recording/master.wav`;
   - writes the timings (`generated/<slug>.timings.json`) and the text you read
     (`generated/<slug>.narration.json`);
   - encodes `public/library/<collection>/<piece>/narration.m4a` (AAC, 128 kbps, mono);
   - sets `audio: narration.m4a` in the frontmatter and runs `pnpm stories:build`.

   The Listen control on the reading page then plays your recording. Encoding uses ffmpeg if
   it's installed, otherwise the converter built into macOS. If neither is there, the master is
   still saved; install ffmpeg (`brew install ffmpeg`) and press Finish again.

**Masters** stay out of public/ and out of git (`.gitignore`). Back the folder up yourself:

```
content/library/<collection>/<piece>/recording/
  takes/scene-01-take-1.wav + .json   every take, as recorded (48 kHz, 24-bit, mono)
  scene-01.wav + .json                the chosen take per scene
  roomtone.wav  master.wav  enhanced.<ext>  state.json
```

**Cleaning the sound in another tool.** In the room, open "Master":
1. "Export master" downloads `<piece>-master.wav`. Clean it in your tool **without changing its
   length** (no trimming, no time-stretch).
2. "Choose file…" imports the cleaned file (WAV, MP3 or M4A). If its length differs from the
   master's by more than 0.2 s, the room stops and tells you both lengths.
3. Compare: click a sentence in the text, then "A · original" and "B · cleaned".
4. "Use the cleaned file" re-encodes narration.m4a from it; the timings stay as they are.
   "Back to the original" switches back at any time. The takes and the master are never changed.

**Changing the text after recording.** `pnpm stories:build` compares the text with what you
read and stops with a list of the sentences that no longer match (changed, new, removed).
Re-record those scenes, or undo the edit.

## Add narration by hand

1. Put the recording in the piece's folder, e.g. `public/library/road-trip/the-desert/narration.mp3`.
2. In the frontmatter: `audio: narration.mp3`.
3. Run `pnpm stories:build`. It splits the text into sentences and writes them, with estimated
   timings, to `content/library/<collection>/generated/` (`<slug>.sentences.json` and
   `<slug>.timings.json`). It does this for every piece, recording or not, so a piece is ready for
   narration as soon as you add the file. Run it again whenever you change a piece's text.

The reading page then shows a "Listen" control: the text follows the voice, sentence by sentence.
Until the timings are aligned to the real recording they are estimates, so the highlight can
drift from the voice. If the audio file is missing, the player runs a silent preview.

To align the timings to the recording, write real `[start, end]` seconds per sentence into that
file in the same shape (and remove `"_estimated": true`); `pnpm stories:build` will never overwrite
it after that. Editing the text afterwards can shift the sentence ids: align again.

## Folder stories (`stories/milim`)

A folder story has its own player with Read, Listen and Watch (full-screen scenes), and a scene
editor in development. See `content/library/stories/README.md`. Folder stories live in
`content/library/stories/`; their library fields (`number`, `published`, and optionally `date`,
`place`, `cover`, `excerpt`) go in their `meta.json`.
