# Plane Spotter family trial

This release updates the shared public app. Existing passes keep the same address, gift ID and album. The separate family deployment is outside this release.

## Fifteen loops

| Area | Changes and checks |
| --- | --- |
| 1. Boarding | Preserve an explicit Fly button, Home on subsequent opens and a replay. Back from a welcome flight points to boarding. |
| 2. Flight | Vary guided pacing near the scenic pass, ease the window view, soften the switch from illustration to map and keep moving during a slow load. The underlying map imagery has the same resolution. |
| 3. Arrival | Bring the pilot back at landing, keep picture buttons on short screens and prevent a neutral tap on the yoke from dismissing help. |
| 4. Camera | Respect hardware zoom increments. Check frame progress when a video callback has incomplete counters. Test without a physical camera. |
| 5. Identification | Hold up to eight recent reports for up to 90 seconds in active use. A missing contact within 25 seconds of capture can corroborate a photographed dot with adequate position and direction evidence. No inferred callsign or registration from that missing contact. |
| 6. Radar | Give compass or overhead cues. Exclude reported landings and remove lost guide targets. Check a narrow radar with simulated contacts. |
| 7. Blind test | See the footage results below. The new flight matching logic has separate simulated tests. |
| 8. Aircraft | Spin the Chinook rotors, lower the ramp, load a second crate and fasten the straps. Verified by tapping the drawing. |
| 9. Scale | Compare two aircraft spans on a shared scale. Verified the Chinook and 737 quiz. |
| 10. Stories | Picture-led pretend flights, eight custom stories plus shared aircraft layouts. No speech or streaks. Checked page turn by tapping the picture. |
| 11. Requests | Reorder whole stops, catch accidental adjacent duplicates, clarify file handoff and preserve optional choices. |
| 12. Review | Recognize Apple dropped pins and OSM markers, avoid ambiguous map centers, compare two pilot proposals before committing. Pilot service tests used simulated generation. |
| 13. Corrections | Search the private desk by gift, ID, flight or deck code. Track sent and pending revisions through encrypted export and restore. No tracking on recipients' devices. |
| 14. Feasibility | See the cost model and licensing questions below. No commercial service launched. |
| 15. Review | Cross-review uncovered a neutral steering issue, hidden arrival icons, mismatched row numbering, a missed print revision and limited search. Added fixes and regression checks. |

## Distant targets

A new sample from the [Airborne Object Tracking dataset](https://registry.opendata.aws/airborne-object-tracking/) comprised 23 distinct sequences at five frames each. Aircraft were at least 1.1 km away at the start. Sampling used the reference file to choose sequences, with targets near the center and above the horizon. The detector received the same central 52% of each frame dimension, never the target coordinates or class. Predictions were saved before scoring against annotated boxes with two pixels of tolerance. Each frame was 200 ms after the previous one.

| Subject | Clips | Frames inside target | Stable clips |
| --- | ---: | ---: | ---: |
| Fixed wing | 8 | 5 / 40 | 1 |
| Helicopter | 5 | 5 / 25 | 1 |
| Bird | 5 | — | 0 |
| Empty sky | 5 | — | 0 |

Stable means at least four localized frames for an aircraft, or four frames with any candidate for a negative control. One bird sequence had three candidate frames. One aircraft sequence had two off-target candidates. The two stable aircraft were found in all five frames each. None of the other eleven aircraft had a hit. A smaller center search added one bird candidate and no hits. Brightness adjustment did not help. Both experiments were discarded. The sample is now development data.

These are airborne cameras. There was no paired phone compass, local flight feed or aircraft model truth. This cannot establish iPhone accuracy or false card rates. The next useful field comparison is on the same phone with a crossing aircraft, two aircraft on similar bearings, a disappearing track and a bird. Keep only aggregate outcomes.

## Cost and decision

Assumptions for planning only. Each family installs one shared static app, opens radar five times a month at four requests per visit and receives one custom gift. Labor assumes a target of five active minutes per gift. At an illustrative $30 per hour this works out to $2.50 per gift. Drawing and customer support are additional.

| Families | Radar requests per month | Maker time once | Illustrative labor | Static delivery on Cloudflare Pages |
| ---: | ---: | ---: | ---: | ---: |
| 10 | 200 | 50 min | $25 | $0 |
| 50 | 1,000 | 4 h 10 min | $125 | $0 |
| 100 | 2,000 | 8 h 20 min | $250 | $0 |

The five-minute goal has not been demonstrated with real requests. The figures exclude the domain, image generation allowances, licensed data, maps, payments, professional review and support. Family totals do not predict per-network rate limits. [Cloudflare Pages pricing](https://developers.cloudflare.com/pages/functions/pricing/) covers static assets. Functions are metered separately. Keep the free friends trial where it is. Before accepting payments review [GitHub Pages restrictions](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) and move any commercial offering to a suitable host. Settle the long-term hostname before issuing more printed gifts. Test restore on the new origin first.

### Before taking orders

1. [AvioADSB terms, sections 6 and 6a](https://avioadsb.org/terms) require commercial permission. Its attribution application requires a credit link in server-returned HTML. The current credits route renders with JavaScript. Prepare a static credits page and secure approval for this use, or leave live radar out of a paid offering. Third-party aircraft metadata and additional lookup services need separate checks.
2. Confirm imagery rights and attribution visibility under [Esri's guidelines](https://developers.arcgis.com/documentation/mapping-apis-and-services/deployment/basemap-attribution/) and [OpenStreetMap tile policy](https://operations.osmfoundation.org/policies/tiles/). Review terrain, aircraft metadata, geocoding and the photo inventory in [the gift review](GIFT-REVIEW.md). Check each photo and its derivative license. A published credit list alone does not establish clearance.
3. Check the [vision model](https://huggingface.co/Xenova/clip-vit-base-patch32), upstream weights, and the applicable [image generation terms](https://openai.com/policies/terms-of-use/). Confirm the parent can share the reference. Keep the default cartoon and manual approval. Do not assume a personal allowance will cover automated sales.
4. Review the actual data flows with a qualified adviser against [FTC COPPA guidance](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions). Separate the parent-provided request and any AI reference from child-facing use. Check identifiers, photo processing, precise location, third-party network requests, consent, access, deletion and retention. The existing parent checkbox alone does not establish compliance. Anyone with a gift link sees the pilot and nickname. A family route needs a separate key. Avoid putting a home address or identifying photo on a public page.

## Field checks still open

Run one physical iPhone through the printed and tapped pass, install, first flight, Home, replay, zoom, camera permission, compass drift, real-world terrain loading, a backed-up sighting and restore. Record adult setup and support minutes without collecting child telemetry. No family was contacted in this sprint.
