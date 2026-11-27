# Yihao Chen — homepage

Source of `https://chenneuro.github.io/`. A static page with no dependencies.

## Local preview

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Publish

GitHub Pages serves the `main` branch from `/ (root)`. Commit and push; the site updates in a minute or two.

## Before each update

- Do not name a venue for a paper that is under review, on the page or in any downloadable file. Write "Preprint".
- The two CV PDFs were taken off the site on 2026-11-27 because they named a venue. Put corrected versions back under `assets/cv/` and add the links in `index.html` when they are ready.
- Check that the wording about internships is permitted for public use and holds no internal details.
- Check images and PDFs for metadata and personal data.
- Look at the page on a phone width and on a desktop width.

## Structure

```text
.
├── index.html
├── 404.html
├── robots.txt
├── sitemap.xml
└── assets/
    ├── css/styles.css
    ├── js/main.js
    └── images/
```
