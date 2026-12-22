# Anna’nya — portfolio

Static portfolio website for Anna’nya, built from the Figma design
[`Untitled`](https://www.figma.com/design/oSU3Zi8Bg1a4SsemxrQfwe/Untitled).
No build step, no backend, no external runtime requests — plain HTML, CSS and
JavaScript, ready for GitHub Pages.

## How it works

- **Desktop and phone screens (motion allowed, viewport height ≥ 600px):** one
  normal vertical scroll drives the whole journey with GSAP + ScrollTrigger.
  The stage is pinned and the “camera” pans right through the hero and the five
  theme cards, down to the bio, and right again to collaboration and contact.
  Horizontal trackpad/wheel gestures advance the same journey on desktop.
  - On phones the same journey uses a compact layout: a touch-sized theme
    strip, the bio arranged horizontally (photo left, bio text right, wave art
    as a bottom-right accent), a stacked collaboration panel where the Q&A
    text sits directly on the gradient, and a centred contact screen. On very
    narrow/short screens the collaboration panel can scroll internally when
    Q&A answers are open.
  - Portrait → landscape orientation changes switch cleanly between the pinned
    journey and the vertical flow fallback.
- **Theme cards:** hover (or keyboard focus) fans the stacked cards apart, on
  the strip and inside the open modal. Clicking the front card opens the modal
  with it in front; clicking the peeking back card (in the strip or in the
  modal) flips it to the front with a physical swap animation — the clicked
  card is pulled up-right and rotated further, the front card is pushed
  down-left and rotated the other way, then they cross over into each other's
  places. The modal's arrows or ←/→ keys cycle through every illustration of
  that theme, with small dots showing the current one. The deck order is kept
  when the modal closes, so the card you brought to the front stays on top in
  the strip. Esc, the close button or the backdrop closes it; focus is trapped
  and page scroll is locked while open.
- **Header:** `Logo 4 1` (the wavy lines) is the menu button, next to the
  `Annanya` wordmark (top-left, as in the designs). The wordmark switches to
  its dark version over the white Contact panel. The menu is a compact popover
  that jumps directly to any section (`#home`, `#themes`, `#about`,
  `#collaboration`, `#contact`).
- **Transitions:** section backgrounds are colour-matched at every seam
  (themes → bio, bio → collaboration, collaboration → contact) so the
  horizontal and vertical pans flow through continuous gradients with no hard
  edges.
- **Fallback:** short/landscape phones (viewport height < 600px),
  `prefers-reduced-motion: reduce`, and no-JavaScript all get a clean vertical
  flow (theme cards become a horizontal swipe/scroll row) instead of the
  pinned journey. The landscape flow keeps the bio horizontal.
- **Assets:** all illustrations are local WebP files exported from the Figma
  file. Fonts (Baloo 2 & Baloo Bhai 2) and GSAP/ScrollTrigger are self-hosted
  in `assets/`.

- **Hero & themes ambience:** the hamburger icon, wordmark and welcome
  lettering twinkle very gently; the hair of the hero illustration sways from a
  pivot at the face so the long hair moves while the face stays still; and
  long, faint hand-drawn waves drift leftwards behind the hero and continue
  seamlessly across the whole theme strip (one shared coordinate system in the
  pinned journey), with strokes in the upper and lower bands (paused when both
  are off-screen). The hero illustration's right edge softly fades into the
  hero background on the pinned journey so the theme strip never slices it.
  Reduced-motion users get the static illustration and waves.

## Structure

```
index.html                  markup, content and placeholders
assets/css/styles.css       all styling
assets/js/main.js           menu, modal, scroll journey, navigation
assets/js/vendor/           gsap.min.js, ScrollTrigger.min.js (3.13.0)
assets/fonts/               Baloo 2 + Baloo Bhai 2 woff2 (latin)
assets/img/                 optimized images + favicons + og-image.jpg
.nojekyll                   tells GitHub Pages to serve files as-is
```

### More than two illustrations per theme

The deck logic is not limited to two cards. Each `.card-stack` reads its
illustrations from its layers: `.card-front` is card 0, `.card-back` is card 1,
and any additional layer inside the same `.card-stack` becomes card 2, 3, …

```html
<span class="card-layer card-extra" data-ratio="1.4">
  <img src="assets/img/your-extra-art.webp" alt="Description" width="1600" height="1120" loading="lazy">
</span>
```

Extra layers stay out of the visible strip stack until they are brought
forward; the modal dots, arrow/keyboard cycling, flip swap and remembered deck
order all work with any number of illustrations.

## Content still to replace

These are intentional placeholders:

1. **Collaboration Q&A** — in `index.html`, inside `.collab-qa`, each
   `<details class="qa-item">` has a placeholder question and answer. Replace
   the `<summary>` questions and the `<p>` answers (or remove items you do not
   need).
2. **Contact details** — in `index.html` near the bottom, replace the
   placeholder email `hello@annanya-art.com` (both link and text) with the real
   address, and add any social links you want. The short lead and note lines
   can be edited freely.
3. **Baked-in typos** — “Welcom” in the hero image and any lettering that is
   part of an illustration are part of the artwork and were kept on purpose.
   When the designer supplies corrected images, just overwrite the matching
   file in `assets/img/` (same filename).
4. **Open Graph URLs** — `og:url`, `og:image` and `twitter:image` in
   `index.html` point at `https://annanya-art.com/…`. If the site is shared
   while still on the `github.io` address, update those absolute URLs.

## Local preview

```sh
python3 -m http.server 8765
# open http://127.0.0.1:8765/
```

## Deploying on GitHub Pages

The site lives in the `main` branch root and is served with GitHub Pages
(source: `main` / `/`). Default URL: `https://sandernotenbaert.github.io/annanya-art/`.

### Custom domain (`annanya-art.com`) — when DNS is ready

1. In the repository: **Settings → Pages → Custom domain**, enter
   `annanya-art.com` and save (this creates a `CNAME` file in the repo).
2. At the domain registrar / DNS provider, add GitHub Pages records:

   | Type  | Name  | Value |
   | ----- | ----- | ----- |
   | A     | `@`   | `185.199.108.153` |
   | A     | `@`   | `185.199.109.153` |
   | A     | `@`   | `185.199.110.153` |
   | A     | `@`   | `185.199.111.153` |
   | CNAME | `www` | `sandernotenbaert.github.io` |

   (IPv6, optional: four `AAAA` records for `@` pointing to
   `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`,
   `2606:50c0:8003::153`.)
3. Wait for DNS to propagate, then tick **Enforce HTTPS** in the Pages
   settings. GitHub will provision the certificate automatically.

## Credits & licences

- Illustrations and artwork: Anna’nya / the designer (from the Figma file).
- Fonts: [Baloo 2](https://fonts.google.com/specimen/Baloo+2) and
  [Baloo Bhai 2](https://fonts.google.com/specimen/Baloo+Bhai+2) — SIL Open
  Font License.
- [GSAP](https://gsap.com) + ScrollTrigger 3.13.0 — free standard licence.
