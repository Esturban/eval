# AI Agent Implementation explainer, motion v2

Silent 31.7 s motion render of the 8 approved stills (../stills, ../index.html), with a 3D depth pass.

## Re-render

```
(cd content-motion/ai-agent-implementation-explainer-30s && npm ci && npx playwright install chromium-headless-shell)
node content-motion/ai-agent-implementation-explainer-30s/v2/render-video.cjs
```

Writes explainer-4x5.mp4 (1080x1350), explainer-9x16.mp4 (1080x1920), frames/ (one settled frame per beat taken from each MP4, plus the contact sheets) and check-output.txt. Exits non-zero if any check fails. Needs ffmpeg, ImageMagick and the Playwright headless shell. The first command installs the pinned Playwright and that shell; run it once.

## How it works

- render-video.cjs opens ../index.html (the approved stills page, unchanged), injects motion.js, seeks every frame at 30 fps and pipes PNG screenshots into ffmpeg (H.264, yuv420p, faststart, no audio track).
- motion.js reuses the page's own BEATS geometry, palette, type and drawing functions, so nothing is redesigned. It splits each beat into four depth layers: background (the dimmed old handoff in beat 2), graphics (cards, connectors and their labels), caption (supporting line, CTA) and headline.
- Each beat opens with one camera move. The layers start apart in Z under a 2000 px perspective and settle together on a critically damped spring (no overshoot) in 1.5 s. Graphics assemble top to bottom (16 px rise). Connectors wait for the cards they join. Beats 1 to 7 end with a 0.3 s depth exit that fades the beat to 19 percent; the next headline is already visible on its first frame, so no seam shows a blank frame and no two message blocks are ever fully visible together.
- Every settled frame is checked against the approved still: the HTML frame within antialiasing, and the MP4 frame at PSNR 38 dB or better. Each beat must also hold fully static for at least 1.5 s (all hold 1.8 s or more).
- 9:16 is a recomposition, not a crop: the art is scaled 0.97 and centred (equal 120 px side margins, right edge at x 960, clear of the action rail). 0.97 is the ceiling: the diagrams already span the full 864 px approved width, so a larger scale would cross x 120 to 960. On every beat the message block and the diagram are stacked 150 px apart and the whole stack is centred between the top UI (y 250) and the bottom caption zone (y 1500). Labels stay at 46 px or more (15 px at 360 px wide). render-video.cjs checks the stack gap and the ink bounds of every settled 9:16 frame.

## Beats

| # | Time | Camera move | Beat motion |
|---|---|---|---|
| 1 | 0.0 to 4.1 s | dolly in | headline and cards on screen from frame 0; supporting line at 0.8 s; AI agent card rises in at 1.2 s |
| 2 | 4.1 to 7.9 s | orbit in from the right | tool cards and the lane pill assemble, then the stubs and the agent path draw and the work item slides into place; the dimmed old handoff shows last |
| 3 | 7.9 to 11.8 s | tilt down | candidate tasks settle one at a time, then the selection badge lands on Ticket triage |
| 4 | 11.8 to 15.7 s | crane up | tool tiles, then the workflow card; the agent path draws from Read to Route, then Route lights |
| 5 | 15.7 to 19.6 s | orbit in from the left | three work items arrive in sequence, the first is approved, then the Approve button lands |
| 6 | 19.6 to 23.4 s | push in | rail draws, Audit, Build and Test step in, the 2 to 6 week window draws, Go live lands last |
| 7 | 23.4 to 27.2 s | orbit in from the right | the By hand column arrives first, then the AI agent column row by row |
| 8 | 27.2 to 31.7 s | settle onto the CTA | name, CTA, benefit line, then the four-stage path; static 3.0 s final hold |

The CTA has no link on screen: the post caption must carry it.
