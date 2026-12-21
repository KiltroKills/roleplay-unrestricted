# Any Character AI: end-to-end demo animation

A 105 second, 1080x1920 product walkthrough built from the home screen design:

1. Create a scene: one upload slot; each uploaded photo opens a character card (name + personality) and a new slot
   appears for the next one (Nova, then Rafe). Describe the scene, then Create Scene (20 gems).
2. Open the scene page and chat with the whole cast; each character replies in their own voice. Ask for a photo (10 gems).
3. Start a second, separate chat in the same scene from a scenario sheet.
4. Ask for a video (100 gems), hit "Not enough gems", buy 550 gems in the shop, get the video and play it.
5. Create a one-character scene (Mila) and chat with her.
6. Open the Chat tab: every scene's chats grouped in one inbox.

`index.html` is a pure function of time: `render(t)` sets every element from `t`, so the live page and the
rendered video show the same frames.

```sh
npm install                     # playwright-core only; uses a cached Playwright Chromium or CHROME_PATH
node render.mjs --video         # out/any-character-ai-demo.mp4 (30 fps, H.264)
node render.mjs --shots 0,30    # out/shots/t-<s>.png stills
node build-standalone.mjs       # out/any-character-ai-demo.html with assets inlined
```

Open `index.html` directly to play it with a scrubber (space toggles play). Timings live in the
`timeline data` block (`NAVS`, `CAPS`, `SCENES`, `PAGES`, `CHATS`, `SHEETS`).

Assets: `tile-*.jpg` are cropped from the home screen design; `nova-*`, `rafe-*` and `mila.jpg` were generated for this demo.
