# Pixel workspace rebuild

## Original face correction

The generated atlas face was rejected. The rendered head now comes directly from
the unchanged `public/images/pablo-pixel-laptop.png`, cropped in CSS at
`(54, 7)–(97, 55)` including collar overlap. The atlas's head region is masked out
in every pose. Separate hand silhouettes remain in front of the original head
during stretching, scratching and sipping. Small head transforms reuse the same
original pixels; do not regenerate or replace this face in future asset updates.

This correction preserves the workspace, controller, matcha, lamp and navigation.
Its checkpoint is `backup/pixel-workspace-before-face-correction-20261203`
at commit `6df652090397a842c1622ea9319ece89e2d68567`. The earlier backup below
still restores the entire pre-rebuild scene. No image files changed for the face
correction. The production build and desktop/mobile browser interaction checks
were rerun, and the idle, scratch, stretch and sip compositions visually inspected.

## Backup and restoration

The checkpoint **before this rebuild** is tag
`backup/pixel-workspace-before-rebuild-20261203`, commit
`cdd04f670dce133a18f38d660b216c7b387c2762`. Work began on
`feature/pixel-workspace-rebuild` after creating that tag.

The entire old implementation is also still in the working tree, unchanged:

- `src/components/pixel-pablo.tsx`
- Its styles in `src/app/home.module.css`
- All original `public/images/pablo-pixel-*.png` files

The About page is the only integration point. To restore the previous scene AND
its layout, first commit/stash any later edits to the About page, then:

```sh
git fetch origin tag backup/pixel-workspace-before-rebuild-20261203
git restore --source=backup/pixel-workspace-before-rebuild-20261203 -- src/app/about/page.tsx
npm run build
git add src/app/about/page.tsx
git commit -m "Restore previous About character scene"
git push
```

The new files can remain unused; this restores the old import, component and
layout without rewriting Git history. To inspect the full checkpoint separately:

```sh
git worktree add ../portfolio-before-workspace backup/pixel-workspace-before-rebuild-20261203
```

The still-earlier tag `backup/about-pixel-before-idle-lighting-20261203` preserves
the original version before the first idle/glow enhancement.

## Changed and added files

- `src/app/about/page.tsx`: selects the replacement; applies an About-only layout
  class with a smaller introduction/portrait gap.
- `src/components/pixel-workspace.tsx`: scene rendering, Motion transitions,
  theme/visibility/reduced-motion listeners, accessible Projects links and zoom.
- `src/components/pixel-workspace.module.css`: fixed scene layers, responsive sizing,
  theme lighting and About layout override. Desktop scene is approximately 32%
  taller than the old maximum size; mobile sizing fits the available width.
- `src/components/pixel-workspace-machine.ts`: cancellable state controller.
- `src/components/pixel-workspace-machine.test.mjs`: deterministic state tests.
- `public/images/pixel-workspace/poses.webp`: transparent 736×536 atlas; 4×4 grid
  of 184×134 cells, decoded before animations start. One shared image request.
- `public/images/pixel-workspace/matcha.png`: transparent 13×12 cup, animated
  separately to keep its dimensions constant throughout the sip.
- This document: backup, implementation, assets, generation and validation notes.

No dependencies, global theme code, original assets, original component, shared
stylesheet, portrait, or biography content were changed.

## Animation system

States: `typing`, `look`, `stretch`, `think`, `matcha`, `lamp`, `turn`, `zoom`.

One controller and one timeout own the scene's sequence. Typing is the resting
state, with a subtle Motion hand loop. After 15–45 seconds, a uniformly random
idle action plays; the previous action is excluded to avoid immediate repeats.
Each action includes its return poses, then starts a fresh random delay.

- **Look:** short upward pause, then typing (2.35 seconds).
- **Stretch:** raise shoulders/arms, hold briefly, relax (2.65 seconds).
- **Think:** hand to hair, small scratch, lower hand (2.55 seconds).
- **Matcha:** reach, lift, sip, lower, set down, type (3.95 seconds).
- **Lamp:** reach the switch, change light at contact, return (1.25 seconds).
- **Projects:** grip laptop, edge, almost facing, present, then 600ms zoom and
  navigation. Repeated activation cannot schedule duplicate navigation.

Theme changes queue behind an active idle action and are reconciled before the
next idle delay. Rapid toggles use the latest theme. Navigation cancels the active
sequence and takes priority over every other state. Unmounting cancels timers,
zoom animation, and observers. Returning from Projects initializes the scene again.

When hidden or offscreen, the sequence pauses with its remaining time and pose;
it resumes when visible. Reduced motion disables idle/typing/reach animations,
applies lamp lighting directly, and retains ordinary accessible link navigation.

Only upper-scene pose layers crossfade; desk, legs and lamp are fixed layers.
The cup is a single independently moving image. Static transparent radial
gradients provide screen and lamp light, with no canvas, WebGL or animation loop.
The scene reuses the site's current `data-theme` and colors.

## Atlas frame map

| Cells | Content |
| --- | --- |
| 0–1 | Neutral typing and alternate hands |
| 2–3 | Look-up / hold |
| 4–5 | Stretch / hold |
| 6–7 | Thinking / head scratch |
| 8–10 | Cup reach, lift, sip (cup is a separate sprite) |
| 11 | Lamp switch reach |
| 12–15 | Grip, edge, almost turned, present laptop |

## Asset generation

Used the built-in image-generation tool, with the original
`public/images/pablo-pixel-laptop.png` as the identity/style reference. The layout
mockup guided scale and workspace composition, not the illustration style.
The atlas was padded to an even grid, sampled with nearest-neighbor to the logical
pixel dimensions and encoded as lossless WebP. The cup was extracted from the
second pass and sampled to its native pixel size. Original files were never edited.

Prompt set:

1. **Identity-preserving atlas:** Production pixel-art animation atlas referencing
   the original PNG. Preserve the same face, wavy black hair, navy rolled-sleeve
   button-down, tan trousers, brown shoes, dark chair, amber desk, gray laptop,
   three-quarter perspective, proportions and crisp detailed pixel clusters.
   Transparent 4×4 equal-cell atlas with the sixteen poses listed above. Expand
   the desk rightward with only a pale sage matcha cup and compact blue/brass desk
   lamp. Lock camera, desk, chair, feet, props and lighting across all frames.
   No labels, borders, extra props, backgrounds or baked glow.
2. **Atlas correction:** Preserve all sixteen poses and the original identity.
   Remove duplicate cups from lift/sip poses; use exactly one cup at a fixed desk
   position in resting poses. Remove all baked lamp beams/halos; lamp off and
   background transparent. Match the original crisp pixel style and align all
   stationary objects and scene padding.
3. **Separate cup:** Remove every cup from all sixteen cells, including held cups,
   reconstructing only the small covered areas. Keep hands posed as if gripping
   the cup in reach/lift/sip frames. Preserve all other pixels, poses, objects,
   framing, palette, grid and alpha. Animate one separate cup sprite in code.

## Validation

Run the controller tests without adding dependencies (Node 22+):

```sh
node --experimental-strip-types --test src/components/pixel-workspace-machine.test.mjs
npm run build
```

The seven controller tests cover every idle, timing bounds, no immediate repeats,
queued and rapid theme changes, navigation priority, duplicate clicks, visibility
pausing, cleanup and reduced motion. Browser checks cover light/dark mode, actual
theme toggling, all four idle actions, cup placement, desktop, 375px/320px mobile,
turn/present/zoom/navigation, return from Projects, offscreen pause/resume, and
reduced-motion keyboard navigation. The existing unrelated `PersonalStory`
hydration warning remains outside this rebuild's scope.
