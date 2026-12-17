# Gradient lab

A browsable gradient toolkit. Pick one of six vibes (cosy, exact, bold, calm, playful, night), pick a form, and open any recipe to tune it. Everything comes from one recipe model, so a gradient, a pane of frosted glass, a painted anime sky, a lifted cloud, a branch of leaves or a cut-out shape is just a small object you can copy, change and render again.

The page covers:

- Gradients and glass: fields, studio light, edges, fluted glass, dots, arcs, contours, halos, panes, veils and lenses.
- Paint: anime skies, lifted clouds, leaves, wisps and interior window light, in eight palettes each.
- Shapes: ten outlines (swash, ribbon, horizon, circle, path, cloud, mist, arc, blob, spill) with soft or feathered edges.
- Vibe by form grid, product cards, small uses (panel, border, button and selection glow from one recipe), a hue picker, Shuffle and Pause motion.

## Try it

Live at https://edisonymy.github.io/gradient-lab/ (paint studio at https://edisonymy.github.io/gradient-lab/paint/studio.html).

## Open it locally

There is no build step. Serve the folder with any static server and open it in a browser:

```
python -m http.server 8765
```

Then open http://localhost:8765/ for the lab and http://localhost:8765/paint/studio.html for the paint studio. `paint/shapes.html` is the shape sheet. Opening index.html straight from disk may not work in every browser, so use a server.

## Layout

- `index.html`, `toolkit.css`, `toolkit.js`: the lab page.
- `recipes.js`, `extras.js`: the recipe model and the named recipes (`window.Lab`).
- `assets/pigments.js`: the paint engine the lab uses (`window.Pigment`).
- `assets/art`: pre-rendered first frames, so the page paints quickly before the live shaders start.
- `assets/icons.js`, `assets/fonts`: icons and web fonts.
- `paint/`: a standalone paint library with its own studio. See `paint/README.md`.

## Use it in your page

The standalone library is the simplest way to put a painting behind an element. Copy `paint/paint.js` next to your page:

```html
<script src="paint.js"></script>
<section id="hero" style="height:320px"></section>
<script>
  const art = Paint.mount(document.querySelector('#hero'), {preset: 'hero', scrim: 'dark'})
  art.set({speed: 2})            // change any option later
  // art.destroy()               // when the element goes away
  const still = Paint.bake({kind: 'sky', palette: 'afterglow', width: 720, height: 290})
</script>
```

Cut a painting to a shape by adding a `shape` option, for example `{kind: 'sky', palette: 'afterglow', shape: {type: 'swash', feather: 0.3}}`. The full list of kinds, palettes, shapes and options is in `paint/README.md`.

The lab itself exposes its recipes on `window.Lab`. Load `assets/pigments.js`, `recipes.js` and `extras.js`, then:

```js
const spec = Lab.presets.honey                 // a recipe is a small plain object
const canvas = Lab.bake(spec, 752, 544)        // render a still frame
const css = Lab.properties(spec, false)        // CSS variables for panel, border, button and glow
const other = Lab.variant('halo', 'night', 0)  // a new recipe from a form and a vibe
const warmer = Lab.recolour(spec, 40)          // same recipe at another hue
```

In the lab, open any recipe and use the Recipe and CSS buttons to copy it.

## Licence

The code is MIT, see `LICENSE`. The fonts in `assets/fonts` keep their own SIL Open Font Licence, and each licence file sits next to its font.
