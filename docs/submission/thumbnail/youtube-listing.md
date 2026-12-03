# YouTube listing: EchoTrace demo video

## Title (73 characters)

```
EchoTrace: Hear the Bug in 4 Seconds | Acoustic Code Sonar (Kiroween 2026)
```

## Description

```
EchoTrace turns running code into sound and a sonar radar. Healthy code hums softly, an N+1 loop buzzes, and a crash or infinite loop ends in a stop chime. Play Run A vs. Run B and hear the bug disappear after the fix. Built with Kiro for Kiroween 2026.

Try it (free, runs in your browser, nothing uploaded): https://echotrace-7yf.pages.dev
Source code (MIT): https://github.com/sagarrathi16/echotrace

#Kiroween #Kiro #Accessibility #DeveloperTools
```

## Files

| File | Use |
|---|---|
| `thumbnail.png` | Upload to YouTube (1280x720, PNG, under the 2 MB limit). |
| `thumbnail.html` | Editable source. Fonts are bundled in `fonts/` (Anybody and JetBrains Mono, both SIL OFL). |

## Re-export the PNG after editing the HTML

Run from the repository root:

```
node -e "const {chromium}=require('@playwright/test');const path=require('path');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});await p.goto('file:///'+path.resolve('docs/submission/thumbnail/thumbnail.html').replace(/\\\\/g,'/'));await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:'docs/submission/thumbnail/thumbnail.png'});await b.close()})()"
```
