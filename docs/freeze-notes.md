# Notes on the freezing, 26 December 2026

**Status:** cause not found. It came back after the first three changes below. After the fourth, one recorded session of 95 minutes had no freeze, which is promising but not proof.

## What was reported

The page froze a few times on a desktop computer, soon after the solids replaced the menu. It happened after going through the places and switching between the sky and birth chart, and yin and yang. No reading had been cast.

### Second report, later the same day, after the three changes

- **Browser:** Firefox, with the wheel open in one tab and two other tabs on ordinary pages.
- **Length:** 2 to 3 seconds, then it recovered by itself. There was no "not responding" question this time, unlike before.
- **Last click:** the octahedron, to begin a cast. Before that: looking at points in the birth chart, writing a journal entry for a natal planet, then showing each of the chart's patterns on the wheel.
- **Not known:** whether the other tabs or the desktop froze too, which place was showing, and how long the page had been open.

The question about waiting may have been Hyprland's own dialog, which is switched on here and appears after five missed checks. If so, the earlier freezes stopped all of Firefox, not just the page, and this one was too short to bring it up.

### Third report, the same evening

- **Length:** 8 to 9 seconds, in Firefox. Another tab did not respond to a click, and the desktop's "not responding" question then appeared. So all of Firefox was stuck, not just the page.
- **Nothing was being clicked:** the page had been left alone since the second freeze, showing on the main monitor with the cast page open and waiting for a question. With that page open the solids' canvas covers the whole window and is drawn on every frame.
- **Not recorded:** the script below was not running yet. Test copies of Firefox may have been using the graphics card at the time, which could have played a part.

### A recorded session after the fourth change, 17:04 to 18:39

- **No freeze:** the script saw none of Firefox's main or drawing threads stuck for 0.4 seconds or more, nor the desktop. The time included leaving the page alone, a whole reading, and leaving the cast page open.
- **Two short pauses, 0.3 and 0.2 seconds:** both came on the first visit to a place (the asteroid, then the desert), while the page's own code built it. These are the known first-visit pauses, not the freeze.
- **Memory:** Firefox's main process grew from about 1.2 GB to between 1.9 and 2 GB, mostly steadily, even while little was happening. Graphics memory did not keep growing. Whether the wheel causes this, or it has anything to do with the freezes, is not known.

## Recording the next one

1. In a terminal, in the project folder, run `python3 tools/freeze-log.py --profile` and leave it open. It watches Firefox from outside, for example whether its main thread, its drawing threads or the whole computer stopped. If Firefox stops for a second or more, it also asks Firefox for a recording of its own code.
2. Open the wheel with `#log` at the end of its address. It then notes each click and pause, but nothing typed, and shows a **Save log** button. It stays on in that browser until the address ends in `#nolog`.
3. After a freeze, choose **Save log**, then stop the script with Ctrl+C.

That leaves up to three files: the script's in `freeze-logs/`, and the page's log and the Firefox profile in the downloads folder. The profile holds the addresses of open tabs, so do not post it in public. Saving it makes Firefox pause for a few seconds, which the script marks as its own doing.

In the page's log, a long "drawing" and a long "script" time together mean the page or all of Firefox was stuck. A long "drawing" time alone means the page was free and only the picture was held up.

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

### After the second report

Firefox 162 at 2560 pixels wide, on the plain, in runs of about a minute. "Off-screen window" is a real Wayland window on a virtual KWin display, so Hyprland itself was not part of the test.

- **The reported steps, replayed:** twice hidden and once in an off-screen window. No freeze; opening the cast page never took longer than one ordinary frame.
- **Enlarging the solids' canvas to the whole window, which that click does:** 400 forced times in 36 seconds, with no pause over 33 ms.
- **Steady load:** Firefox's thread for WebGL commands (`CanvasRenderer`) kept about 40 to 50% of a processor core busy with nothing moving. The version before the solids (`23ca537`) used about 50%, and the solids alone about 7%. So this load is the wheel's, and older than the solids.
- **Not redrawing the shadow map:** the graphics card went from about 64% to 59% busy (about 38% of that was other programs). It did not lower the processor load.

## What was changed

1. `moveSky()` in `src/space.js` made a new graphics buffer for the lines to the planets on every frame. It now reuses one. This was older than the solids.
2. `frame()` in `src/space.js` rebuilt the full-screen canvas whenever the place changed or a page opened or closed. It now does so only when the window changes size.
3. `paintStone()` in `src/solids.js` drew the solids on a see-through layer over the whole window. It now covers only their strip, unless one has come forward.

4. After the second report, `tick()` in `src/space.js` draws the wheel about 20 times a second when only mist, cloud or stars are drifting, and every frame otherwise. Shadows are drawn again only when the wheel turns or the place changes.

The first three, at 2560×1440 in Firefox: the graphics card went from about 60% busy to 54%.

The fourth, at 2560×1440 with nothing moving, averaged over 4 to 5 seconds each. The graphics card's figures include other programs.

| | WebGL thread, of a core | Page's own code, of a core | Graphics card |
|---|---|---|---|
| Plain, before | 30% | 5% | 41% |
| Plain, after | 19% | 3% | 33% |
| Moor, before | 47% | 6% | 60% |
| Moor, after | 25% | 3% | 37% |

The page's own code is the small part, so rewriting it in another language would gain little.

## Ruled out

- **The leftover buffers alone:** a half-second pause came after they were fixed.
- **Rebuilding the canvas:** about 600 forced rebuilds caused no pause.
- **Enlarging the solids' canvas alone:** 400 forced times caused no pause.
- **Firefox's own background downloads:** a pause came with them blocked.

## Where to look next

- Run the version before the solids and the current one for ten minutes or more each, in a visible window, several times.
- Find out whether Firefox's main process also grows without the wheel open.
- Record a real freeze on this desktop, as above, since the replays have not brought one on.
- Build places ahead of time or in smaller steps, to shorten the first-visit pauses.
