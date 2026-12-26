# Little Pilot’s Plane Spotter

[Open the app](https://aimo-mo-mo.github.io/plane-spotter/) · [Explore planes](https://aimo-mo-mo.github.io/plane-spotter/?explore) · [Photo credits](https://aimo-mo-mo.github.io/plane-spotter/?credits)

Take a photo, find a plane on radar, or flip through a field guide together. Each browser starts with a Devil Dog B-25 card. Choose **Fly!** to explore a practice route, or replay a recorded track when one is available.

## On a phone

Use Safari or Chrome over HTTPS. Allow camera, location and motion access for the features you want. Explore and practice flights work without those permissions. For a shortcut on iPhone, open Share and choose Add to Home Screen. Keep using the same browser or installed app for your collection.

## How it works

- **Spot a plane** compares photos on the device. The first comparison may download a large vision model. A recent sighting can use time, direction, motion and nearby flights. Older imports rely mostly on the picture. Tiny or blurry aircraft can be misidentified.
- **What’s flying?** uses AvioADSB directly. Availability and rate limits vary. A current position can guide a camera search on a supported phone. Stand still with a grown-up while looking around.
- **Our cards** keeps photos, aircraft details, time, an approximate spotting area when available, and any captured flight points in browser storage. There is no account, server album, analytics SDK or background location service. Clearing the site's data can erase the collection. The optional PIN helps prevent accidental photo removal.
- **Explore planes** includes interactive aircraft parts, a Central Texas airport guide and practice flights. A practice flight is fictional. Aircraft positions and identifications are for learning only.

## Network and credits

Photos are processed locally. The browser contacts GitHub Pages for the site, AvioADSB for a rounded search area or aircraft identifier, ADSBDB for aircraft and route information and OpenSky for available tracks. There is no shared historical flight database. Requests may fail when a provider blocks browser access.

The app uses CesiumJS for flight views with Esri imagery, OpenStreetMap and Re:Earth terrain. Maps request visible areas. Browser libraries and model files come from jsDelivr, esm.sh and Hugging Face. Online services receive normal network information such as the IP address.

The [aircraft photo list](https://aimo-mo-mo.github.io/plane-spotter/?credits) includes photographer, license and source for the resized images. The additional Devil Dog photograph is by [Alan Wilson](https://commons.wikimedia.org/wiki/File:North_American_B-25J_Mitchell_%E2%80%983%E2%80%99_%E2%80%9CDevil_dog%E2%80%9D_(N9643C)_(49405449562).jpg) under [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). See static/fonts for the font licenses.

## Development

Use Node 24 and pnpm 11. No API key or server is required.

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm test
pnpm build
python -m http.server 4184 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:4184/ in the browser. The main branch contains the source. Publish the contents of dist at the root of the gh-pages branch, including .nojekyll.

