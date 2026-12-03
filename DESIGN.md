---
version: 1
name: EchoTrace sonar night
description: >
  EchoTrace turns running code into sound and a live radar. The site is built like the instrument it describes:
  deep indigo "night" bands where the product listens, pale "fog" bands where it explains, and one visual idea
  that repeats everywhere, a ping. Rings expand, waves drift, the headline itself widens with the real audio level.
  Plain words first, instrument second. A visitor who has never profiled a program should understand it in one scroll.

colors:
  night: "#0B0A1F"        # base canvas of dark bands (indigo ink, not black)
  night-2: "#14122E"      # raised surface on night
  night-3: "#1D1A40"      # highest surface on night
  night-line: "#3A3670"   # decorative hairlines on night
  night-edge: "#8C93D6"   # borders of controls on night (>= 3:1)
  fog: "#ECEFF8"          # base canvas of light bands (cool, not cream)
  fog-2: "#DDE2F3"
  ink: "#14122E"          # text on fog
  ink-muted: "#46466E"    # secondary text on fog (>= 7:1)
  ping: "#9AA8FF"         # calm / healthy / live signal (on night)
  ping-deep: "#3A49D6"    # same role on fog
  flare: "#FF8A3D"        # the anomaly you are hunting, and the primary action (on night)
  flare-deep: "#A63B05"   # same role on fog
  rose: "#FF5C7A"         # halt and fault only (on night)
  rose-deep: "#B3173B"    # same role on fog
  spectrum: "#B8FFE0"     # radar spectrum bars. The e2e tests count these pixels, so no blend of white with `ping`/`flare` may equal it

typography:
  display:
    family: "Anybody Variable"       # width axis 50-150%, weight 100-900
    use: "Hero and section headings. The hero headline's width follows the live audio level."
  body:
    family: "Instrument Sans Variable"
    use: "All reading text. 17px / 1.6, lines under 70 characters."
  mono:
    family: "JetBrains Mono Variable"
    use: "Code, numbers, key caps. Ligatures off so === stays ==="

principles:
  - "One idea: the ping. Rings, waves and the widening headline are all the same sonar metaphor. Nothing else moves on its own."
  - "Say what it is before showing what it does. Every section answers one plain question: what, for whom, how, try it."
  - "Dark bands are where EchoTrace listens (the live demo). Light bands are where it explains."
  - "Motion that answers an action (a press, a scroll position) is welcome. Idle motion is limited to the ambient rings and the wave dividers, and it stops for reduced motion."
  - "Different content gets different shapes. No row of identical cards, no single border radius: pills for actions, near-square for data, one full-window shell for the workspace."
  - "Colour never carries meaning alone. A hollow ring or a filled disc marks mode state; hotspots also get a dashed bar and a label."
  - "Reveal animations move things (transform) but never fade text, so contrast is always measurable."
  - "Performance is part of the design: ambient effects may only animate `transform` or `opacity` on small layers. Measure frame time while audio plays (target 60 fps) before adding any."
  - "Scrolling belongs to the visitor. Components may scroll their own container, never the page (an early tree-grid `scrollIntoView` dragged visitors from the hero to the demo)."

sources:
  - "Aceternity UI: spotlight hover, magnetic button, sticky-scroll story"
  - "Magic UI: marquee, number ticker (its border beam was tried and dropped; it cost frame rate)"
  - "React Bits: text that responds, drifting backgrounds"
  - "Raycast: keyboard-first chrome, command palette"
  - "ElevenLabs (awesome-design-md): audio brand that lets atmosphere and light type carry the identity"
  - "Radix UI (accordion, dialog) and cmdk: accessible primitives"
  - "Motion: scroll-linked and in-view animation"
  - "lucide-react: icons"
---

# EchoTrace design language

## Page order

1. **Hero (night).** What it is in one line, a plain explanation, one button that plays a real bug and its fix, and a quiet link down the page. No workspace or upload buttons here; those live in Try it.
2. **What it does (fog).** The mechanic analogy and four sounds: healthy hum, wasted-work buzz, climbing pitch, stop chime.
3. **Who it is for (night).** Blind and low-vision developers, anyone who wants to spot slow code, teams that use Kiro.
4. **How it works (fog).** Three real steps, with the left column pinned while the pictures scroll.
5. **Try it (night).** A short guide, then two buttons: **Open the workspace** and **Upload a file**, plus three story cards that open the workspace with that story selected.
   The demo itself is not on this page; it is the workspace (below).
6. **Use it without a mouse (fog).** Keyboard map, numbers, and what it reads.
7. **Questions (night).** Plain-language FAQ, then the footer.

## Components

| Component | Behaviour |
|---|---|
| Hero radar | A canvas sonar: a sweeping beam, expanding pings and labelled blips (one amber hotspot). While audio plays the rings and a waveform ring follow the analyser. It pauses when off screen; reduced motion draws one still frame. |
| Wide headline | `font-stretch` and weight follow the audio RMS through a CSS variable set by one rAF loop. |
| Magnetic button | Hero button drifts toward the pointer. Off for reduced motion. |
| Spotlight | A soft radial glow follows the pointer across tiles and rows. |
| Wave divider | An SVG sine edge between bands drifts slowly. Decorative, `aria-hidden`. |
| Marquee | Slow ribbon of the formats EchoTrace reads. Pauses on hover and focus, static for reduced motion. |
| Number ticker | Counts up once in view; the final value is what a screen reader gets. |
| Workspace | The whole demo is one full-window Radix dialog (`#workspace` in the URL, so Back and Forward work and a link opens it directly). It is laid out like an instrument, not a page: a header (brand, the **Program** list, **Run trace**, **Play sound**, **Stop**, **Export bugfix.md**, **Close workspace**), the sound track across the top, two columns (the Finding over the Source code on the left, the Call tree over the Views on the right) and a status bar along the bottom (captions, listening switches, Python engine). From 1240 x 600 px everything is on one screen and only the panes scroll; the E2E suite checks 1280 x 680, 1366 x 657, 1440 x 900, 1536 x 770 and 1920 x 950. Focus is trapped inside and the story page is hidden from assistive technology; Escape or Back closes it and focus returns to the button that opened it. Work (trace, program, toggles, audio engine, Python engine) lives in the page, not the dialog, so it survives closing and reopening. While it is open the story page is `visibility: hidden` and the hero's canvas loop stops: a hero still drawing behind it pushed the audio-synced cursor to 37-51 ms against a 32 ms limit. |
| Sound track | Every sound of the run as an SVG strip: time left to right, pitch low to high on a log scale. Healthy calls are small blue notes, deeper calls brighter blue, a hotspot is a row of amber pulses drawn exactly as `scheduleCues` plays them, and a halt is a falling red line on a red band. Notes are at least 3 px wide, so a 45 ms pluck in a long run can still be seen and clicked. While sound plays a playhead follows the audio clock (`engine.elapsedMs()`, one transform per frame, no React render); with reduced motion it steps from sound to sound. After a comparison the track keeps both runs, with a dashed line at the 300 ms gap and Run A / Run B labels. Clicking a note selects its call (bringing its run on screen first), says it and plays it, and a hover tooltip gives its caption. For assistive technology the strip is one `role="img"` whose label says what it shows ("8 sounds over 4.7 seconds, 7 hotspot bursts"); the call tree is the operable view. The bar above it reads out the frame that is sounding or selected. |
| Views | WAI-ARIA tabs beside the call tree: Sonar, Flame view, Compare, Transcript, Open a file and Guide. Left and Right (and Home and End) move between them and show them at once; only the shown tab is in the Tab order, and Tab moves into its panel. Every panel stays mounted and the others are `hidden`, so the sonar keeps drawing, the drop zone keeps its paste listener and the transcript keeps its history. A comparison opens Compare by itself, and the Ctrl+K palette has a "Show ..." action for each view that also focuses its tab. The shown tab has white, heavier text and an orange underline, never colour alone. |
| Status bar | Along the bottom edge: a "Captions" tag, the caption line (the workspace's only polite live region, two lines at most), the three listening switches and the Python engine status. Each switch is a hollow ring (off) or filled disc (on), its name on one line, and its key as a small cap on the right, exposed through `aria-keyshortcuts` rather than in the name. On phones it scrolls with the page and its last row clears the docked actions. |
| Scrollbars | Every scroller has a transparent track, no arrow buttons and a slim rounded thumb (`#5d63a8` on night, 3:1 or better). Chrome, Edge and Safari read the `::-webkit-scrollbar` rules; only browsers without them get `scrollbar-width` and `scrollbar-color`, because Chrome ignores the WebKit rules on an element that sets the standard ones. While the workspace is open the story page's scrollbar is hidden. |
| Flame view | Bars stretch to the view's width with a fixed 26 px row height, and bars wide enough to read carry their names (white on calm bars, dark on amber and coral). The caption says what the picture shows: the culprit's share of the work and how much of it is its own code. Selecting a bar selects that call in the tree. |
| Finding pane | Before a run it names the program in plain words and says what to listen for. After a run: the summary sentence, **Go to the culprit**, and four facts (steps of 5,000, deepest call, hotspots, status as a word and a colour). What is newest comes first: a run or import error (the import error is `role="alert"`) and, when the program or the code has changed since the run, a note saying the result is from the last run of the other program and to press Run trace. A dropped file is imported even while Open a file is not shown, so its result and its errors are reported here, where they are always on screen. The Worker restart count appears only once the watchdog has restarted a Worker. |
| Panes | The panes are divided by 1 px hairlines (the grid gap shows the line colour behind them), not by boxes inside boxes. Each has a heading row, then content. Inset surfaces (sound track, editor, call tree, drop zone) are darker than the pane so data reads as a well. |
| Narrow screens | Below 1240 px wide or 600 px tall the workspace is one scrolling column in reading order: header (sticky, with the program on its own row), sound track, finding, code, call tree, views, status bar. Below 900 px the four actions dock at the bottom of the screen and the status bar clears the dock; below 560 px Stop and Export show only their icons (and keep their accessible names), and below 360 px Run and Play drop their icons so their words fit. Close shows only its icon at 1440 px and below, and keeps its name. |
| Launch panel | The Try-it section: guide steps, **Open the workspace**, **Upload a file** (the visible button opens a visually hidden native file input) and three story cards. A paste or a dropped file anywhere on the story page opens the workspace with it imported. |
| Python status pill | Only in the workspace status bar. The navbar and the story page carry no engine status. Only the state word is in its polite region ("Warming", then "Ready" or "Offline"); the stage percentage is shown but not read. |
| Go to the culprit | A primary button in the Finding pane, and a palette action. It opens the culprit's branch, makes it the active row, moves keyboard focus into the call tree, plays its sound and reads its line of code. Shown only when a run has a culprit; in Eyes-Free mode its label drops the name. |
| Call tree columns | Frame, Line, Depth, Hotspot / Ticks, Status. Bare numbers carry visually hidden words (line, depth), so a row read aloud is a sentence: "priceCart line 11 depth 2 Hotspot 6 ticks Hotspot" (and "1 tick", not "1 ticks"). In the workspace the indent is 12 px a level, capped at 42% of the frame column, so a frame twelve calls deep (Hunt 3) keeps room for its name. |
| Narration | While a sound plays, the live region says only what is playing ("Playing Run A, the slow shopping cart", then "Now Run B ..."), and the result once the sound ends, in words rather than arrows. Stop cancels the result. Per-call hotspot captions go to the Transcript view, once per frame and run. The live region is the caption line in the status bar, always on screen: a live region inside a hidden tab panel would not be heard. It shows two lines; the Transcript keeps the full text. |
| Story-page announcer | A visually hidden polite region in `main`. It takes announcements only while the workspace is closed (the workspace has its own region), so the hero and the Hear-it tiles are narrated for a screen reader. |
| Sticky steps | The step list stays pinned; the active step follows scroll position (`aria-current="step"`). |
| Command palette | `Ctrl+K` (or `Cmd+K`): jump to a section or run an action. cmdk inside a Radix dialog. |
| FAQ | Radix accordion. |

## Accessibility rules this design must keep

- One `h1`; headings never skip a level. Landmarks: banner, main, contentinfo.
- Every interactive element is reachable and operable by keyboard with a visible focus ring (3px, 2px offset).
- Text contrast at least 4.5:1 on both band colours. Control borders at least 3:1.
- Decorative graphics are `aria-hidden`. Anything that animates respects `prefers-reduced-motion`.
- The workspace is a modal dialog: named, focus-trapped, closes on Escape, hands focus back. B, S and M only act while it is open. NVDA and JAWS take single letters in browse mode, so every letter action also exists as a button and in the Ctrl+K palette, and the guide says so.
- Speech never covers the sound for long: during playback the live region gets one short line as the sound starts and the result after it ends.
- A live region never sits inside a panel that can be hidden (a tab, a collapsed section): the workspace's caption line is in the status bar, and import results are reported in the Finding pane.
- Forced colours (Windows High Contrast): any state drawn with a background (a pressed toggle's disc, the active call-tree row, the highlighted source lines) is redrawn with system colours (`Highlight`, `HighlightText`).
- The live demo's test ids and element ids are a contract with `tests/e2e`; do not rename them.
