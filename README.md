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
- Customize (sidebar on desktop, Settings or the chat drawer on phones) restyles colours, layout, text, the menu and chats. The look is saved with the rest of the state; `src/lib/theme.ts` turns it into custom properties on `.app-shell`. Picked colours are worn exactly as picked, and every menu item can be hidden or dragged into another place (`src/components/MenuRows.tsx`). Leaving with unsaved changes asks first; on phones Customize takes the place of a hidden Settings. Undo goes back one change at a time while Customize is open
- Pick on page puts Customize aside: click anything in the app and the row that changes it opens (`src/components/PickLayer.tsx`). `src/lib/onPage.ts` lists what can be picked; a thing coloured by a row with another name says so, like "Search chats box (Cards)"
- Names, and the Chat tab's rows for their messages, your messages, the message box and the top bar, each change only what they name: `src/lib/partStyles.ts` writes a rule for that part's own elements once it is touched. Until then a chat follows Cards, Buttons and Background, and its rows say so
- The Text tab offers 50 fonts (`src/data/fonts.ts`), each shown in its own lettering. A font file is fetched only once its font is used; `scripts/build-font-css.py` writes the font CSS and the small previews. SF Pro and Verdana come from the visitor's device, so another font stands in where they are missing
- The "Describe what you want to style" box is read on the device by keyword (`src/lib/describeStyle.ts`): colours, sizes, fonts, moods, menu items, names and the parts of a chat, and the button, card and text styles from the dropdowns, whose words come from `src/lib/looks.ts`. Its Add image button attaches as many pictures as you like, and `src/lib/pictureColors.ts` takes one background and button colour from all of them together; typed words win over the pictures. It costs 25 gems, and nothing when no style is found
- Adding a character to a new chat offers Make new or Choose existing. The photo in the New character form opens Photo Library, which takes a photo or a video, Generate photo or Generate video; without either the character keeps the silhouette shown
- A character with a video (`src/lib/characterArt.ts`) plays it, silent and looping, on their tile and cards (`src/components/Portrait.tsx`), only while in view and while Autoplay Videos is on. The video is kept with the uploads in IndexedDB but not offered under Customize; the character keeps its id and a still, which is used everywhere else. One that no character has any more is deleted after a day
- A photo or video can be dragged in and dropped anywhere in the window (`src/lib/fileDrop.ts`) while New chat, Edit chat or any step of adding a character is open. On Generate the dropped photos become reference photos. On the background and page dialogs it becomes the background; in Customize it goes to the open colour row once that is on Image or Video, else to the pictures colours are taken from
- Each colour in the Colours and Chat tabs has a dropdown (`src/components/ColourRows.tsx`) that covers that part with a gradient, an image or a video, and sets its options: button types and shapes, card styles, text effects, the menu's edge and more. `src/lib/looks.ts` lists every option once. Nothing is preloaded: only the visitor's own uploads are offered. They stay on the device in IndexedDB (`src/lib/uploads.ts`), and the first 4 seconds of a video become a moving picture so it can also play on buttons, cards and letters
- The pencil on a Home tile and Edit Chat in a chat open the same window (`src/components/EditChatSheet.tsx`): name, characters, restart, duplicate and remove. "Describe what you want different" is front end only: the text becomes the chat's scene, and nothing rewrites the messages. Restart and Duplicate save what was typed first. `src/lib/cast.ts` carries a change through to the chat, its tile and the lists, and a character's new name into the messages they narrate
- Home has pages, each a tab above the tiles. New page takes a name and a background (`src/components/PageSheet.tsx`) and starts empty; the pencil on the open page's tab changes its name and background, or removes it. Characters get to a page by being made there, dropped on its tab, or moved in Edit chat. Every page is the same kind: the one called Home at first can be renamed and removed too. A removed page's characters go to the first page that is left. Without any page Home is blank: its characters wait for the next page made, and starting a chat asks for a page first. Home in the menu opens the page that was open last, and the search looks on all of them. A page keeps only its own background (`src/lib/pages.ts`), and the open page's background is behind its chats and the other tabs as well: everything else picked under Customize goes for all pages. A new chat lands on the open page
- Tiles can be dragged into any order (`src/lib/tileDrag.ts`): with a mouse straight away, with a finger after a short hold. Dropped on a page's tab, a tile moves to that page. Shift and an arrow key move the focused tile, and Edit chat can change its page. Pinned tiles stay in front. Page tabs move along their row the same way (`src/lib/tabDrag.ts`)
- Right-clicking the background of any page opens the Background options of Customize on their own (`src/components/BackgroundSheet.tsx`): Colour, Gradient, Image and Video, the last two with Upload and Generate. On phones they are under Customize, Colours. It is the background of the open page and shows in full everywhere. A right click on tiles, messages or buttons still opens the browser's own menu
- Generate is front end only: no image model is called. The first reference photo stands in for the result, or a drawing when there is none: a silhouette for a character, soft light in the named colours for a background (`src/lib/photo.ts`). Generate under Video makes a real 6 second clip in the browser (`src/lib/clip.ts`): a slow camera move over the reference photo, or drifting light in the named colours. A character's video films the reference photo, else the photo the form has, else the silhouette. It costs 150 gems, is kept with the uploads, and takes as long to make as it lasts
- New character has a Character tab (name, tagline, description, voice, tags) and a Greeting tab. Each new chat opens with the character's next greeting, and tags are found by every search box
- AI Greeting for New Chats is front end only: it takes turns through opening lines kept in `src/data/seed.ts`
- Voices are read out by the browser's own speech (`src/lib/voice.ts`), so they sound a little different on each device. A character with a voice gets a speaker button beside each message
- Append `?reset=1` to reset local demo state stored in `localStorage`

## Walkthrough demo sources

See [demo/any-character-demo/README.md](demo/any-character-demo/README.md) for the scripted walkthrough renderer and assets.
