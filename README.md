# Chen Yihao — research portfolio

A lightweight, dependency-free academic homepage prepared for
`https://chenneuro.github.io/`.

## Source of truth

Updated 2026-11-22 from the English research CV dated 2026-11-21 v2 and the
Chinese research-internship CV dated 2026-11-22. Recent VLA contributions and
research roles reflect the applicant’s confirmations. The manuscript is submitted,
not accepted. When facts change, update the page and downloadable CVs together.
The English CV and Chinese CV have separate version dates; the Chinese version
contains the newly added VLA project.

## Local preview

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

Before publishing, run the dependency-free release check:

```bash
node scripts/check-site.mjs
```

## Publish with GitHub Pages

1. Create the public repository `ChenNeuro/ChenNeuro.github.io`.
2. Push this repository's `main` branch.
3. In **Settings → Pages**, choose **Deploy from a branch**, `main`, and `/(root)`.
4. Enable **Enforce HTTPS** when it is available.

Do not initialize or publish the parent applications folder. This repository is
an intentionally small whitelist of public assets.

## Release gates

- Confirm that the current MSRA wording is permitted for public use and contains
  no internal implementation details or unpublished metrics.
- Confirm course/team permission for the real PIV montage and Delta-robot CAD
  image before the first public push.
- Keep the projection-geometry caption explicit: it is a self-generated demo,
  not a clinical registration result.
- Keep the citation-network caption explicit: edges represent citation discovery,
  not influence or adoption.
- Recheck every image for metadata and every PDF for personal or hidden data.
- Test mobile layout, keyboard navigation, links, and CV download before release.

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
    ├── images/
    └── cv/Chen_Yihao_CV.pdf
```
