# Inside Highwater

Highwater is a browser-native Three.js game. All rendering and simulation run on the player's device. The world was authored with Blender, Unreal Engine and procedural modelling tools. The shipping browser code has its own camera, collision solver, avatar animation, mission logic and renderer.

## Coordinate system

Authored positions are stored as arrays of east, south and elevation in metres. A travel address stores east, south, heading in degrees and elevation. Conversion to Three.js puts elevation on the Y axis. See [field.js](src/field.js) before adding a landmark or a waypoint.

## Content

- A world bank starts with gzip-compressed `HW02` data. Its JSON header indexes the attribute streams and instance transforms. [bank-format.js](src/bank-format.js) expands them in a worker. The browser and the data tests share this reader.
- Cast files contain compressed glTF 2.0 binaries with embedded materials. The animation mixer blends rest, walk and run. Limb targets support handheld equipment and the saddle.
- [Scenery](src/scenery.js) batches repeated objects, culls instances and chooses detail by distance. [Quality](src/quality.js) responds to sustained increases in frame time. Manual quality settings override the adaptive mode.
- [The score](src/sound.js) mixes local stereo stems with live footsteps, hoofbeats and combat pulses. Audio starts after a gesture and follows the environment. The score and the film soundtracks are separate.
- The tour uses fragmented MP4. Native HLS and Media Source Extensions share the same fragments. There is a fallback for browsers without either API.
- Progress is stored in local storage under `highwater.world.2`. Play and saves do not require an account. Opening a place link changes the current destination. Set a bookmark first to keep a return point.

## Tests

```sh
npm ci
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

The browser check starts an isolated local preview and closes it after the test. Set `GAME_URL` to test an existing deployment. Set `GAME_CPU=1` for software rendering on machines without a GPU or `BROWSER_CHANNEL=chrome` to use installed Chrome.

The checker validates every public file against a SHA-256 digest and verifies internal bank headers, film fragment sizes, embedded character assets and animation tracks. After intentionally changing assets, run `npm run assets`, review [the new manifest](scripts/checksums.json) and run the tests again.

## Frame inspection

A URL ending in `?place=10&t=2.5` loads a fixed view at 1280 × 720. Append `&pass=clay` for neutral materials or `&pass=wire` for the geometry. An interactive route uses a hash, for example `#ride`, `#friend/mira` or `#trial/16`.


## Request counts

The sites use existing Vercel request metrics. Each visible document can request a tiny static file once on opening and once on reaching interactive play. The game sends no player ID, saved state, cookies, referrer or event body. Regular hosting access logs still apply. A movie or a click that fails to load the game does not count as play. Routes within the same document, a later resume and in-game travel do not add a second start.

| Site | Open | First playable frame |
| --- | --- | --- |
| Production | `/signals/open.txt` | `/signals/play.txt` |
| GitHub Pages | `/signals/pages-open.txt` | `/signals/pages-play.txt` |

The project owner can run `npm run visits -- 24h` in a linked checkout with an authenticated Vercel CLI. On a second machine set `VERCEL_PROJECT` and `VERCEL_SCOPE` to select the existing deployment. The script reads successful production GET counts. It does not enable a separate analytics product.

These numbers measure requests. Reloads and direct requests to the files can increase totals. Blocked requests, prerendered documents that remain hidden, test drivers, privacy preferences, metric lag and the reporting window can all affect the ratio. See [the client](src/visits.js) and [its tests](scripts/visits.test.mjs).

## Local checks for the film menu

Use `node scripts/cinema.mjs` with installed Chrome after building. This plays each H.264 short, checks four viewports and follows a film link. To run against the live site set `GAME_URL` to its full base URL with a trailing slash.

