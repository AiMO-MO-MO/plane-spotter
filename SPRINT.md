# Gift sprint

This release changes the shared Plane Spotter app. The creator’s Workshop remains a local tool. Existing pass URLs, palette numbers, route IDs, aircraft IDs and album names are unchanged.

| Loop | Delivered | Verification |
| --- | --- | --- |
| 1 · Parent form | Start with a nickname and consent. Optional choices collapse into three sections. | Checked at 375 × 667 and rehearsed a nickname-only request. |
| 2 · Illustrated captain | A parent can compare a drawing to a photo and sample a color. The parent confirms the suggestion. | A local JPEG appeared alongside the drawing. The photo checkbox started off. An optional print copy is resized and re-encoded. |
| 3 · Welcome | The boarding card opens before flight. The pilot and uniform color carry into the app and icon. | Browser checks covered a midflight reload, Home, replay, and a previously issued pass. A simulator cannot verify iPhone icon caching. |
| 4 · Address review | Flag ambiguous street numbers and confirm each pin beside its route diagram. | Reviewed missing and mismatched numbers, unchecked locations and duplicates. |
| 5 · Guided flight | Short visual cues for steering and stops. Ride hands-free or steer. Landing offers Home and Fly again. | Tested closer flybys, scrub rounding and small-screen cockpit layouts. |
| 6 · Cross-country | Above 140 km between stops, land and tap Fly on to start a separate chapter. | Nearby interstate, Austin to New York, and four distant stops produced one, two and four chapters respectively. |
| 7 · Starter cards | Optional themed sets for 32 areas. Mix cards across stops, keeping the chosen aircraft first. | Each theme resolved to existing interactive cards. No effect on radar or identification. |
| 8 · Workshop | Compare the printed portrait and pilot, preview chapters, keep session snapshots and review before delivery. | Tested review states, fresh review on edits and draft QR exclusion. The creator still sends each pass. |
| 9 · Privacy and speed | Keep a reference photo local unless expressly included. Store only the key when needed for a route. Separate the Workshop from shared assets. | Tested public assets, preview isolation, older passes and denied browser storage. No new service required. |
| 10 · Rehearsal | Three fictional pilots across ten request scenarios. | Decoded 20 approved QR images at two widths. The draft contained no QR. Phone installation, AirDrop and physical printing remain field checks. |

# First product sprint

The public app serves every shared pass. The local Workshop and family-specific sites are managed separately. The tests used synthetic families, public destinations and archived research material. No family was contacted.

| Loop | Decision | Evidence and remaining work |
| --- | --- | --- |
| 1 · Updates | Give the model index, ranking code and photo loader content-based versions in each build. Check the dependency chain before publication. | An old loader must fail the release check. Both the main app and an extra test edition built. Keep the pass URL format and device storage IDs stable. |
| 2 · Workshop | Review the preview before releasing a pass. Require a separate approval after editing the gift. | The local test unlocked QR and export actions after approval. Changing cap color returned it to Draft. Delivery is manual and the delivery mark lasts for this session. |
| 3 · Personalization | Add parent avatar controls, a destination illustration on first flight, and three templates. | Separate starter sets, first aircraft, illustration and accent colors. A template creates a new ID. The optional family photo belongs only on the printed pass. |
| 4 · Small targets | Keep the narrow burst-only adjustment. Reject the broader trial. | The broader trial found 17 of 48 tiny targets but flagged 15 of 54 negatives. The retained change went from 15 to 16 tiny targets with 13 negative windows in both runs. Across 83 archived clips with 1,751 visible aircraft frames, 820 to 827 localizations within two pixels. First-frame plus four-of-five successes went from 140 to 141. No increase in off-target, bird or drone counts in this replay. |
| 5 · Identification | Prefer a category for similar rotorcraft and abstain on weak conflicting evidence. | Exploratory local comparison on 147 filtered results from 207 saved photos. Two missed Black Hawks returned Helicopter, an Apache avoided a Black Hawk label, and an A320 avoided an incorrect military label by abstaining. These changes do not establish real-world accuracy. |
| 6 · Flight matching | Reuse the same projection for radar, guidance and a late first dot. Retain original reports for replay. | In a simulated 180-knot crossing, the maximum 17.43° bearing and 3.48° elevation discrepancy went to zero for the same observer. This measures agreement only. |
| 7 · Camera and guidance | Respect the visible aspect ratio and in-progress lens changes. Reject poor compass readings. | Among 1,305 simulated view combinations, off-center locks went from 38 to zero. Total locks fell from 233 to 188. Test actual phones at different zoom levels. |
| 8 · Scenery | Wait briefly for the first useful frame, prioritize family stops and avoid starting two map layers. | First flight can start on a sketch, then switch to imagery. A cold start can still look blurry. Check first clear frame on a phone. |
| 9 · Controls | Tune roll response by aircraft and use a helicopter inset. | In a simulated 0.4 second full-right input, the A380 added about 9° of roll, the Skyhawk 18° and the Mustang 23°. These are playful controls. |
| 10 · Radar | Share a pending same-area request and respect longer provider pauses. | Simulated concurrent requests, expiry, a foreground reset and a retry date passed. Independent coverage and availability still depend on the feed. |
| 11 · Privacy and speed | Isolate preview keys, prevent accidental private edition fields and keep map credits inside the app. | A loaded cockpit had zero external anchors. A long test route drew 278 inset points instead of 4,200 with all stops preserved. No new telemetry, providers or background sensor collection. |
| 12 · Handoff | Test three fictional families and the old published format. | Each exported QR was independently decoded at two sizes and matched the expected URL. At a 390 × 844 desktop viewport, each gift opened on its own card, launched its selected flight and returned to its own home on reload. Starter counts were 7, 8 and 6. |

## Next decision

Use fresh independently identified flights with matched traffic and phone readings before further tuning. Measure wrong models and retakes separately. Check Safari camera permissions, motion, zoom and first clear scenery on a real iPhone. Review provider permissions, privacy and costs before selling. The raw research files, Workshop and credentials remain outside the public release.
