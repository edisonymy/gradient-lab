# Gradient lab

Gradients that belong to the interface they are in, and the pictures their colours come from.

Pick a picture and everything in the lab takes its colours: moving pieces with a shape of their own, six small screens that put one to work, and five more lit the same way. All of it can be copied into an app. The second page has the pictures themselves.

Live at https://edisonymy.github.io/gradient-lab/

## In your app

Two small files, no build step.

```html
<link rel="stylesheet" href="light.css">
<script src="light.js"></script>
<style>:root { --accent: #2f7d6b }</style>

<nav data-light>
  <button aria-current="page">Today</button>
  <button>Week</button>
  <button>Year</button>
</nav>
```

`data-light` is all you add. The script reads what the element already says about itself, takes its size and corners, follows its changes and checks whether the ground is light or dark. Parts that arrive later are lit too.

What a light can show:

- **Where.** On tabs, a menu or a list, it moves to the item with `aria-current`, `aria-selected`, `aria-checked` or `aria-pressed`. On a form it moves to the field in use. On a button it comes from under the finger.
- **How much.** On `role="meter"`, `role="progressbar"`, a range input, or a checkbox with `role="switch"`. `data-next` adds where the value is heading, and `data-ring` makes it round.
- **What comes next.** Text with `aria-busy="true"` shows the lines that are on their way. A group that scrolls fades where there is more.
- **A picture.** An `img` in `figure[data-light]` runs out into its card, and the card takes its colours.

Some are drawn from your numbers:

```js
// a forecast as fine lines, close together where it is likely: when, value, spread
Light.runs(el, {points: [[0, 3, 0], [5, 5, 1], [10, 4, 2]], x0: 0, x1: 10, max: 8})

// rows of numbers from 0 to 1, one band each
Light.bands(el, [[.1, .7, .4], [.2, .9, .5]])

Light.at(.6)      // the colour for a value from 0 to 1
Light.from(img)   // three colours out of a picture
Light.amount(el)  // after your code has changed a range input
```

The colours come from `--accent`, with a deeper end and a brighter one worked out for you. To choose all three, set `--light-1`, `--light-2` and `--light-3`, deepest first. Set them on `:root`, or on any part with a `data-palette` name of its own. `data-tone`, from 0 to 1, colours a meter by its value, along with the row that holds it.

It works with a keyboard, with reduced motion and with high contrast colours.

## Pieces

Colour with a shape of its own and nothing behind it, so it can sit anywhere on a page: a flower, a ring, a ribbon, a branch of leaves, a cloud or a sky.

```html
<script src="pieces.js"></script>

<canvas data-piece="ring"></canvas>
```

CSS gives it a size and a place. It takes its colours from `--accent`, sees whether the ground is light or dark, and makes room for words that lie over it. Text flows round it when it floats.

It moves by itself, and it can carry something:

- **How far along.** With `aria-valuenow` it grows with the value.
- **One by one.** `data-steps="11011"` gives a petal or a leaf for each step. A petal opens when its step is done, and a leaf grows.
- **Busy.** With `aria-busy="true"` it moves faster.
- **Something just happened.** `Pieces.stir(canvas)` is a breath of wind.

They are painted, soft in the shade and crisp where the light catches. `data-thin` gives a ring, a flower, a ribbon or leaves you can see through. `data-seed` gives another one of the same kind, and `data-picture="photo.webp"` on a sky paints it from a picture of yours. `Pieces.picture(canvas)` returns the one on the page as a picture on clear ground. To choose the three colours, set `--piece-1`, `--piece-2` and `--piece-3`, deepest first.

Clouds and skies also need `clouds.js` in the same folder. It loads by itself.

## Pictures

`pictures.html` has gradients, glass, painted skies, leaves and window light, and shapes to cut them with. Open one to change its mood, form and hue, then copy the recipe, take its light, or save a PNG.

A recipe is a small plain object. Load `assets/pigments.js`, `recipes.js` and `extras.js`, then:

```js
const spec = Lab.presets.honey
const canvas = Lab.bake(spec, 752, 544)        // a still picture
const colours = Lab.light(spec)                // its three light colours
const other = Lab.variant('halo', 'night', 0)  // a new one from a form and a mood
const warmer = Lab.recolour(spec, 40)          // the same one at another hue
```

To put a moving painting behind an element, use the standalone library in `paint/`. Its own page is at https://edisonymy.github.io/gradient-lab/paint/studio.html and `paint/README.md` has the options.

## Run it here

```
python -m http.server 8765
```

Then open http://localhost:8765/. Opening the files straight from disk may not work in every browser.

## Files

- `light.css`, `light.js`: the light.
- `pieces.js`, `clouds.js`: the pieces.
- `index.html`, `lab.css`, `lab.js`: the lab.
- `screens/`: the screens. Their names and numbers are made up.
- `pictures.html`, `toolkit.css`, `toolkit.js`: the picture page.
- `recipes.js`, `extras.js`, `assets/pigments.js`: how the pictures are made.
- `assets/art`: pictures drawn ahead of time, so pages open quickly.
- `assets/icons.js`, `assets/fonts`: icons and web fonts.
- `paint/`: the standalone paint library.

## Licence

The code is MIT, see `LICENSE`. The fonts in `assets/fonts` keep their own SIL Open Font Licence, and each licence file sits next to its font.
