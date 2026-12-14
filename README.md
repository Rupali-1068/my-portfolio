# Rupali Jadhav — portfolio

Vite + vanilla HTML, CSS, and JavaScript portfolio. The portrait interaction uses decoded WebP stills from `turn.mp4`; no video is played in the browser.

## Run locally

```sh
npm install
npm run dev
```

## Frame notes

`public/frames/` contains all 96 source frames exported as WebP. `public/frames.json` records the per-frame angle and marks the straight-to-camera sections as neutral so they are available as source stills but do not distort the directional lookup. The measured source backdrop is RGB 231, 173, 68 (`#E7AD44`). The source clip does not contain a separate up-and-back move, so `spokes` is empty.

The frame inspector ran every-second-frame contact sheet at `contact-sheet.png`. For a browser console tracking sweep after the page loads, run `__simulateTracking(60, 180, 0)`; it calls the same render tick at exactly 1/60 second and returns the still filename shown on every tick.

Dates absent from the resume are marked as not listed. The AI/ML card is presented as an exploration area because the resume names only two completed projects.
