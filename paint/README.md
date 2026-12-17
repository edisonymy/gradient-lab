# Paint

Put `paint.js` beside your page. Load it once with `<script src="paint.js"></script>` before your code. Give the host a height or some content. Paint sits behind its children and clips to its corners. Use a div, section or header. Keep text in HTML.

`const art = Paint.mount(element, options)` fills the element. Leave out options for a moving sunset. Call `art.set({speed:2})` to change any options, or `art.destroy()` when removing the element. Speed changes keep the current frame. Hidden surfaces, reduced motion and `data-motion="still"` on a parent pause playback.

`Paint.bake(options)` returns a still canvas. Append it, use it as an image source or call `.toDataURL()`. Still exports take `width` and `height` in positive whole pixels, default 1920 by 1080. A live painting follows its host.

## Cut a shape

Open [Shapes in the studio](studio.html#shapes). Choose a silhouette, then try the paper, ink and checked grounds. They stay out of the file. The download arrow opens dimensions and format. A still keeps alpha in PNG and WebP. The studio allows up to 8192 pixels per side and 18 million pixels in total. The browser's canvas size and memory also limit large exports. [The shape sheet](shapes.html) opens ten ready-made recipes. [Reference notes](VIBE.md) explain where to let colour show.

```js
const shape = {type:'swash', feather:0.3, seed:'edge-3'}
const light = {kind:'sky', palette:'afterglow', seed:'c2u4', shape}
const sky = Paint.mount(document.querySelector('#swatch'), light)
sky.set({shape:{type:'arc', start:130, sweep:280, band:16}})
const frame = Paint.bake({...light, width:720, height:290})
const file = await Paint.toBlob({...light, width:720, height:290}, 'image/webp', .88)
```

Use the last line in an async function or a module. `Paint.toBlob` defaults to WebP at quality 0.9. Ask for `image/png` for a lossless copy. The optional WebM recorder shows motion and depends on the browser's codec support. Use a still for reliable transparency across viewers.

Shape and paint are separate. Mix any `kind` with a shape name or an object. Remove the mask with `set({shape:null})`. `Paint.shapes` holds the keys and display names. `Paint.mask(shape, width, height, seed)` returns just the alpha map on a canvas, default 960 by 540. The same map clips every layer including any scrim. It leaves HTML, focus and hit areas alone. A moving sky stays inside a stationary outline.

* `cloud`, `mist`, `horizon`, `swash` and `blob` follow the paint seed. Set the shape's own `seed` to hold the edge while changing the paint. Use `feather` for added blur as a percentage of the short side, from 0 to 25. The studio slider goes to 12. Extra blur needs a browser with Canvas 2D filter support.
* `spill` starts at `corner`, one of `ne` (the default), `nw`, `se` or `sw`. Align that corner to the edge of its surface.
* `circle` and `arc` stay round. Their `inset` is a percentage of the smaller dimension, default 2. An arc begins at `start` degrees from the right, default 127.5. Positive `sweep` runs clockwise, default 285. `band` defaults to 14 percent of the diameter before inset. `cap` accepts `round` or `butt`.
* `path` takes just the `d` value from an SVG path. Convert words, numerals or icons to outlines first. Supply `viewBox` as four numbers or a string. The default box is `0 0 100 100`. `fit` accepts `contain` (default), `cover` or `stretch`. Use `fillRule:'evenodd'` for holes or a positive `stroke` width for an open path with round ends.
* `ribbon` takes increasing x coordinates and y values measured down from the top of the view box. `depth` is measured in the same units, default 36. The fade follows the line at each x. Set `smooth:false` for straight segments. Otherwise the cubic controls share the midpoint x and keep their respective endpoint heights.

```js
const leaf = {type:'path', viewBox:[0,0,100,100],
  d:'M8 60C19 19 55 16 93 6C82 33 99 75 49 88C35 91 24 87 20 84Q37 55 71 34Q40 45 9 91L3 86L13 73Z'}
const badge = Paint.bake({kind:'leaves', palette:'october', shape:leaf, width:320, height:320})
const line = {type:'ribbon', points:[[0,64],[38,20],[57,40],[100,12]], depth:31}
const graph = Paint.bake({kind:'soft', palette:'jade', shape:line, width:840, height:300})
```

Use one readable silhouette in the layout. Match a dial to its value, a chart to its data or a lamp to its pool of light. Keep paragraphs and figures on solid ground. Use small stills for repeated controls. Reserve live paint for one visible surface. The live mask updates on a resize or shape change. Movement uses the compositor.

## Choose a surface

Start with one `preset` from the examples. Explicit options override it. To choose a treatment yourself, use `kind`.

* `sky` paints film clouds. `leaves` frames a view through branches. `interior` casts shadows on a wall.
* `soft` fills a quiet background. `studio` lights a product. `edge` lights one side. `halo` leaves the centre clear.
* `fluted` adds ribbed glass. `dots` screens a cover. `arc` draws a horizon. `contour` stacks bands.
* `glass` layers frosted panels. `pane` raises one inset panel. `veil` bends light. `lens` adds optical rings.
* `lab-sky`, `water` and `canopy` are the lab's stepped clouds, reflections and foliage.

For the eleven lab kinds in the second, third and last bullets, `edition` is `classic` (default), `neon` or `fable`. Lab effects also accept `vibe` of `cosy`, `exact`, `bold`, `calm`, `playful` or `night`. Omit it for the original recipe.

## Controls

* `palette` takes a name below, `"auto"` for the original colours, or an array of two to four `"#rrggbb"` strings. Pass the array directly. `Paint.brand(array)` returns seven sampled colours for other UI. `Paint.palettes` lists the named ramps.
* `seed` is a short word or number. Keep it to repeat a composition. Omit it for the studio selection.
* `speed` ranges from 0 (still) through 1 (calm) to 4. `intensity` ranges from 0 (solid ground) to 1 (full colour). Try 0.6 to 0.8 behind panels.
* `scrim` is `"none"` by default. Use `"dark"` under white type or `"light"` under black type. With `"left"` keep white text inside the first 43% of the width.
* For sky, `abstraction` runs from 0 (clouds) through 50 (default) to 100 (brushwork). Sky, leaves and interior take `zoom`, `detail`, `presence` and `soft` from 0 to 100. Defaults are 25, 90, 94 and 14.

Warm colours include dusk, peach, coral, amber, terracotta, october, ginkgo, rosewood, clay, walnut and lamplight. Greens include forest, moss, jade, teal, linden, bay, tea, willow, deep-green and sage. Try violet, lavender, pink, daybreak, afterglow or last-light for evening. Blues include high-summer, winter-air, rain-clearing, blue-hour, sea-mist, moon-garden, ink-blue and night. Neutrals include storm, graphite, sepia, paper, plaster and linen.

Optional `tokens.css` sets `--paint-shadow`, `--paint-low`, `--paint-shade`, `--paint-mid`, `--paint-wash`, `--paint-high` and `--paint-light` on `data-palette="jade"` or `data-paint="jade"` for any named ramp. Use the latter to keep an existing palette.

## Six examples

Each line works inside a script after the matching element. The chart example takes a canvas with its own width and height.

```js
Paint.mount(document.querySelector('#hero'), {preset:'hero', scrim:'dark'})
Paint.mount(document.querySelector('#card'), {preset:'card', palette:'peach'})
document.querySelector('#chart').getContext('2d').drawImage(Paint.bake({preset:'chart'}),0,0,300,150)
Paint.mount(document.querySelector('#room'), {preset:'ambient', palette:'dusk'})
Paint.mount(document.querySelector('#screen'), {preset:'tv', speed:0.7})
Paint.mount(document.querySelector('#poster'), {preset:'poster', palette:['#653328','#df9560']})
```