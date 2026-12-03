# Pixel figure backup and restore

The original component, shared styles, typing animation, laptop-turn frames, and
Projects zoom/navigation are preserved in Git tag
`backup/about-pixel-before-idle-lighting-20261203`, at commit
`1e8372a2192bfbf7d10e14108c173b543c5ef8f8`. The tag was created before edits on
`feature/about-pixel-idle-lighting`. No original PNG assets were changed.

To inspect the complete original version in a separate checkout:

```sh
git fetch origin tag backup/about-pixel-before-idle-lighting-20261203
git worktree add ../portfolio-pixel-backup backup/about-pixel-before-idle-lighting-20261203
```

To restore the original behavior on your current branch, first commit or stash any
local edits to these two files, then run:

```sh
git restore --source=backup/about-pixel-before-idle-lighting-20261203 -- src/components/pixel-pablo.tsx src/app/home.module.css
git diff -- src/components/pixel-pablo.tsx src/app/home.module.css
npm run build
git add src/components/pixel-pablo.tsx src/app/home.module.css
git commit -m "Restore original About pixel figure"
git push
```

The stylesheet is shared: restoring it also restores its other rules to the backup
version. If later changes have accumulated there, revert the enhancement commit
instead so Git can preserve unrelated edits or flag conflicts for review.

The enhancement uses the existing Motion dependency and original PNG pixels for a
random look-up or seated stretch after 15–45 seconds of typing. Each gesture takes
2.8–3.4 seconds, returns to typing, then schedules a fresh delay. Offscreen or
hidden scenes and reduced-motion preferences cancel idle work. Clicking either
Projects link cancels the idle gesture before the original turn/zoom sequence.
Theme lighting uses static CSS gradients and the existing document theme.
