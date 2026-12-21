# Any Character AI: end-to-end demo animation

A 96 second, 1080x1920 product walkthrough built from the home screen design:

1. Create a character (Nova): describe a look, generate and pick a portrait, name, personality, opening scene.
2. Open her page and start a chat, ask for a photo mid-chat (10 gems).
3. Start a second, separate chat with the same character from a scenario sheet.
4. Ask for a video (100 gems), hit "Not enough gems", buy 550 gems in the shop, get the video and play it.
5. Create a second character (Rafe) and chat with him.
6. Open the Chat tab: every character's chats grouped in one inbox.

`index.html` is a pure function of time: `render(t)` sets every element from `t`, so the live page and the
rendered video show the same frames.

```sh
npm install                     # playwright-core only; uses a cached Playwright Chromium or CHROME_PATH
node render.mjs --video         # out/any-character-ai-demo.mp4 (30 fps, H.264)
node render.mjs --shots 0,30    # out/shots/t-<s>.png stills
node build-standalone.mjs       # out/any-character-ai-demo.html with assets inlined
```

Open `index.html` directly to play it with a scrubber (space toggles play). Timings live in the
`timeline data` block (`NAVS`, `CAPS`, `CREATES`, `CHARS`, `CHATS`, `SHEETS`).

Assets: `tile-*.jpg` are cropped from the home screen design; `nova-*` and `rafe-*` were generated for this demo.
