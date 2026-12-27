# Hotel Chalamera

Fictional boutique hotel in the Swiss Engadin. Vite multi-page site (home, rooms, room, gallery, story, dining and spa, contact) with GSAP and Lenis.

Live link: https://ltd-2005.github.io/chalamera/.

## Run
`npm i && npm run dev`, build with `npm run build`.

## Swap in real assets
- Pictures: exactly 50, listed in batch order in `src/data.js` (`PHOTOS`): 44 photos (`public/images/img-NN-*`: AVIF in five sizes, WebP in three for older browsers; `src/photo.js` picks one), two footer layers, two footer shutters and two textures. Numbers come from the order of that list. Prompts: `docs/image-prompts.md`, rebuilt with `npm run prompts` from the list and `scripts/photo-briefs.mjs`.
- Real pictures: put them in a folder and run `npm run photos -- <folder>` (`--trim` removes a plain border). A file is matched by the words in its name; the number in front is only for keeping track, and is used when the words are not recognised.
- Hero model: put `chalet.glb` in `src/models/` and it replaces the low-poly placeholder chalet.
- Strip videos: the five home strips use the photos named in `STRIPS`; swap the `<img>` in `src/home.js` for a muted looping `<video>` when clips exist.

## Notes
- One light to dark shift on scroll (root class `is-dark`), kept dark through the footer.
- A room photo grows into the room page on the same document (`src/grow.js`); the address changes to `room.html?r=...`, and Back or Close returns to the same place.
- The entry gate shows once per visit (session storage key `ch-in`). Its sound is made in the browser, there is no audio file.
- All buttons are decoys; the contact form shows a demo toast.

## What is on the site

- Home: 3-second loading cover on a first load and on reloads (moving between pages uses a short wipe), entry gate once per tab, full-screen photo of the house (`src/hero.js`: pictures 1 and 6, relit for each room slide) that clears from pixel blocks on entry, light snow, oval that cycles the five rooms, manifesto, counted rows with photos, strips, photo mosaic, four numbers, route map, three marquees.
- Rooms: titles with photos between the words, tiles that grow into the room page. Gallery: 44 squares; filters dim the others in place. Story: sticky chapter list. Dining: a 24-hour chart. Contact: demo form. Every page has a marquee.
- Footer (`src/footer.js`): shutters open, the view grows to full screen, details stand in the sky, then only the name is left.
- Scrollbar (`src/scrollbar.js`): the browser's own bar is hidden and replaced, so no layer can make the page shift.
- Backgrounds: tiles in `src/textures` (`npm run textures` rebakes them), footer picture in `src/footer`. Prompts for real versions: `docs/image-prompts.md`.
- Checks: `scripts/flow.mjs` clicks through the site, `scripts/clip-audit.mjs` looks for cut-off text. Both need `vite preview` on port 4173.

## Speed

- Load order: the first screen's photos first, then those within a screen and a half, then the rest, nearest first. Frames show a 20-pixel preview (`src/tiny.js`) until their photo is in. The footer pictures and dark-section texture wait for the first screen.
- `npm run photos -- <folder> --avif` remakes only the AVIF copies, `--previews` only the tiny previews.
- `public/sw.js` keeps photos, textures and fonts on the visitor's disk. A photo replaced under the same name can show its old copy once within a day; raise `CACHE` there to avoid that.
- `vite.config.js` lists the modules each page starts with (`FIRST`), so they load together with the main script.
- Scroll: Lenis runs first on GSAP's ticker. While it glides, listeners read `lenis.animatedScroll`, never `scrollY`, which would force a layout.
- Light to dark: `themeShift` fades one sheet of colour (`.tone`) behind the content and flips the text once. Do not put a colour transition on `html`, `body` or `.page`: it restyles every element on every frame.
- Clip tweens use `fromTo` with all four sides written out. The browser shortens equal sides, and a shape would then open from one edge.
