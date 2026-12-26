# Notes on the freezing, 26 December 2026

**Status:** cause not found. The page has felt smooth since the three changes below, but none of them is proven to be the fix.

## What was reported

The page froze a few times on a desktop computer, soon after the solids replaced the menu. It happened after going through the places and switching between the sky and birth chart, and yin and yang. No reading had been cast.

## If it happens again

Please note:

1. Which browser was it, Firefox or Brave?
2. How long did it last, and did it recover by itself?
3. Did only the page freeze, or the whole browser or desktop?
4. Was the wheel open in more than one tab or window?
5. Which place was showing, what was the last thing clicked, and how long had the page been open?

Two quick comparisons help too: does it still happen in the other browser, and in the still view (icosahedron, **Switch to the still view**)? The still view also avoids the 3D drawing in the meantime.

To record pauses, press F12, open the Console, paste this and keep using the page. It lists every pause over a tenth of a second:

```js
{let l=0;const f=t=>{if(l&&t-l>100)console.log(new Date().toLocaleTimeString(),Math.round(t-l)+" ms",document.documentElement.dataset.view);l=t;requestAnimationFrame(f)};requestAnimationFrame(f)}
```

Leaving the tab and coming back also shows as one long pause.

## What was tested

Firefox and Brave, hidden and with empty profiles, on Linux with an NVIDIA card. Runs lasted about a minute each, so a problem that takes longer to build up could have been missed.

- **Smoothness:** 60 frames a second in both, apart from the pauses below, which were seen in Firefox.
- **First visit to a place:** a pause of 0.05 to 0.3 seconds while it is built. The version before the solids (`23ca537`) does the same.
- **An occasional pause of about half a second:** seen in four Firefox runs, at 33 to 55 seconds, on places already visited. Other runs of the same kind had none. One was recorded with Firefox's profiler: the whole main process stopped while the graphics driver was carrying out the wheel's WebGL commands. What sets it off is unknown, and so is whether it is a small form of the reported freeze. **It still happened once after all three changes.**
- **The version before the solids:** no such pause, but in one run only, which is too few to clear it or to blame the solids.
- **System log:** no graphics errors, memory shortage or Firefox crashes.

## What was changed

1. `moveSky()` in `src/space.js` made a new graphics buffer for the lines to the planets on every frame. It now reuses one. This was older than the solids.
2. `frame()` in `src/space.js` rebuilt the full-screen canvas whenever the place changed or a page opened or closed. It now does so only when the window changes size.
3. `paintStone()` in `src/solids.js` drew the solids on a see-through layer over the whole window. It now covers only their strip, unless one has come forward.

At 2560×1440 in Firefox, the graphics card went from about 60% busy to 54%.

## Ruled out

- **The leftover buffers alone:** a half-second pause came after they were fixed.
- **Rebuilding the canvas:** about 600 forced rebuilds caused no pause.
- **Firefox's own background downloads:** a pause came with them blocked.

## Where to look next

- Run the version before the solids and the current one for ten minutes or more each, in a visible window, several times.
- Lower the steady load: the wheel's 4096-pixel shadow map is redrawn on every frame, and the wheel is drawn even when nothing is moving.
- Build places ahead of time or in smaller steps, to shorten the first-visit pauses.
