# Any Character AI demo

A scripted walkthrough of the Any Character AI app: create a chat with two characters, chat, open a second
chat from the sidebar, manage a home tile, buy gems, ask for a photo and a video, and tour the Chat, Profile,
Shop and Settings tabs. One source page drives everything; the MP4 is rendered from it frame by frame.

## Layout

- `src/demo.html`: the app, the storyboard (`script()`) and a deterministic clock. `?render=1` lets a renderer step it.
- `src/build.py`: inlines `assets/` into `any-character-demo.html` (full quality, for a browser).
- `render/build-embed.mjs`: builds `any-character-demo-embed.html` from `assets/embed/`, minified, under the
  262,144-byte cap for pages drawn inside the chat; it fails the build over the cap or on fetch/XHR.
- `render/render.mjs`: `video` renders the MP4 in parallel segments (`JOBS`, default 3), each in its own Chrome
  with software raster (`--disable-gpu`), stores each segment losslessly, then encodes all frames once in order to
  `*.part.mp4` and moves it into place only on success; `shots` / `shots3` take stills at given times (ms).
  Segments other than the first start by stepping the clock without painting, so photos first drawn after a join
  can resample a level or two differently than in one continuous run (invisible: PSNR at least 46 dB). Use `JOBS=1`
  when a render must be bit-for-bit repeatable.
- Checks: `embed-test.mjs` (clip playback under the chat frame's CSP), `live.mjs` (play, pause, reduced motion),
  `consistency.mjs` (gem counts and tallies agree), `corners.mjs` (no rounded rectangles), `namecheck.mjs`
  (names in the name font), `gapshots.mjs` / `silmatrix.mjs` (add-frame silhouettes reach the bottom edge),
  `chapters.mjs` (chapter start times), `seqshots.mjs` (stills stepped in order), `framecheck.mjs` (a copy of
  the chat frame's own probe: page height and theme contrast at 1022x900, stepped through the storyboard),
  `earlyprobe.mjs` (the page fits the frame before it finishes loading).

## Build and render

```sh
cd render && npm install
python3 ../src/build.py ..                     # any-character-demo.html
node build-embed.mjs ..                        # any-character-demo-embed.html
JOBS=3 node render.mjs video "$PWD/../any-character-demo.html" "$PWD/../any-character-demo.mp4"
```

Character art (Mila, Dante, the balcony photo and video) was generated for this demo; home tiles are cut from
the app's own home screenshot. The silhouettes in the add frames are traced SVG paths inside `src/demo.html`.
