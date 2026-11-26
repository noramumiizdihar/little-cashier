# Little Cashier – Kedai Si Cilik

A bilingual, landscape-first Malaysian cashier game. Scan the customer's groceries, accept ringgit and sen, return change, pack the items and print a receipt. Free Play offers visual and spoken guidance. Easy, Medium and Hard each have 1,000 numbered levels.

## Run locally

Use Node.js 22 or later.

```sh
npm run dev
```

Open `http://localhost:3000/little-cashier/`. The app also runs from the server root. The Playwright test server uses the project subpath to check asset resolution as it works on GitHub Pages.

```sh
npm test
npm ci
npx playwright install chromium
npm run test:browser
```

Set `SCREENSHOT_DIRECTORY` to save actual browser captures. Set `TEST_URL` to test a deployed copy. The browser suite uses Chromium with emulated touch and desktop pointer input. It checks six landscape viewports, portrait behavior, the checkout loop, persistent profiles, rewards, settings, the parent dashboard, asset requests, and an offline transaction after a cached reload. Use `CHROMIUM_BIN` to point Playwright at a locally installed Chromium.

## GitHub Pages

For the public Pages site, open **Settings → Pages** in this repository. Under **Build and deployment**, choose **Deploy from a branch**, then select **main** and **/(root)** and choose **Save**. Check the Pages deployment in the **Actions** tab. The expected address is [noramumiizdihar.github.io/little-cashier/](https://noramumiizdihar.github.io/little-cashier/).

All runtime paths are relative and the root includes `.nojekyll`. The website needs no bundler or server-side code. When changing cached runtime assets, update the cache name and asset list in `sw.js`.

## Architecture

- Native DOM, CSS and SVG supply the 2D game scene, pointer dragging, mobile layout and accessible controls. This replaces Phaser and keeps runtime dependencies at zero.
- A deterministic seeded generator uses versioned level IDs. The chosen shop selects a version of each basket. Tests validate 18,000 numbered shop and level combinations and 6,000 Free Play orders.
- Totals use integer sen. The full purchase total rounds to the nearest five sen for cash payments. The tray accepts any available combination that totals the required change. An exact payment uses the empty tray.
- The catalogue contains 54 grocery products and 10 toys with individual sprite symbols and educational barcodes. Illustrated play money uses denomination colours and size cues with simplified, clearly labelled designs.
- IndexedDB stores all three profiles, settings, progress, rewards, daily limits and play statistics locally. Local storage is the fallback. The dashboard records which denominations were present in incorrect attempts as a clue for parents. These counts cannot establish which specific denomination a child misunderstood.
- Audio uses Web Audio for music and effects. Narration uses a matching local device voice when installed and otherwise plays bundled audio sprites. Malay offline guidance was synthesized with eSpeak NG's Malay voice and English guidance with Flite. Both voices are synthetic.
- The service worker precaches the application and both narration sprites. After the first complete load, the game can start and play offline in browsers that support service workers. The web manifest provides landscape and standalone preferences and install icons. Fullscreen and orientation locking depend on browser support.

## Asset editing

Edit `catalog.js` and `tools/art.mjs`, then run `node tools/art.mjs` to regenerate the vector sprite sheet and SVG icon. PNG icons derive from that SVG. `assets/market.webp` is an original illustrated backdrop. Run `node tools/voice.mjs` with FFmpeg (Flite and MP3 enabled) and eSpeak NG's Malay voice to rebuild narration. The shipped assets are ready to use without those authoring tools.
