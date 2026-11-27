# Highlighter

A working reference of 20 motion patterns for websites that do something, built to lift into client and portfolio
projects. Every pattern is live on one page, with a card saying when to use it, what it weighs and where its code is.

Stack: Astro 7 · GSAP 3.15 (ScrollTrigger, SplitText) · Lenis · three.js (loaded only near the 3D sections).

| # | Pattern | Code | Use when |
|---|---|---|---|
| 01 | Scroll film | `src/patterns/frames.js`, `scrollfilm.js` | one continuous move tells the story; the visitor plays it |
| 02 | Reel index | `src/kit/reelgl.js` | several films, one screen; hover a title to cut to it |
| 03 | Letterbox reveal | `letterbox.js` | film, fashion, launches: the image feels projected |
| 04 | Keyed subject | `keyed.js`, `tools/matte.py` | a product or character on the page itself, between type layers |
| 05 | Zoom-through | `keyed.js` | a planned exit: the subject's colour becomes the next section |
| 06 | Interactive field | `field.js` | the site is the toy: one interaction, one control |
| 07 | Dither shader | `dither.js` | a textured brand-colour background instead of a gradient |
| 08 | Cursor scrub | `scrub.js` | a product moment worth replaying, driven by the hand |
| 09 | Sideways reel | `sideways.js` | a body of work read as a sequence |
| 10 | Self-drawing path | `path.js` | routes, timelines, processes |
| 11 | Kinetic type | `kinetic.js` | type as the image; speed sets lean and width |
| 12 | Layered stage | `stage.js` | a scene that parts as you scroll |
| 13 | Hover index | `src/kit/motion.js` (hoverPreviews) | long lists of work that stay typographic |
| 14 | Tool hero | `tool.js` | the visitor's own input is the best demo |
| 15 | Micro-interactions | `micro.js` + page styles | everywhere, quietly, by frequency |
| 16 | Modes | `modes.js` | Text / Dark / Mono as a design element |
| 17 | Scene footer | `footer3d.js` | end on a scene: one real 3D object, a giant word behind |
| 18 | Velocity grid | `vgrid.js` | grids whose photos bend with scroll speed and fringe on hover (SVG filter) |
| 19 | Bento expand | `bento.js` | a card morphs into a full sheet in place (View Transitions) |
| 20 | Micro-sound | `sound.js` | synthesised ticks and clicks, off by default, one switch |

## Rules the build follows
- **Pinning is CSS `position: sticky`** inside a tall section (`patterns/pin.js`); ScrollTrigger only reads progress.
  Each section's scroll length is written in the HTML (`style="--len:3.2"`), so the layout is right before any JS runs.
  (ScrollTrigger's own `pin` mis-measured stacked pins here and the page jumped; sticky has no spacer maths.)
- **Frames, not `<video>`, for anything scrubbed**: WebP sequences, a 9:16 cut for phones, loaded coarse to fine
  (`frames.js`). Video only for things that just play (the reel, the letterbox).
- **Heavy code loads late**: three.js is imported when a 3D section comes within two screens.
- **Reduced motion** gets one well-chosen still per scene and no pinning; `?motion` in the URL forces full motion for testing.
- Every card has **Copy snippet**; flagship scenes have live controls (ink swatches, wind and blade height, weight and width axes).
- No custom cursor here (it fought form fields and native cues); `initMotion({ cursor: false })`. Film sites keep it.
- Micro-interactions follow emilkowalski/skills: ease-out on enter and exit, named properties, scale from .95, `:active` .97.

## Media pipeline (`tools/`)
- `assets.sh <footage_dir> [film|atrani|key|scrub|reel]`: frame sequences, phone cuts, looping clips and posters (ffmpeg).
- `matte.py <png_dir> <out_dir> [--key ff00ff] [--body yellow]`: a clean alpha matte from a clip shot on a flat key
  colour (black here; magenta for AI video). Hole-filled body + soft wisps + un-premultiplied edges.
- `lemon.py`: the Blender test that lost to real footage (kept as a starting point for rendered subjects on magenta).

Footage: Pexels licence (free, commercial use). Font: Bricolage Grotesque (OFL), self-hosted full variable file
(weight, width, optical size). Pattern sources credited on the page: Scrolltide ai-studio-skill (MIT), m0h's layered
build article, emilkowalski/skills, recent.design picks.

## Run
```
pnpm install
node node_modules/astro/bin/astro.mjs dev      # http://localhost:4321/highlighter/  (?motion to force motion)
node node_modules/astro/bin/astro.mjs build    # dist/, GitHub Pages project site at /highlighter/
```
