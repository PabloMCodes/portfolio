# User-supplied scene frames

## Hello World coding

`StoryCoding` plays the four frames from `Hello World Coding Celebration.png`
to the right of “From curiosity to code,” stacking below the copy on mobile.
Frames advance every 1,400ms while visible, pause offscreen and in hidden tabs,
and display the first frame for reduced motion. The source sheet is unchanged.
The lossless `supplied-pixel/hello-world.webp` atlas has four 250×340 cells.
Each original 543×724 cell is cropped at (20, 24) to 500×680, then reduced with
nearest-neighbor sampling. Alpha values ≤16 are cleared to remove faint background
noise; all frames retain shared desk alignment and room for the celebration marks.
`backup/before-hello-world-story-20261203` preserves the previous story layout.

## Story wave

`StoryWave` displays the four outfits from `Retro Pixel Wave Sprite Sheet.png`
beside “Learning to show up.” Frames play in reading order every 1,800ms while
visible; hidden tabs and offscreen content pause, and reduced motion holds frame
one. The sprite sits left of the copy on desktop and above it on narrow screens.
The original sheet is preserved. The runtime atlas `supplied-pixel/story-wave.webp`
contains four 170×310 cells, cropped from the 2×2 source with 340×620 bounds at
cell-relative x offsets 140, 105, 140, 110 and y offset 0. Nearest-neighbor sampling
preserves the pixel art; alpha values ≤16 are cleared to remove stray transparent
background noise. `backup/before-story-wave-20261203` preserves the previous section.

## Desk pothos

`DeskPothos` places `pothos_growth_no_shadow.png` on the left desk corner and appends
the three new growth stages from `pothos_extension_preview (1).png` (its first cell
repeats the original last frame). Eight cells are aligned by pot center and packed
into the lossless 560×106 runtime atlas `public/images/supplied-pixel/pothos-growth.webp`.
Both source sheets are unchanged; the extension's flat #262626 preview background
is transparent in the runtime atlas. The pot stays fixed while the vine advances
every 3,500ms, looping after frame eight.

Each cell has a wider, taller canvas to preserve the left leaves and longer vine.
Original crops are 350×530 at `(potCenter - 190, 185)` for pot centers
250, 675, 1092, 1514, 1933. Extension crops are 350×530 at `(6 + 435 * frame, 20)`
for frames 1–3. All are reduced to 70×106 with nearest-neighbor sampling. CSS
compensates for the additional nine pixels of left padding so the pot's displayed
size and desk position remain unchanged as the scene scales.

Growth stops offscreen or in a hidden tab; reduced motion displays the first frame.
The plant remains present during lamp toggles and laptop turns, and does not block
clicks. `backup/before-desk-pothos-20261203` preserves the scene before this addition.
The five-frame version is saved at `backup/before-pothos-extension-20261203`.
To restore it, restore `desk-pothos.tsx`, `desk-pothos.module.css`, this document,
and `public/images/supplied-pixel/pothos-growth.webp` from that tag, then build,
commit, and push.

## Character frames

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
timer, then runs the supplied five-frame laptop-turn sequence and zoom.
`ChatGPT Image Dec 3, 2026, 04_58_33 PM.png` supplies the lamp-on sequence;
`ChatGPT Image Dec 3, 2026, 04_58_59 PM.png` supplies the lamp-off sequence.
Both are extracted left-to-right and normalized in the same way as the idle frames.
The lamp state actually visible at click time selects the sequence, even mid-toggle,
and remains fixed through the turn. The zoom origin matches the new front-facing
laptop screen. Source sheets and all original artwork are untouched.

The pre-turn-update checkpoint is `backup/before-supplied-laptop-turn-20261203`.
To restore just the temporary original turn, restore both `pixel-pablo.tsx` and
`supplied-pixel-idle.tsx` from that tag, build, commit and push.

Backup: `backup/before-user-supplied-frames-20261203`. Restore the original live
scene by saving any later edits, then running:

```sh
git restore --source=backup/before-user-supplied-frames-20261203 -- src/components/pixel-pablo.tsx
npm run build
git add src/components/pixel-pablo.tsx
git commit -m "Restore original pixel frames"
git push
```
