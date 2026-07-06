# Interactive 3D Wine Bottle

A single-page site that opens directly into a 3D scene: a Bordeaux-style wine
bottle floating in empty gray space. Drag to orbit 360°; the front and back
labels are clickable — regions open info popups or navigate to links.

Built with plain HTML/CSS/JS and [Three.js](https://threejs.org/) loaded from a
CDN via an import map. **No build step, no npm, no bundler.**

## Running it

**Locally (VS Code):** install the *Live Server* extension, right-click
`index.html` → *Open with Live Server*. (A plain static server is required —
opening the file via `file://` won't work because ES modules need HTTP.)

Any static server works, e.g. `python3 -m http.server` from the repo root.

**Netlify:** deploy as-is. Publish directory = repo root, **no build command**.

## File structure

```
index.html            Import map + page shell + modal markup
css/style.css         Layout, loading indicator, modal styling
js/main.js            Scene, camera, lights, controls, labels, interaction, modal
js/bottle.js          Procedural bottle geometry (LatheGeometry) + glass material
js/hotspots.js        Hotspot config (per label) + UV hit-testing
assets/label-front.png   Placeholder front label
assets/label-back.png    Placeholder back label
README.md
```

## Swapping in the final label artwork

Replace `assets/label-front.png` and `assets/label-back.png` with your final
designs. Any resolution works — nothing hardcodes pixel dimensions; the label is
stretched onto a fixed curved patch on the bottle.

Design tips:

- Use a **portrait-ish PNG**. The label wraps ~130° around the body.
- Transparent PNG backgrounds are supported (the material is `transparent`).
- If a label looks too wide/narrow or too tall/short on the bottle, tune the
  constants at the top of `js/main.js`:
  - `LABEL_ARC_DEG` — how far around the bottle the label wraps.
  - and in `js/bottle.js`: `LABEL_CENTER_Y` (vertical position) and
    `LABEL_HEIGHT` (vertical size).

## Editing the hotspots

All clickable regions live in `js/hotspots.js` — one array per label
(`frontHotspots`, `backHotspots`). Each hotspot is a **normalized bounding box**
over the label image in UV coordinates (0–1), so it stays correct at any image
resolution.

> UV note: `(0,0)` is the **bottom-left** of the image, `(1,1)` the top-right.
> `yMin` is measured up from the bottom.

```js
{
  id: 'front-name',
  uv: { xMin: 0.15, xMax: 0.85, yMin: 0.42, yMax: 0.60 },
  action: 'popup',            // "popup" or "link"

  // for action: "popup"
  title: 'Cuvée Name',
  body:  'Text or simple HTML shown in the popup.',
  linkUrl: 'https://…',       // optional button inside the popup (or null)
  linkLabel: 'Learn more',    // its text (or null)

  // for action: "link"
  url: null,                  // where to navigate
  target: '_blank',           // "_blank" (new tab) or "_self"
}
```

**Finding UV coordinates for a region:** the placeholder PNGs have the current
hotspot boxes drawn on them in red with their IDs, so you can see exactly where
each one sits. To place a new one, estimate the box as fractions of the image
width/height (remember y is measured from the bottom), plug in the numbers, and
refine by clicking in the browser.

Each hotspot marked `// PLACEHOLDER — TODO` should be updated with real bounds,
action, and content once the final artwork is in.

## How the pieces fit

- **Bottle** — `LatheGeometry` revolves a 2D profile (`js/bottle.js`) into the
  bottle. `MeshPhysicalMaterial` with transmission gives the glass look (a
  `MeshStandardMaterial` fallback is commented in the same file).
- **Labels** — each label is an arc of a `CylinderGeometry` matching the body
  radius, so it wraps the surface instead of floating flat.
- **Interaction** — a `Raycaster` tests pointer clicks against the label meshes;
  the hit's UV is matched against the hotspot boxes. A click only fires if the
  pointer moved less than ~5px between down and up, so drag-to-rotate gestures
  aren't misread as clicks. Touch works the same way via OrbitControls.
