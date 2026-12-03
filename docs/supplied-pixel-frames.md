# User-supplied scene frames

The live `PixelPablo` component now uses `SuppliedPixelIdle` while idle. This plays
the two frames from `Two-Frame Pixel Typing Animation.png` when the lamp is on and
`Unlit Lamp Typing Animation Sprites.png` when it is off. Theme changes play all
five frames from `lamp-on-sprites.png` or `lamp-off-sprites.png`, left to right,
at 180ms per frame, then return to typing (450ms per frame).

The alternative forward-looking `Pixel Art Typing Desk Animation Sprite Sheet.png`
is not used. No artwork was regenerated. The four source sheets remain untouched.
Runtime WebP frames in `public/images/supplied-pixel/` are extracted cells with
transparent margins trimmed and bounds normalized to 256×240 using nearest-neighbor
sampling. Normalization compensates for different cell proportions in the supplied
sheets; original source files retain their original dimensions.

Rapid theme changes finish the current lamp sequence before playing the next.
Offscreen/hidden scenes stop scheduling frames. Reduced motion displays the static
typing pose matching the theme. Clicking unmounts the idle player and cancels its
timer, then runs the **original** laptop-turn and zoom sequence, as requested.
The old/new artwork therefore changes at the start of the click transition until
matching laptop-turn frames are supplied.

Backup: `backup/before-user-supplied-frames-20261203`. Restore the original live
scene by saving any later edits, then running:

```sh
git restore --source=backup/before-user-supplied-frames-20261203 -- src/components/pixel-pablo.tsx
npm run build
git add src/components/pixel-pablo.tsx
git commit -m "Restore original pixel frames"
git push
```
