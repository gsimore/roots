# ROOTS — the story of a smuggled sweet potato

Website for **ROOTS**, a 30-minute wordless outdoor solo of contortion, foot archery and aerial silks by Gabrielle Simard-Moore. Target premiere: spring 2027.

It's a static site (plain HTML, CSS and a little JavaScript, no build step) served by GitHub Pages.

## Structure

```
index.html            the whole page
css/style.css         the dark forest-floor theme
js/roots.js           procedurally drawn roots, leaf litter, falling leaves, scroll reveals
assets/img/           photos and cut-outs from the dossier
assets/favicon.svg
```

The page is laid out as a dig through the soil: each section is a soil horizon (O, A, E, B, C, R), getting darker the deeper you scroll.

## Editing

- Text lives in `index.html`; each section is marked with a comment like `<!-- ============ A HORIZON: CONCEPT ============ -->`.
- Colours are CSS variables at the top of `css/style.css` (`--tuber` is the sweet-potato purple).
- To change the roots' density, edit `budget`, `branch` and `spacing` in `drawCanvas()` in `js/roots.js`.

## Preview locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Publishing

In the repository's **Settings → Pages**, set **Source** to *Deploy from a branch*, branch `main`, folder `/ (root)`. The site appears at `https://<username>.github.io/<repository>/`.
