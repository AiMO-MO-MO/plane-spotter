# Plane Spotter

[Open the app](https://little-pilot-spotter.pages.dev/) · [Explore planes](https://little-pilot-spotter.pages.dev/?explore) · [Photo credits](https://little-pilot-spotter.pages.dev/?credits)

Take a photo, find a plane on radar, or flip through a field guide together. Open **Our cards** to try 12 starter aircraft. Flip the Chinook and tap its back rotor, explore the A380’s two floors or choose **Fly!** on Devil Dog. No camera or location permission is needed for those activities.

Real sightings appear first. A photo replaces the corresponding model starter, while named aircraft like Devil Dog require an identity match. Two planes with different tail numbers keep separate cards. Starter cards never add sightings or photo counts.

## On a phone

Use Safari or Chrome over HTTPS. Allow camera, location and motion access for the features you want. Explore and practice flights work without those permissions. For a shortcut on iPhone, open Share and choose Add to Home Screen. Keep using the same browser or installed app for your collection.

## Received a boarding pass?

Use the link on your phone or scan the QR code. You’ll see a welcome card before the flight. Tap **Fly!** and the plane follows the route on its own. Slide the controls to steer, or tap **Back on path**. Distant destinations have a **Fly on** button between flights.

Finishing the last flight or choosing **Home** takes you to the four activities on later visits in this browser. Closing during the first flight brings the card back next time. Tap **My first flight** on Home to replay it. Bookmark the complete link so your browser keeps opening this edition. A personalized preview always starts at the card.

The generic share link opens directly on Home, even on the first visit. Tap **My first flight** to fly Devil Dog over Lake Georgetown.

Anyone with the link can see its nickname, illustrated pilot, scenic destination and starter cards. Gift links are portable settings, with no accounts, private access controls or link revocation. They do not contain saved photos or sightings. Each gift has a separate local album ID, and a fresh browser starts with the starter cards.

## Moving a gift to another phone

Before switching devices, open the personalized gift in the browser or Home Screen app that holds the photos. Go to **Our cards → Grown-ups → Back up album**. Keep the encrypted file and its transfer code separately. Open the same gift on the new phone and use **Restore** in Grown-ups. Tap **Check backup** to review the missing sightings, photos and favorites before choosing **Merge album**. A repeat restore skips existing sightings. Deleted sightings can return from an older backup.

The file is limited to 32 MiB. It does not include a parent PIN or family flight key. Keep the original pass. There is no automatic cloud copy, and the maker cannot recover an album from a lost device without a backup and code.

## Parent requests

[Plan a first flight](https://little-pilot-spotter.pages.dev/request/) is for parents and guardians arranging a gift with the maker. A nickname is enough. Photos and places are optional. The invitation previews spotting, radar, cards and flying without camera or location access. Parents choose a nickname, a portrait, a first flight and then a delivery method. Type up to four stops or import a plain text file with one place per line. The portrait step shows a fictional AI example. Choosing a photo alone sends nothing. Choose **Keep the photo on this device** to match hair or skin colors locally, or **Use on the boarding pass** for a printed portrait and a cartoon in the app. Choose **Draw a custom captain** to let the maker send a resized reference to OpenAI through Codex at review time. Anyone with the AI gift link or pass can see the approved illustration. The link never includes the reference photo. The browser encrypts requests for the maker. Send request delivers to a dedicated Cloudflare KV inbox with 14-day expiration. Include a parent reply email or text the reference privately. The maker reviews each request and sends the finished pass separately. If delivery cannot be confirmed, retry or send the encrypted file privately. Remove the inbox entry after delivery and clean up any separately saved files. Setup choices and optional email are separate from the on-device spotting album.

For a family flyover the maker checks the map pins, then packages them in encrypted form in the link. Open the pass in the browser used for the request. Another browser or a device with cleared storage will need the flight key from the maker. Keep the key separate from the pass. Anyone holding both can view the route. Map providers receive requests for the areas being viewed. The illustrated flight is fictional. Use up to four places at least 350 metres apart. Gaps over 140 km (87 miles) start a new local flight. A locked gift offers its scenic flight and **Grown-ups · Unlock family flight** for entering the separate key. Optional regional card mixes are themed teaching examples. They don’t record sightings or change photo identification.

The public key in this project is tied to this particular maker. Forks must supply their own recipient key and corresponding private import workflow before offering the form. Keep private keys and request files out of the repository.

## How it works

- **Spot a plane** compares photos on the device. The first comparison may download a large vision model. A recent sighting can use time, direction, motion and nearby flights. Older imports rely mostly on the picture. Tiny or blurry aircraft can be misidentified.
- **What’s flying?** uses AvioADSB directly. Availability and rate limits vary. A current position can guide a camera search on a supported phone. Stand still with a grown-up while looking around.
- **Our cards** keeps photos, aircraft details, time, an approximate spotting area when available, and any captured flight points in browser storage. There is no account, server album, analytics SDK or background location service. Clearing the site's data can erase the collection. The optional PIN helps prevent accidental photo removal. Under Our cards, adults can use Grown-ups to clear sightings, photos, tracks and favorites in just the current album. Forget family flight key locks its route on the next visit in this browser. Keep a separate copy of the key first. Other browsers and issued links are unaffected.
- **Explore planes** includes interactive aircraft parts, a Central Texas airport guide and practice flights. A practice flight is fictional. Aircraft positions and identifications are for learning only.

## Network and credits

Plane spotting photos are processed locally. The browser contacts Cloudflare Pages (or GitHub Pages for older links) for the site, [AvioADSB](https://avioadsb.org/) for a rounded search area or aircraft identifier and ADSBDB for aircraft and route information. Radar reports are filtered, grouped and converted for display under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Review [AvioADSB terms](https://avioadsb.org/terms) before commercial use.

The public demo replays observed points from the device or offers practice flights. There is no shared historical flight database. The optional OpenSky history lookup is excluded from the default bundle. Only set `licensedOpenSky` to true in an edition with a [written agreement for operational use](https://opensky-network.org/about/terms-of-use). Requests may fail when a provider blocks browser access.

The app uses CesiumJS for flight views with Esri imagery, OpenStreetMap and Re:Earth terrain. Maps request visible areas. The app's referrer policy permits the HTTPS host only, without page paths, search terms or pass details. The parent form remains separate. Browser libraries and model files come from jsDelivr, esm.sh and Hugging Face. Online services receive normal network information such as the IP address.

The [aircraft photo list](https://little-pilot-spotter.pages.dev/?credits) includes photographer, license and source for the resized images. The additional Devil Dog photograph is by [Alan Wilson](https://commons.wikimedia.org/wiki/File:North_American_B-25J_Mitchell_%E2%80%983%E2%80%99_%E2%80%9CDevil_dog%E2%80%9D_(N9643C)_(49405449562).jpg) under [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). See static/fonts for the font licenses.

[Read the latest gift sprint results and distribution notes](GIFT-REVIEW.md).

## Development

Use Node 24 and pnpm 11. No API key or server is required.

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm test
pnpm build
python -m http.server 4184 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:4184/ in the browser. The main branch contains the source. The [GitHub Pages fallback](https://aimo-mo-mo.github.io/plane-spotter/) serves the gh-pages branch. Keep issued passes on their original address because browser albums and route keys are stored separately per site.

## Maintaining every gift

[Technology tracker](ROADMAP.md) · [Request form](https://little-pilot-spotter.pages.dev/request/)

1. Work on the shared code here. Run `pnpm check:all` to check types, run tests, build the demo and every local edition, audit the outputs and, when installed, test the private maker. It does not publish. A failed check means do not publish any of those outputs.
2. Keep the production Pages KV binding `FLIGHT_INBOX` dedicated to requests. The Pages function accepts only encrypted packets at the primary address. Only the local Workshop holds the inbox signing key and request decryption key. Keep them out of source and public builds. Static previews use file sharing.
3. Push to `main`. [Publish Plane Spotter](https://github.com/AiMO-MO-MO/plane-spotter/actions/workflows/cloudflare.yml) runs the tests and public build in a clean checkout, audits **dist**, deploys it to **little-pilot-spotter** on Cloudflare Pages and compares eleven live files and checks browser protections on both pages. A failed build leaves the previous site live. If the live check fails, inspect the deployment before retrying. Use **Run workflow** on main to retry without a code change. The GitHub Pages fallback still uses its separate gh-pages branch. If a release breaks the app, use Cloudflare Pages → little-pilot-spotter → Deployments → the last known good production deployment → Rollback to this deployment. Check for queued runs first. Revert the broken source on main before the next release. Keep the same address and existing pass keys.
3. A family pass is a set of preferences loaded by the shared app. A fresh load after caches refresh gets the updated code with the original link. Never change the published origin, path, v1 codes or storage names in place. Keep old pass fixtures and add new formats alongside them.
4. Separately hosted editions need their own upload from builds/<id>. Never upload builds as a whole or the private maker. A standalone maker is a local export. Review and replace that HTML when its build changes.

The workflow uses two GitHub Actions repository secrets, `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` (Cloudflare Pages Edit on the hosting account). Only the publish step receives them. For a manual fallback, run `pnpm check:all`, then `python tools/cloudflare-package.py`, upload that ZIP to the same Pages project and run `pnpm check:live`.

## Make another edition

Keep a single source tree. Copy `edition.json` to `editions/cloud-club/edition.json` and customize it. For example

```json
{
  "id": "cloud-club",
  "brand": "Cloud Club",
  "title": "Sky Watch",
  "shortName": "Sky Watch",
  "starterCards": ["R44", "A388", "N9643C"]
}
```

1. Choose a unique, stable lowercase ID. It separates albums, favorites and the parent PIN in the browser. Changing the ID, browser or site origin starts a new album. Keep the public demo ID unchanged.
2. Optionally place a 1080 × 720 `captain.webp`, `icon-192.png` and `icon-512.png` beside the new JSON. The default art fills any gaps.
3. Run `node build.mjs editions/cloud-club/edition.json`. Only publish the contents of `builds/cloud-club/` to the new destination. The default build still goes to `dist/`. Repeat this command after shared updates.

List available starter IDs and names with

```sh
node --input-type=module -e "import {allCards} from './catalog.mjs'; for(const c of allCards)console.log(c.key.slice(6),c.title)"
```

The local editions and builds folders are ignored by Git. Back up custom editions separately. Treat every published name, image and bundled setting as public. Keep personal addresses, private routes, secrets and private photos out of public builds. Different paths on the same domain share a browser origin. For private editions use separate origins and access controls.

