# Any Character AI

Responsive 1:1 web frontend (mobile and desktop) built from the walkthrough demos in `demo/any-character-demo/`.

## Run locally

```sh
npm install
npm run dev
```

Opens on [http://localhost:3000](http://localhost:3000) (responsive across mobile `< 840px` and desktop `>= 840px`).

- `npm run build`: writes the production bundle to `dist/`
- The app ships with no characters of its own: Home starts empty and fills with the ones you create from your photos
- `npm run preview`: preview the production bundle on port 3000
- The app opens on a login screen (`src/components/LoginScreen.tsx`). It is front end only: neither Google nor Apple is contacted, and the choice is kept in `localStorage` until sign-out
- Append `?reset=1` to reset local demo state stored in `localStorage`

## Walkthrough demo sources

See [demo/any-character-demo/README.md](demo/any-character-demo/README.md) for the scripted walkthrough renderer and assets.
