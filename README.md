<p align="center">
  <a href="https://0xcodez.github.io/highwater/"><img src="public/art/pass.webp" width="100%" alt="The traveller looks across the valley to Meridian"></a>
</p>

<h1 align="center">Highwater</h1>
<p align="center">A third-person adventure from the work yards to the glass towers of Meridian.</p>
<p align="center">
  <a href="https://0xcodez.github.io/highwater/"><b>Play in your browser</b></a> ·
  <a href="https://0xcodez.github.io/highwater/#trailer">Trailer</a> ·
  <a href="https://0xcodez.github.io/highwater/#map/1">World map</a> ·
  <a href="https://0xcodez.github.io/highwater/#film/1">Film in 69 chapters</a>
</p>

## A first trip

Walk down the lane in Lower Works and meet Mira. Ask her to come with you, call Mallow and ride through the east gate. Beyond the ridge the line divides. One road takes you to the city, the other runs down to an arena hidden in a valley of wildflowers.

| Start here | What to try |
| --- | --- |
| [Lower Works](https://0xcodez.github.io/highwater/#friend/mira) | Talk to your partner Mira. Meet Ren and Kaya on the road and choose a travelling companion. |
| [Ride through town](https://0xcodez.github.io/highwater/#ride) | Mount Mallow, steer through the market and gallop towards the ridge. |
| [First flight](https://0xcodez.github.io/highwater/#trial/16) | Choose a weapon and learn to dodge a clockwork Kestrel. Your companion can change how you fight. |
| [Wild bloom](https://0xcodez.github.io/highwater/#trial/10) | Follow the ring of platforms, sound the chimes and try the flower arena. |
| [Fountain court](https://0xcodez.github.io/highwater/#trial/50) | Take the final trial in front of the grandstand. |
| [The waterworks](https://0xcodez.github.io/highwater/#place/63) | Follow the water, look up at the spillway and find the boundary. |

Open **Stories** for friends and trials. The **Journal** holds 20 discoveries, from a working instrument to a passage under the arena. The map lets you travel directly or set a compass bearing and go there yourself.

<p>
  <a href="https://0xcodez.github.io/highwater/#place/10"><img src="public/art/ring.webp" width="49%" alt="The starting ring beneath the spire"></a>
  <a href="https://0xcodez.github.io/highwater/#place/7"><img src="public/art/city.webp" width="49%" alt="Glass and stone towers above the Forum"></a>
</p>

## Controls

| | Keyboard and mouse |
| --- | --- |
| Move and look | **WASD** to move, drag to turn, right-drag to focus, scroll to zoom |
| Pace | **Shift** to run or gallop, **Space** to jump, **Q** to walk automatically outside a trial |
| People and mechanisms | **E** for the main prompt, **X** for a second action |
| Horse | **Z** to call, mount or dismount. **A / D** to steer in the saddle |
| Equipment | Hold **Tab**, point at a sector and release. **1–6** select directly |
| Trials | **Click** or **U** to strike, **Q** to evade, **X** to leave |
| Explore | **M** map, **I** stories, **J** journal, **N** next observation |
| Camera | **V** first person, **C** portrait, **T** light, **F** hide the interface |
| Save | **B** bookmark, **L** return, **Esc** pause, **H** help |

**Touch** — drag on the left to move and on the right to look. Tap the horse icon to call Mallow and the equipment icon to choose a weapon. The buttons change with the action.

**Saves** stay in the browser on the current site. A visit on a second device, a different domain or a private tab starts with its own progress. Use **Settings → Graphics → Performance** on a slower GPU.

## Run your own copy

The browser edition includes the complete map, cast, equipment, sound, scripts and playable build assets. It runs from static hosting with WebGL 2. You can build it with Node.js 24 and npm.

```sh
git clone https://github.com/0xCodez/highwater.git
cd highwater
npm ci
npm run dev
```

For a production build, run `npm test` and `npm run build`. Serve `dist/` with `npm run preview` or publish its contents to any static host. Open the address printed by Vite. The asset loader and worker require HTTP or HTTPS.

### Publish from GitHub

In your fork, select **Settings → Pages → GitHub Actions**, then **Actions → Publish Highwater → Run workflow**. GitHub checks asset integrity, builds the client, plays a short route in headless Chromium and publishes the tested files. The release runs on demand.

### Deploy on Vercel

Import the repository as a Vite project and deploy from the root. The build and output settings live in [vercel.json](vercel.json). There are no required environment variables or external game services.

### Explore the source

| Directory | Contents |
| --- | --- |
| [src](src) | Scene, controls, streaming, characters, conversations, challenges and Web Audio |
| [public/world](public/world) | Landmarks, terrain, collision data and packed geometry |
| [public/cast](public/cast) | Rigged characters, animation clips and lower-detail meshes |
| [public/art](public/art) | Texture arrays, vegetation, game stills and map |
| [public/sounds](public/sounds) | Original stereo score and sound effects |
| [public/cinema](public/cinema) | Trailer and segmented tour, loaded when opened |
| [scripts](scripts) | Checksums, data tests and browser smoke test |

[Technical notes](TECHNICAL.md) · [Credits and licenses](CREDITS.md)

