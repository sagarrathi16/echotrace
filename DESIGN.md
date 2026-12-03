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
| Workspace (dashboard) | The whole demo is one full-window Radix dialog (`#workspace` in the URL, so Back and Forward work and a link opens it directly). It is laid out like a working tool: a header across the top (brand, current program, **Run trace**, **Play sound**, **Stop**, **Export bugfix.md**, **Close workspace**), a section sidebar on the left, and one scrolling canvas. Focus is trapped inside and the story page is hidden from assistive technology; Escape or Back closes it and focus returns to the button that opened it. Work (trace, bug hunt, toggles, audio engine, Python engine) lives in the page, not the dialog, so it survives closing and reopening. While it is open the story page is `visibility: hidden` and the hero's canvas loop stops: a hero still drawing behind it pushed the audio-synced cursor to 37-51 ms against a 32 ms limit. |
| Sidebar | Eight areas (Overview, Program, Code and sonar, Flame view, Call tree, Compare, Transcript, Guide). Buttons, not links, so they never touch the `#workspace` hash. A click scrolls the canvas (never the page), moves focus to the area and marks it `aria-current`; the mark then follows hand scrolling. The current area has a tinted row, heavier type and an orange edge, never colour alone. The foot holds the three listening switches and the Python engine status. The switches are rows like the links above them: a hollow ring (off) or filled disc (on), the name on one line, and the key as a small cap on the right (exposed through `aria-keyshortcuts`). The sidebar is 264 px wide and fits a 1366 x 657 window without scrolling; below 760 px and 640 px of height its rows get shorter. |
| Scrollbars | Every scroller has a transparent track, no arrow buttons and a slim rounded thumb (`#5d63a8` on night, 3:1 or better). Chrome, Edge and Safari read the `::-webkit-scrollbar` rules; only browsers without them get `scrollbar-width` and `scrollbar-color`, because Chrome ignores the WebKit rules on an element that sets the standard ones. While the workspace is open the story page's scrollbar is hidden. |
| Flame view | Bars stretch to the card's width with a fixed 26 px row height, and bars wide enough to read carry their names (white on calm bars, dark on amber and coral). The caption says what the picture shows: the culprit's share of the work and how much of it is its own code. |
| Metric tiles | Steps traced, deepest call, hotspots, run time and status, read straight from the analysis. Empty (`-`) until the first run. Each tile has a coloured edge and a word, so state is never colour alone. |
| Cards | One shape for every panel: a heading row with a hairline, then content. Inset surfaces (editor, call tree, drop zone) are darker than the card so data reads as a well. |
| Narrow screens | Below 1100 px the sidebar becomes one scrolling row of chips under the header (sections, then listening switches, then the engine). Below 900 px the four actions dock at the bottom of the screen, and below 560 px Close and Export keep their accessible names but show only an icon. Wide screens put the program beside the file drop, and the code beside the sonar, from 1240 px. |
| Launch panel | The Try-it section: guide steps, **Open the workspace**, **Upload a file** (the visible button opens a visually hidden native file input) and three story cards. A paste or a dropped file anywhere on the story page opens the workspace with it imported. |
| Python status pill | Only in the workspace sidebar foot. The navbar and the story page carry no engine status. Only the state word is in its polite region ("Warming", then "Ready" or "Offline"); the stage percentage is shown but not read. |
| Go to the culprit | A primary button under the latest finding, and a palette action. It opens the culprit's branch, makes it the active row, moves keyboard focus into the call tree, plays its sound and reads its line of code. Shown only when a run has a culprit; in Eyes-Free mode its label drops the name. |
| Call tree columns | Frame, Line, Depth, Hotspot / Ticks, Status. Bare numbers carry visually hidden words (line, depth), so a row read aloud is a sentence: "priceCart line 11 depth 2 Hotspot 6 ticks Hotspot". |
| Narration | While a sound plays, the live region says only what is playing ("Playing Run A, the slow shopping cart", then "Now Run B ..."), and the result once the sound ends, in words rather than arrows. Stop cancels the result. Per-call hotspot captions go to the visible transcript log, once per frame and run. |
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
- Forced colours (Windows High Contrast): any state drawn with a background (a pressed toggle's disc, the active call-tree row, the highlighted source lines) is redrawn with system colours (`Highlight`, `HighlightText`).
- The live demo's test ids and element ids are a contract with `tests/e2e`; do not rename them.
