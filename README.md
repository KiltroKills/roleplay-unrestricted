# Any Character AI

Responsive 1:1 web frontend (mobile and desktop) built from the walkthrough demos in `demo/any-character-demo/`.

## Run locally

```sh
npm install
npm run dev
```

Opens on [http://localhost:3000](http://localhost:3000) (responsive across mobile `< 840px` and desktop `>= 840px`).

- `npm run build`: production bundle in `dist/`
- `npm run preview`: preview the production bundle on port 3000
- Creating a chat asks signed-out visitors to sign up. There is no backend: the email is only stored in the visitor's own `localStorage`
- Append `?reset=1` to reset local demo state stored in `localStorage`

## Walkthrough demo sources

See [demo/any-character-demo/README.md](demo/any-character-demo/README.md) for the scripted walkthrough renderer and assets.
